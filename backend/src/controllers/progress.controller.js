import UserProgress from '../models/UserProgress.js';
import Submission from '../models/Submission.js';
import ReviewItem from '../models/ReviewItem.js';
import ActivityLog from '../models/ActivityLog.js';
import Achievement from '../models/Achievement.js';
import Notification from '../models/Notification.js';
import { evaluateAchievements, todayKey } from '../services/achievements.service.js';
import { createNotification, notifyBadgesUnlocked } from '../services/notifications.service.js';

const CONFIDENCE_DAYS = {
  again: 1,
  hard: 3,
  good: 7,
  easy: 14,
};

// GET /api/progress — full hydration snapshot for logged-in user
export const getAllProgress = async (req, res) => {
  try {
    const userId = req.user.uid;
    const [rows, reviews, logs, submissions, badges] = await Promise.all([
      UserProgress.find({ userId }).lean(),
      ReviewItem.find({ userId }).lean(),
      ActivityLog.find({ userId }).lean(),
      Submission.find({ userId }).sort({ createdAt: -1 }).limit(120).lean(),
      Achievement.find({ userId }).lean(),
    ]);

    const solvedIds = [];
    const attemptedIds = [];
    const bookmarks = [];
    const drafts = {};
    const notes = {};
    const customCases = {};

    for (const r of rows) {
      if (r.status === 'solved') solvedIds.push(r.problemId);
      else if (r.status === 'attempted') attemptedIds.push(r.problemId);
      if (r.isBookmarked) bookmarks.push(r.problemId);
      if (r.draftCode) drafts[r.problemId] = r.draftCode;
      if (r.notes) notes[r.problemId] = r.notes;
      if (Array.isArray(r.customTestCases) && r.customTestCases.length > 0) {
        customCases[r.problemId] = r.customTestCases;
      }
    }

    const reviewQueue = {};
    for (const rv of reviews) {
      reviewQueue[rv.problemId] = {
        nextReviewAt: rv.nextReviewAt.toISOString(),
        intervalDays: rv.intervalDays,
        confidence: rv.confidence,
        lastReviewedAt: rv.lastReviewedAt.toISOString(),
      };
    }

    const activityLog = {};
    for (const l of logs) activityLog[l.date] = l.count;

    const submissionsMap = {};
    for (const s of submissions) {
      if (!submissionsMap[s.problemId]) submissionsMap[s.problemId] = [];
      if (submissionsMap[s.problemId].length < 20) {
        submissionsMap[s.problemId].push({
          id: s._id.toString(),
          timestamp: s.createdAt.toISOString(),
          passed: s.passed,
          total: s.total,
          runtimeMs: s.runtimeMs,
          status: s.status,
        });
      }
    }

    res.json({
      solvedIds,
      attemptedIds,
      bookmarks,
      drafts,
      notes,
      customCases,
      reviewQueue,
      activityLog,
      submissions: submissionsMap,
      badges: badges.map((b) => b.badgeId),
    });
  } catch (err) {
    console.error('Get Progress Error:', err.message);
    res.status(500).json({ error: 'Failed to load progress' });
  }
};

