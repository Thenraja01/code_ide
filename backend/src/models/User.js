import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    fontSize: { type: Number, default: 14, min: 12, max: 20 },
    tabSize: { type: Number, default: 2, enum: [2, 4] },
    wordWrap: { type: Boolean, default: true },
    minimap: { type: Boolean, default: false },
    dailyGoal: { type: Number, default: 2, min: 1, max: 10 },
    theme: { type: String, default: 'dark', enum: ['light', 'dark', 'system'] },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    avatar: { type: String },
    bio: { type: String, default: '', maxlength: 300 },

    // Password is only present for email/password users
    password: { type: String, select: false },

    emailVerified: { type: Boolean, default: false },
    pendingOtp: { type: String },
    otpExpiresAt: { type: Number },

    linkedProviders: { type: [String], default: [] },
    githubId: { type: String, index: true, sparse: true },
    githubUsername: { type: String },
    githubAccessToken: { type: String },
    googleId: { type: String, index: true, sparse: true },

    settings: { type: settingsSchema, default: () => ({}) },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);

export default User;
