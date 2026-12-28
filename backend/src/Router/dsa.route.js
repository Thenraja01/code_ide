import { Router } from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {
  updateProfile,
  updateSettings,
  getDashboardSummary,
} from '../controllers/profile.controller.js';
import {
  getAllProgress,
  saveDraft,
  saveNotes,
  saveCustomCases,
  toggleBookmark,
  recordSubmission,
  getSubmissions,
  rateConfidence,
  resetAllProgress,
} from '../controllers/progress.controller.js';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../controllers/notification.controller.js';

const router = Router();
router.use(authMiddleware);

router.patch('/profile', updateProfile);
router.patch('/settings', updateSettings);
router.get('/dashboard', getDashboardSummary);

router.get('/progress', getAllProgress);
router.put('/progress/:problemId/draft', saveDraft);
router.put('/progress/:problemId/notes', saveNotes);
router.put('/progress/:problemId/custom-cases', saveCustomCases);
router.patch('/progress/:problemId/bookmark', toggleBookmark);
router.delete('/progress/reset', resetAllProgress);

router.post('/submissions', recordSubmission);
router.get('/submissions/:problemId', getSubmissions);

router.put('/review/:problemId', rateConfidence);

router.get('/notifications', listNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.post('/notifications/read-all', markAllNotificationsRead);
router.delete('/notifications/:id', deleteNotification);

export default router;
