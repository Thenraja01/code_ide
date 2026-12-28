import mongoose from 'mongoose';

const diffSchema = new mongoose.Schema(
  {
    fileId: { type: String, required: true },
    sessionId: { type: String, required: true },
    diff: { type: String },
    status: { type: String, default: 'pending' },
    userId: { type: String },
    requestId: { type: String },
    expiresAt: { type: Number },
  },
  { timestamps: true }
);

diffSchema.index({ fileId: 1, sessionId: 1 }, { unique: true });

const Diff = mongoose.model('Diff', diffSchema);

export default Diff;
