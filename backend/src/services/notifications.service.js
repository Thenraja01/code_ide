import Notification from '../models/Notification.js';
import ReviewItem from '../models/ReviewItem.js';
import { todayKey } from './achievements.service.js';

export const BADGE_TITLES = {
  first: 'First Solve',
  streak3: 'Momentum (3-Day Streak)',
  five: 'Problem Solver (5 Solved)',
  streak7: 'Consistent (7-Day Streak)',
  half: 'Halfway Hero (12 Solved)',
  master: 'DSA Master (All 24 Solved)',
};

export async function createNotification({ userId, type, title, message, link = '/dashboard', dedupeKey = null }) {
  if (dedupeKey) {
    await Notification.updateOne(
      { userId, dedupeKey },
      { $setOnInsert: { type, title, message, link, read: false } },
      { upsert: true }
    );
    return;
  }
  await Notification.create({ userId, type, title, message, link, read: false });
}

export async function ensureDailyReviewReminder(userId) {
  const dueCount = await ReviewItem.countDocuments({
    userId,
    nextReviewAt: { $lte: new Date() },
  });
  if (dueCount <= 0) return;

  await createNotification({
    userId,
    type: 'review',
    title: `${dueCount} problem${dueCount > 1 ? 's' : ''} due for review`,
    message: 'Reinforce your spaced-repetition queue today to keep patterns fresh.',
    link: '/review',
    dedupeKey: `review-due-${todayKey()}`,
  });
}

export async function notifyBadgesUnlocked(userId, badgeIds) {
  for (const id of badgeIds) {
    await createNotification({
      userId,
      type: 'badge',
      title: `Badge Unlocked: ${BADGE_TITLES[id] || id}`,
      message: 'Nice work! Check your Achievement showcase on the Dashboard.',
      link: '/dashboard',
      dedupeKey: `badge-${id}`,
    });
  }
}
