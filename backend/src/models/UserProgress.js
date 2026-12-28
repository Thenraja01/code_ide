import mongoose from 'mongoose';

const customTestCaseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, default: 'Custom' },
    args: { type: [mongoose.Schema.Types.Mixed], default: [] },
    expected: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const userProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['todo', 'attempted', 'solved'],
      default: 'todo',
    },
    draftCode: { type: String, default: '' },
    notes: { type: String, default: '' },
    isBookmarked: { type: Boolean, default: false },
    customTestCases: { type: [customTestCaseSchema], default: [] },
    bestRuntimeMs: { type: Number, default: null },
    solvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userProgressSchema.index({ userId: 1, problemId: 1 }, { unique: true });
userProgressSchema.index({ userId: 1, status: 1 });
userProgressSchema.index({ userId: 1, isBookmarked: 1 });

export default mongoose.model('UserProgress', userProgressSchema);
