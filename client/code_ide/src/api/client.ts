import type { ConfidenceRating, ReviewEntry, SubmissionRecord, TestCase } from '@/types/dsa';
import type { OAuthUser } from '@/services/oauth';

export interface AppNotification {
  id: string;
  type: 'badge' | 'review' | 'streak' | 'accepted' | 'system';
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const DEMO_TOKEN = 'demo-local-token';

export type TutorMode = 'chat' | 'hint' | 'debug' | 'complexity' | 'explain' | 'edge_cases';

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode: TutorMode;
  provider: string;
  createdAt: string;
}

export interface TutorConversationSummary {
  id: string;
  title: string;
  problemId: string | null;
  messageCount: number;
  updatedAt: string;
}

export interface TutorConversation extends TutorConversationSummary {
  messages: TutorMessage[];
}

export interface RemoteProgressSnapshot {
  solvedIds: string[];
  attemptedIds: string[];
  bookmarks: string[];
  drafts: Record<string, string>;
  notes: Record<string, string>;
  customCases: Record<string, TestCase[]>;
  reviewQueue: Record<string, ReviewEntry>;
  activityLog: Record<string, number>;
  submissions: Record<string, SubmissionRecord[]>;
  badges: string[];
}

export function canSyncWithServer(token: string | null): token is string {
  return Boolean(token && token !== DEMO_TOKEN);
}

async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; token: string }
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${options.token}`,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `API request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Profile & settings
  updateProfile: (token: string, body: { name?: string; bio?: string }) =>
    apiRequest<OAuthUser>('/profile', { method: 'PATCH', body, token }),
  updateSettings: (
    token: string,
    body: Partial<{ fontSize: number; tabSize: 2 | 4; wordWrap: boolean; minimap: boolean; dailyGoal: number; theme: string }>
  ) => apiRequest('/settings', { method: 'PATCH', body, token }),

  // Progress & sync
  getProgress: (token: string) => apiRequest<RemoteProgressSnapshot>('/progress', { token }),
  saveDraft: (token: string, problemId: string, code: string) =>
    apiRequest('/progress/' + encodeURIComponent(problemId) + '/draft', { method: 'PUT', body: { code }, token }),
  saveNotes: (token: string, problemId: string, notes: string) =>
    apiRequest('/progress/' + encodeURIComponent(problemId) + '/notes', { method: 'PUT', body: { notes }, token }),
  saveCustomCases: (token: string, problemId: string, customCases: TestCase[]) =>
    apiRequest('/progress/' + encodeURIComponent(problemId) + '/custom-cases', {
      method: 'PUT',
      body: { customCases },
      token,
    }),
  toggleBookmark: (token: string, problemId: string) =>
    apiRequest('/progress/' + encodeURIComponent(problemId) + '/bookmark', { method: 'PATCH', token }),
  recordSubmission: (
    token: string,
    body: {
      problemId: string;
      code: string;
      status: SubmissionRecord['status'];
      passed: number;
      total: number;
      runtimeMs: number;
      errorLine?: number | null;
    }
  ) =>
    apiRequest<{ submission: SubmissionRecord; newlyUnlocked: string[] }>('/submissions', {
      method: 'POST',
      body,
      token,
    }),
  rateReview: (token: string, problemId: string, confidence: ConfidenceRating) =>
    apiRequest<{ review: ReviewEntry; newlyUnlocked: string[] }>(
      '/review/' + encodeURIComponent(problemId),
      { method: 'PUT', body: { confidence }, token }
    ),
  resetProgress: (token: string) => apiRequest('/progress/reset', { method: 'DELETE', token }),

  // Notifications
  listNotifications: (token: string) =>
    apiRequest<{ notifications: AppNotification[]; unreadCount: number }>('/notifications', { token }),
  markNotificationRead: (token: string, id: string) =>
    apiRequest<AppNotification>(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      token,
    }),
  markAllNotificationsRead: (token: string) =>
    apiRequest('/notifications/read-all', { method: 'POST', token }),
  deleteNotification: (token: string, id: string) =>
    apiRequest(`/notifications/${encodeURIComponent(id)}`, { method: 'DELETE', token }),

  // AI Tutor
  listConversations: (token: string) =>
    apiRequest<TutorConversationSummary[]>('/ai/conversations', { token }),
  getConversation: (token: string, id: string) =>
    apiRequest<TutorConversation>(`/ai/conversations/${encodeURIComponent(id)}`, { token }),
  deleteConversation: (token: string, id: string) =>
    apiRequest(`/ai/conversations/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  askTutor: (
    token: string,
    body: {
      conversationId?: string | null;
      message: string;
      mode: TutorMode;
      problemId?: string | null;
      problemTitle?: string;
      problemPattern?: string;
      code?: string;
      errorMessage?: string;
    }
  ) =>
    apiRequest<{ conversation: TutorConversation; reply: string; provider: string }>('/ai/tutor', {
      method: 'POST',
      body,
      token,
    }),
};
