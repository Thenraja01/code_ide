import mongoose from 'mongoose';

const reviewItemSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: String, required: true, trim: true },
    confidence: {
      type: String,
      enum: ['again', 'hard', 'good', 'easy'],
      default: 'hard',
    },
    intervalDays: { type: Number, default: 3, min: 1 },
    nextReviewAt: { type: Date, required: true },
    lastReviewedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

reviewItemSchema.index({ userId: 1, problemId: 1 }, { unique: true });
reviewItemSchema.index({ userId: 1, nextReviewAt: 1 });

export default mongoose.model('ReviewItem', reviewItemSchema);
