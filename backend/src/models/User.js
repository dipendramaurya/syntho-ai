import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    avatar: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    subscriptionPlan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free',
    },
    tokensUsed: {
      type: Number,
      default: 0,
    },
    tokenLimit: {
      type: Number,
      default: 5000, // Free tier default token limit
    },
    usageAlertThreshold: {
      type: Number,
      enum: [50, 75, 80, 90, 100],
      default: 80,
    },
    planRenewalAt: {
      type: Date,
      default: null,
    },
    planUpgradedAt: {
      type: Date,
      default: null,
    },
    phone: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Model creation aur Export
const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;