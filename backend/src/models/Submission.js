import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: String, required: true, trim: true },
    language: { type: String, default: 'javascript' },
    code: { type: String, default: '' },
    status: {
      type: String,
      enum: ['accepted', 'wrong_answer', 'runtime_error', 'timeout', 'syntax_error'],
      required: true,
    },
    passed: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    runtimeMs: { type: Number, default: 0 },
    errorLine: { type: Number, default: null },
  },
  { timestamps: true }
);

submissionSchema.index({ userId: 1, problemId: 1, createdAt: -1 });
submissionSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('Submission', submissionSchema);
