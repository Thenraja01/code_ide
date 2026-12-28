import Notification from '../models/Notification.js';
import { ensureDailyReviewReminder } from '../services/notifications.service.js';

const serialize = (n) => ({
  id: n._id.toString(),
  type: n.type,
  title: n.title,
  message: n.message,
  link: n.link || '/dashboard',
  read: !!n.read,
  createdAt: n.createdAt?.toISOString?.() || new Date().toISOString(),
});

// GET /api/notifications
export const listNotifications = async (req, res) => {
  try {
    const userId = req.user.uid;
    await ensureDailyReviewReminder(userId);

    const rows = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const unreadCount = rows.filter((r) => !r.read).length;
    res.json({
      notifications: rows.map(serialize),
      unreadCount,
    });
  } catch (err) {
    console.error('List Notifications Error:', err.message);
    res.status(500).json({ error: 'Failed to load notifications' });
  }
};

// PATCH /api/notifications/:id/read
export const markNotificationRead = async (req, res) => {
  try {
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.uid },
      { $set: { read: true } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Notification not found' });
    res.json(serialize(updated));
  } catch {
    res.status(400).json({ error: 'Invalid notification id' });
  }
};

// POST /api/notifications/read-all
export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user.uid, read: false },
      { $set: { read: true } }
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Mark All Read Error:', err.message);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
};

// DELETE /api/notifications/:id
export const deleteNotification = async (req, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user.uid });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Invalid notification id' });
  }
};
