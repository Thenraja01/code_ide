import mongoose from 'mongoose';

const analysisResultSchema = new mongoose.Schema(
  {
    fileId: { type: String, required: true },
    sessionId: { type: String, required: true },
    bugs: { type: String },
    explanation: { type: String },
    analyzedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

analysisResultSchema.index({ fileId: 1, sessionId: 1 });

const AnalysisResult = mongoose.model('AnalysisResult', analysisResultSchema);

export default AnalysisResult;
