import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    mode: {
      type: String,
      enum: ['chat', 'hint', 'debug', 'complexity', 'explain', 'edge_cases'],
      default: 'chat',
    },
    provider: { type: String, default: 'local' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'DSA Tutor Session', trim: true, maxlength: 120 },
    problemId: { type: String, default: null },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

aiConversationSchema.index({ userId: 1, updatedAt: -1 });
aiConversationSchema.index({ userId: 1, problemId: 1 });

export default mongoose.model('AiConversation', aiConversationSchema);