// PUT /api/progress/:problemId/draft
export const saveDraft = async (req, res) => {
  try {
    const { problemId } = req.params;
    const code = typeof req.body.code === 'string' ? req.body.code.slice(0, 50000) : '';
    await UserProgress.findOneAndUpdate(
      { userId: req.user.uid, problemId },
      { $set: { draftCode: code } },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Save Draft Error:', err.message);
    res.status(500).json({ error: 'Failed to save draft' });
  }
};

// PUT /api/progress/:problemId/notes
export const saveNotes = async (req, res) => {
  try {
    const { problemId } = req.params;
    const notes = typeof req.body.notes === 'string' ? req.body.notes.slice(0, 20000) : '';
    await UserProgress.findOneAndUpdate(
      { userId: req.user.uid, problemId },
      { $set: { notes } },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Save Notes Error:', err.message);
    res.status(500).json({ error: 'Failed to save notes' });
  }
};

// PUT /api/progress/:problemId/custom-cases
export const saveCustomCases = async (req, res) => {
  try {
    const { problemId } = req.params;
    const raw = Array.isArray(req.body.customCases) ? req.body.customCases.slice(0, 20) : [];
    const cleaned = raw.map((c, idx) => ({
      id: String(c.id || `custom-${idx}`),
      label: String(c.label || `Custom ${idx + 1}`).slice(0, 40),
      args: Array.isArray(c.args) ? c.args : [],
      expected: c.expected,
    }));
    await UserProgress.findOneAndUpdate(
      { userId: req.user.uid, problemId },
      { $set: { customTestCases: cleaned } },
      { upsert: true }
    );
    res.json({ ok: true, count: cleaned.length });
  } catch (err) {
    console.error('Save Custom Cases Error:', err.message);
    res.status(500).json({ error: 'Failed to save custom test cases' });
  }
};

// PATCH /api/progress/:problemId/bookmark
export const toggleBookmark = async (req, res) => {
  try {
    const { problemId } = req.params;
    const existing = await UserProgress.findOne({ userId: req.user.uid, problemId });
    const nextValue = !existing?.isBookmarked;
    await UserProgress.findOneAndUpdate(
      { userId: req.user.uid, problemId },
      { $set: { isBookmarked: nextValue } },
      { upsert: true }
    );
    res.json({ problemId, isBookmarked: nextValue });
  } catch (err) {
    console.error('Toggle Bookmark Error:', err.message);
    res.status(500).json({ error: 'Failed to toggle bookmark' });
  }
};

// POST /api/submissions
export const recordSubmission = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { problemId, code = '', language = 'javascript', status, passed = 0, total = 0, runtimeMs = 0, errorLine = null } = req.body;
    if (!problemId || !status) {
      return res.status(400).json({ error: 'problemId and status are required' });
    }

    const sub = await Submission.create({
      userId,
      problemId,
      language,
      code: String(code).slice(0, 50000),
      status,
      passed: Number(passed),
      total: Number(total),
      runtimeMs: Number(runtimeMs),
      errorLine: errorLine ? Number(errorLine) : null,
    });

    const existing = await UserProgress.findOne({ userId, problemId });
    const isAccepted = status === 'accepted';
    const nextStatus = existing?.status === 'solved' || isAccepted ? 'solved' : 'attempted';
    const bestRuntimeMs = isAccepted
      ? existing?.bestRuntimeMs != null
        ? Math.min(existing.bestRuntimeMs, Number(runtimeMs))
        : Number(runtimeMs)
      : existing?.bestRuntimeMs ?? null;

    await UserProgress.findOneAndUpdate(
      { userId, problemId },
      {
        $set: {
          status: nextStatus,
          draftCode: String(code).slice(0, 50000),
          bestRuntimeMs,
          ...(isAccepted && !existing?.solvedAt ? { solvedAt: new Date() } : {}),
        },
      },
      { upsert: true }
    );

    const date = todayKey();
    await ActivityLog.findOneAndUpdate(
      { userId, date },
      { $inc: { count: 1 } },
      { upsert: true }
    );

    if (isAccepted) {
      const existingReview = await ReviewItem.findOne({ userId, problemId });
      if (!existingReview) {
        const nextReviewAt = new Date();
        nextReviewAt.setDate(nextReviewAt.getDate() + 3);
        await ReviewItem.create({
          userId,
          problemId,
          confidence: 'hard',
          intervalDays: 3,
          nextReviewAt,
          lastReviewedAt: new Date(),
        });
      }
    }

    const stats = await evaluateAchievements(userId);

    if (isAccepted && existing?.status !== 'solved') {
      await createNotification({
        userId,
        type: 'accepted',
        title: `Problem Solved: ${problemId}`,
        message: `All ${total} test cases passed in ${runtimeMs} ms! Added to your review schedule.`,
        link: `/problems/${problemId}`,
        dedupeKey: `solved-${problemId}`,
      });
    }
    if (stats.newlyUnlocked.length > 0) {
      await notifyBadgesUnlocked(userId, stats.newlyUnlocked);
    }

    res.status(201).json({
      submission: {
        id: sub._id.toString(),
        timestamp: sub.createdAt.toISOString(),
        passed: sub.passed,
        total: sub.total,
        runtimeMs: sub.runtimeMs,
        status: sub.status,
      },
      newlyUnlocked: stats.newlyUnlocked,
      streak: stats.streak,
    });
  } catch (err) {
    console.error('Record Submission Error:', err.message);
    res.status(500).json({ error: 'Failed to record submission' });
  }
};

// GET /api/submissions/:problemId
export const getSubmissions = async (req, res) => {
  try {
    const rows = await Submission.find({
      userId: req.user.uid,
      problemId: req.params.problemId,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json(
      rows.map((s) => ({
        id: s._id.toString(),
        timestamp: s.createdAt.toISOString(),
        passed: s.passed,
        total: s.total,
        runtimeMs: s.runtimeMs,
        status: s.status,
      }))
    );
  } catch (err) {
    console.error('Get Submissions Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
};

// PUT /api/review/:problemId
export const rateConfidence = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { problemId } = req.params;
    const { confidence } = req.body;
    const days = CONFIDENCE_DAYS[confidence];
    if (!days) return res.status(400).json({ error: 'Invalid confidence rating' });

    const nextReviewAt = new Date();
    nextReviewAt.setDate(nextReviewAt.getDate() + days);

    const rv = await ReviewItem.findOneAndUpdate(
      { userId, problemId },
      { $set: { confidence, intervalDays: days, nextReviewAt, lastReviewedAt: new Date() } },
      { upsert: true, new: true }
    );

    await UserProgress.findOneAndUpdate(
      { userId, problemId },
      { $set: { status: 'solved' } },
      { upsert: true }
    );

    await ActivityLog.findOneAndUpdate(
      { userId, date: todayKey() },
      { $inc: { count: 1 } },
      { upsert: true }
    );

    const stats = await evaluateAchievements(userId);
    if (stats.newlyUnlocked.length > 0) {
      await notifyBadgesUnlocked(userId, stats.newlyUnlocked);
    }

    res.json({
      problemId,
      review: {
        nextReviewAt: rv.nextReviewAt.toISOString(),
        intervalDays: rv.intervalDays,
        confidence: rv.confidence,
        lastReviewedAt: rv.lastReviewedAt.toISOString(),
      },
      newlyUnlocked: stats.newlyUnlocked,
    });
  } catch (err) {
    console.error('Rate Confidence Error:', err.message);
    res.status(500).json({ error: 'Failed to schedule review' });
  }
};

// DELETE /api/progress/reset
export const resetAllProgress = async (req, res) => {
  try {
    const userId = req.user.uid;
    await Promise.all([
      UserProgress.deleteMany({ userId }),
      Submission.deleteMany({ userId }),
      ReviewItem.deleteMany({ userId }),
      ActivityLog.deleteMany({ userId }),
      Achievement.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Reset Progress Error:', err.message);
    res.status(500).json({ error: 'Failed to reset progress' });
  }
};
