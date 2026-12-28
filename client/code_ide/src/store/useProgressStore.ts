import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { toast } from 'sonner';
import type { ConfidenceRating, ProblemStatus, ReviewEntry, SubmissionRecord, TestCase } from '@/types/dsa';
import { api, canSyncWithServer } from '@/api/client';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotificationStore } from '@/store/useNotificationStore';

function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const CONFIDENCE_DAYS: Record<ConfidenceRating, number> = {
  again: 1,
  hard: 3,
  good: 7,
  easy: 14,
};

interface ProgressData {
  solvedIds: string[];
  attemptedIds: string[];
  bookmarks: string[];
  drafts: Record<string, string>;
  notes: Record<string, string>;
  customCases: Record<string, TestCase[]>;
  submissions: Record<string, SubmissionRecord[]>;
  reviewQueue: Record<string, ReviewEntry>;
  activityLog: Record<string, number>;
  lastOpenedProblemId: string | null;
}

interface ProgressState extends ProgressData {
  isSynced: boolean;
  syncFromServer: () => Promise<void>;
  getStatus: (problemId: string) => ProblemStatus;
  setLastOpened: (problemId: string) => void;
  saveDraft: (problemId: string, code: string) => void;
  resetDraft: (problemId: string, starterCode: string) => void;
  saveNote: (problemId: string, note: string) => void;
  saveCustomCases: (problemId: string, cases: TestCase[]) => void;
  toggleBookmark: (problemId: string) => void;
  recordRun: (
    problemId: string,
    payload: {
      code?: string;
      passed: number;
      total: number;
      runtimeMs: number;
      status: SubmissionRecord['status'];
      errorLine?: number | null;
      isSubmit: boolean;
    }
  ) => void;
  rateConfidence: (problemId: string, confidence: ConfidenceRating) => void;
  exportJson: () => string;
  importJson: (raw: string) => { ok: boolean; error?: string };
  resetAll: () => void;
}

const INITIAL_DATA: ProgressData = {
  solvedIds: [],
  attemptedIds: [],
  bookmarks: [],
  drafts: {},
  notes: {},
  customCases: {},
  submissions: {},
  reviewQueue: {},
  activityLog: {},
  lastOpenedProblemId: null,
};

const draftTimers = new Map<string, number>();
const noteTimers = new Map<string, number>();

