import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import authMiddleware from '../middlewares/auth.middleware.js';
import {
  listConversations,
  getConversation,
  deleteConversation,
  askTutor,
} from '../controllers/aiTutor.controller.js';

const router = Router();

const aiLimiter = rateLimit({
  max: 40,
  windowMs: 15 * 60 * 1000,
  message: { error: 'Too many AI Tutor requests, please wait a few minutes.' },
});

router.use(authMiddleware);

router.get('/conversations', listConversations);
router.get('/conversations/:id', getConversation);
router.delete('/conversations/:id', deleteConversation);
router.post('/tutor', aiLimiter, askTutor);

export default router;
