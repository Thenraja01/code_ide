import User from '../models/User.js';
import UserProgress from '../models/UserProgress.js';
import ReviewItem from '../models/ReviewItem.js';
import ActivityLog from '../models/ActivityLog.js';
import Achievement from '../models/Achievement.js';
import { computeStreak } from '../services/achievements.service.js';

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name || null,
  email: user.email,
  avatar: user.avatar || null,
  bio: user.bio || '',
  emailVerified: user.emailVerified || false,
  linkedProviders: user.linkedProviders || [],
  githubUsername: user.githubUsername || null,
  settings: user.settings || {
    fontSize: 14,
    tabSize: 2,
    wordWrap: true,
    minimap: false,
    dailyGoal: 2,
    theme: 'dark',
  },
  createdAt: user.createdAt?.toISOString?.() || null,
});

// PATCH /api/profile
export const updateProfile = async (req, res) => {
  try {
    const { name, bio } = req.body;
    const updates = {};
    if (typeof name === 'string') updates.name = name.trim().slice(0, 80);
    if (typeof bio === 'string') updates.bio = bio.trim().slice(0, 300);

    const user = await User.findByIdAndUpdate(req.user.uid, updates, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json(publicUser(user));
  } catch (err) {
    console.error('Update Profile Error:', err.message);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

// PATCH /api/settings
export const updateSettings = async (req, res) => {
  try {
    const allowed = ['fontSize', 'tabSize', 'wordWrap', 'minimap', 'dailyGoal', 'theme'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[`settings.${key}`] = req.body[key];
    }

    const user = await User.findByIdAndUpdate(req.user.uid, { $set: updates }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json(user.settings);
  } catch (err) {
    console.error('Update Settings Error:', err.message);
    res.status(500).json({ error: 'Failed to update settings' });
  }
};

// GET /api/dashboard
export const getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user.uid;
    const [progressRows, logs, badges, dueCount] = await Promise.all([
      UserProgress.find({ userId }).lean(),
      ActivityLog.find({ userId }).lean(),
      Achievement.find({ userId }).lean(),
      ReviewItem.countDocuments({ userId, nextReviewAt: { $lte: new Date() } }),
    ]);

    const activityLog = {};
    for (const row of logs) activityLog[row.date] = row.count;
    const streak = computeStreak(activityLog);

    res.json({
      solvedCount: progressRows.filter((r) => r.status === 'solved').length,
      attemptedCount: progressRows.filter((r) => r.status === 'attempted').length,
      bookmarkCount: progressRows.filter((r) => r.isBookmarked).length,
      dueReviewCount: dueCount,
      streak,
      activityLog,
      badges: badges.map((b) => b.badgeId),
    });
  } catch (err) {
    console.error('Dashboard Summary Error:', err.message);
    res.status(500).json({ error: 'Failed to load dashboard summary' });
  }
};
