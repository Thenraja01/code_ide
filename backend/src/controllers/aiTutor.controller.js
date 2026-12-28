import AiConversation from '../models/AiConversation.js';
import { generateTutorReply } from '../services/aiTutor.service.js';

const serializeConv = (c, includeMessages = false) => ({
  id: c._id.toString(),
  title: c.title,
  problemId: c.problemId || null,
  messageCount: c.messages?.length ?? 0,
  updatedAt: c.updatedAt?.toISOString?.() || new Date().toISOString(),
  ...(includeMessages
    ? {
        messages: (c.messages || []).map((m, idx) => ({
          id: `${c._id}-${idx}`,
          role: m.role,
          content: m.content,
          mode: m.mode,
          provider: m.provider,
          createdAt: m.createdAt?.toISOString?.() || new Date().toISOString(),
        })),
      }
    : {}),
});

// GET /api/ai/conversations
export const listConversations = async (req, res) => {
  try {
    const rows = await AiConversation.find({ userId: req.user.uid })
      .sort({ updatedAt: -1 })
      .limit(40)
      .lean();
    res.json(rows.map((c) => serializeConv(c, false)));
  } catch (err) {
    console.error('List Conversations Error:', err.message);
    res.status(500).json({ error: 'Failed to load AI conversations' });
  }
};

// GET /api/ai/conversations/:id
export const getConversation = async (req, res) => {
  try {
    const conv = await AiConversation.findOne({ _id: req.params.id, userId: req.user.uid }).lean();
    if (!conv) return res.status(404).json({ error: 'Conversation not found' });
    res.json(serializeConv(conv, true));
  } catch (err) {
    res.status(400).json({ error: 'Invalid conversation id' });
  }
};

// DELETE /api/ai/conversations/:id
export const deleteConversation = async (req, res) => {
  try {
    await AiConversation.findOneAndDelete({ _id: req.params.id, userId: req.user.uid });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: 'Failed to delete conversation' });
  }
};

// POST /api/ai/tutor
export const askTutor = async (req, res) => {
  try {
    const userId = req.user.uid;
    const {
      conversationId,
      message,
      mode = 'chat',
      problemId = null,
      problemTitle = '',
      problemPattern = '',
      code = '',
      errorMessage = '',
    } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'message is required' });
    }

    let conv = null;
    if (conversationId) {
      conv = await AiConversation.findOne({ _id: conversationId, userId }).catch(() => null);
    }

    if (!conv) {
      const titleSource = problemTitle ? `${problemTitle} — ${mode}` : message.trim();
      conv = new AiConversation({
        userId,
        problemId: problemId || null,
        title: titleSource.slice(0, 60),
        messages: [],
      });
    }

    const { reply, provider } = await generateTutorReply({
      message: message.trim(),
      mode,
      problemTitle,
      problemPattern,
      code,
      errorMessage,
      history: conv.messages,
    });

    conv.messages.push({ role: 'user', content: message.trim(), mode, provider: 'user' });
    conv.messages.push({ role: 'assistant', content: reply, mode, provider });
    await conv.save();

    res.json({
      conversation: serializeConv(conv, true),
      reply,
      provider,
    });
  } catch (err) {
    console.error('AI Tutor Error:', err.message);
    res.status(500).json({ error: 'AI Tutor failed to respond' });
  }
};
