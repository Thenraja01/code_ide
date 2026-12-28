import mongoose from 'mongoose';

const aiStreamSchema = new mongoose.Schema(
  {
    fileId: { type: String, required: true },
    sessionId: { type: String, required: true },
    chunk: { type: String, required: true },
    expiresAt: { type: Number },
  },
  { timestamps: true }
);

aiStreamSchema.index({ fileId: 1, sessionId: 1 });
aiStreamSchema.index({ sessionId: 1 });

const AiStream = mongoose.model('AiStream', aiStreamSchema);

export default AiStream;
