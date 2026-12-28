import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    count: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

activityLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model('ActivityLog', activityLogSchema);