export function computeStreak(activityLog: Record<string, number>): {
  current: number;
  longest: number;
  todayCount: number;
} {
  const today = new Date();
  const todayStr = todayKey(today);
  const todayCount = activityLog[todayStr] ?? 0;

  let current = 0;
  const cursor = new Date(today);
  if ((activityLog[todayKey(cursor)] ?? 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((activityLog[todayKey(cursor)] ?? 0) > 0) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const activeDates = Object.keys(activityLog)
    .filter((k) => activityLog[k] > 0)
    .sort();
  let longest = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const key of activeDates) {
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (prev) {
      const diff = Math.round((dt.getTime() - prev.getTime()) / 86_400_000);
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prev = dt;
  }

  return { current, longest: Math.max(longest, current), todayCount };
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,
      isSynced: false,

      syncFromServer: async () => {
        const token = useAuthStore.getState().token;
        if (!canSyncWithServer(token)) return;
        try {
          const snap = await api.getProgress(token);
          set({
            solvedIds: snap.solvedIds,
            attemptedIds: snap.attemptedIds,
            bookmarks: snap.bookmarks,
            drafts: { ...get().drafts, ...snap.drafts },
            notes: { ...get().notes, ...snap.notes },
            customCases: { ...get().customCases, ...(snap.customCases || {}) },
            reviewQueue: snap.reviewQueue,
            activityLog: snap.activityLog,
            submissions: snap.submissions,
            isSynced: true,
          });
        } catch (err) {
          console.warn('[Sync] Failed to pull progress from server:', err);
        }
      },

      getStatus: (problemId) => {
        const { solvedIds, attemptedIds } = get();
        if (solvedIds.includes(problemId)) return 'solved';
        if (attemptedIds.includes(problemId)) return 'attempted';
        return 'todo';
      },

      setLastOpened: (problemId) =>
        set((state) =>
          state.lastOpenedProblemId === problemId ? state : { lastOpenedProblemId: problemId }
        ),

      saveDraft: (problemId, code) => {
        set((state) => ({ drafts: { ...state.drafts, [problemId]: code } }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          const prev = draftTimers.get(problemId);
          if (prev) window.clearTimeout(prev);
          draftTimers.set(
            problemId,
            window.setTimeout(() => {
              void api.saveDraft(token, problemId, code).catch(() => {});
            }, 900)
          );
        }
      },

      resetDraft: (problemId, starterCode) => {
        set((state) => ({ drafts: { ...state.drafts, [problemId]: starterCode } }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api.saveDraft(token, problemId, starterCode).catch(() => {});
        }
      },

      saveNote: (problemId, note) => {
        set((state) => ({ notes: { ...state.notes, [problemId]: note } }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          const prev = noteTimers.get(problemId);
          if (prev) window.clearTimeout(prev);
          noteTimers.set(
            problemId,
            window.setTimeout(() => {
              void api.saveNotes(token, problemId, note).catch(() => {});
            }, 900)
          );
        }
      },

      saveCustomCases: (problemId, cases) => {
        set((state) => ({ customCases: { ...state.customCases, [problemId]: cases } }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api.saveCustomCases(token, problemId, cases).catch(() => {});
        }
      },

      toggleBookmark: (problemId) => {
        set((state) => {
          const exists = state.bookmarks.includes(problemId);
          return {
            bookmarks: exists
              ? state.bookmarks.filter((id) => id !== problemId)
              : [...state.bookmarks, problemId],
          };
        });
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api.toggleBookmark(token, problemId).catch(() => {});
        }
      },

      recordRun: (problemId, { code = '', passed, total, runtimeMs, status, errorLine = null, isSubmit }) => {
        set((state) => {
          const day = todayKey();
          const nextActivity = {
            ...state.activityLog,
            [day]: (state.activityLog[day] ?? 0) + (isSubmit ? 1 : 0),
          };

          const isSolvedNow = isSubmit && status === 'accepted';
          const solvedIds = isSolvedNow
            ? state.solvedIds.includes(problemId)
              ? state.solvedIds
              : [...state.solvedIds, problemId]
            : state.solvedIds;

          const attemptedIds =
            !solvedIds.includes(problemId) && !state.attemptedIds.includes(problemId)
              ? [...state.attemptedIds, problemId]
              : state.attemptedIds;

          const prevSubs = state.submissions[problemId] ?? [];
          const nextSub: SubmissionRecord = {
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            passed,
            total,
            runtimeMs,
            status,
          };

          const nextReviewQueue = { ...state.reviewQueue };
          if (isSolvedNow && !nextReviewQueue[problemId]) {
            const nextDate = new Date();
            nextDate.setDate(nextDate.getDate() + 3);
            nextReviewQueue[problemId] = {
              nextReviewAt: nextDate.toISOString(),
              intervalDays: 3,
              confidence: 'hard',
              lastReviewedAt: new Date().toISOString(),
            };
          }

          return {
            solvedIds,
            attemptedIds,
            activityLog: nextActivity,
            reviewQueue: nextReviewQueue,
            submissions: {
              ...state.submissions,
              [problemId]: isSubmit ? [nextSub, ...prevSubs].slice(0, 20) : prevSubs,
            },
          };
        });

        const token = useAuthStore.getState().token;
        if (isSubmit) {
          if (canSyncWithServer(token)) {
            void api
              .recordSubmission(token, { problemId, code, status, passed, total, runtimeMs, errorLine })
              .then((res) => {
                if (res.newlyUnlocked?.length) {
                  res.newlyUnlocked.forEach((b) => toast.success(`Badge unlocked: ${b}!`));
                }
                void useNotificationStore.getState().fetchNotifications();
              })
              .catch(() => {});
          } else if (status === 'accepted') {
            useNotificationStore.getState().pushLocal({
              type: 'accepted',
              title: `Problem Solved: ${problemId}`,
              message: `All ${total} test cases passed in ${runtimeMs} ms!`,
              link: `/problems/${problemId}`,
            });
          }
        }
      },

      rateConfidence: (problemId, confidence) => {
        const days = CONFIDENCE_DAYS[confidence];
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + days);
        const day = todayKey();
        set((state) => ({
          solvedIds: state.solvedIds.includes(problemId)
            ? state.solvedIds
            : [...state.solvedIds, problemId],
          activityLog: {
            ...state.activityLog,
            [day]: (state.activityLog[day] ?? 0) + 1,
          },
          reviewQueue: {
            ...state.reviewQueue,
            [problemId]: {
              nextReviewAt: nextDate.toISOString(),
              intervalDays: days,
              confidence,
              lastReviewedAt: new Date().toISOString(),
            },
          },
        }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api
            .rateReview(token, problemId, confidence)
            .then((res) => {
              if (res.newlyUnlocked?.length) {
                res.newlyUnlocked.forEach((b) => toast.success(`Badge unlocked: ${b}!`));
              }
              void useNotificationStore.getState().fetchNotifications();
            })
            .catch(() => {});
        }
      },

      exportJson: () => {
        const s = get();
        const snapshot: ProgressData = {
          solvedIds: s.solvedIds,
          attemptedIds: s.attemptedIds,
          bookmarks: s.bookmarks,
          drafts: s.drafts,
          notes: s.notes,
          customCases: s.customCases,
          submissions: s.submissions,
          reviewQueue: s.reviewQueue,
          activityLog: s.activityLog,
          lastOpenedProblemId: s.lastOpenedProblemId,
        };
        return JSON.stringify(
          { version: 1, exportedAt: new Date().toISOString(), data: snapshot },
          null,
          2
        );
      },

      importJson: (raw) => {
        try {
          const parsed = JSON.parse(raw);
          const data = parsed?.data ?? parsed;
          if (!data || typeof data !== 'object' || !Array.isArray(data.solvedIds)) {
            return { ok: false, error: 'Invalid Code Space backup file.' };
          }
          set({
            solvedIds: data.solvedIds ?? [],
            attemptedIds: Array.isArray(data.attemptedIds) ? data.attemptedIds : [],
            bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks : [],
            drafts: typeof data.drafts === 'object' && data.drafts ? data.drafts : {},
            notes: typeof data.notes === 'object' && data.notes ? data.notes : {},
            customCases: typeof data.customCases === 'object' && data.customCases ? data.customCases : {},
            submissions: typeof data.submissions === 'object' && data.submissions ? data.submissions : {},
            reviewQueue: typeof data.reviewQueue === 'object' && data.reviewQueue ? data.reviewQueue : {},
            activityLog: typeof data.activityLog === 'object' && data.activityLog ? data.activityLog : {},
            lastOpenedProblemId:
              typeof data.lastOpenedProblemId === 'string' ? data.lastOpenedProblemId : null,
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'Could not parse JSON file.' };
        }
      },

      resetAll: () => {
        set({ ...INITIAL_DATA, isSynced: false });
        useNotificationStore.getState().clearAllLocal();
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api.resetProgress(token).catch(() => {});
        }
      },
    }),
    {
      name: 'codespace-progress-v1',
    }
  )
);
