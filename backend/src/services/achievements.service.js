import Achievement from '../models/Achievement.js';
import ActivityLog from '../models/ActivityLog.js';
import UserProgress from '../models/UserProgress.js';

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeStreak(activityMap) {
  const today = new Date();
  const todayCount = activityMap[todayKey(today)] ?? 0;

  let current = 0;
  const cursor = new Date(today);
  if ((activityMap[todayKey(cursor)] ?? 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((activityMap[todayKey(cursor)] ?? 0) > 0) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const dates = Object.keys(activityMap)
    .filter((k) => activityMap[k] > 0)
    .sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const key of dates) {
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

export const BADGE_RULES = [
  { id: 'first', check: (s) => s.solvedCount >= 1 },
  { id: 'streak3', check: (s) => s.longestStreak >= 3 },
  { id: 'five', check: (s) => s.solvedCount >= 5 },
  { id: 'streak7', check: (s) => s.longestStreak >= 7 },
  { id: 'half', check: (s) => s.solvedCount >= 12 },
  { id: 'master', check: (s) => s.solvedCount >= 24 },
];

export async function evaluateAchievements(userId) {
  const [solvedCount, logs, existing] = await Promise.all([
    UserProgress.countDocuments({ userId, status: 'solved' }),
    ActivityLog.find({ userId }).lean(),
    Achievement.find({ userId }).lean(),
  ]);

  const activityMap = {};
  for (const row of logs) activityMap[row.date] = row.count;
  const streak = computeStreak(activityMap);

  const unlockedSet = new Set(existing.map((a) => a.badgeId));
  const newlyUnlocked = [];

  for (const rule of BADGE_RULES) {
    if (!unlockedSet.has(rule.id) && rule.check({ solvedCount, longestStreak: streak.longest })) {
      await Achievement.updateOne(
        { userId, badgeId: rule.id },
        { $setOnInsert: { unlockedAt: new Date() } },
        { upsert: true }
      );
      newlyUnlocked.push(rule.id);
    }
  }

  return { newlyUnlocked, streak, solvedCount, activityMap };
}
