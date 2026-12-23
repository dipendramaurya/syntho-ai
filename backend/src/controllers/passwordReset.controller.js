import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import PasswordReset from '../models/PasswordReset.js';
import { sendPasswordResetEmail } from '../services/email.service.js';

const resetUrl = (token) => {
  const baseUrl = process.env.PUBLIC_FRONTEND_URL
    || (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim();
  return `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;
};

export const requestPasswordReset = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    const user = await User.findOne({ email });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      await PasswordReset.deleteMany({ userId: user._id, usedAt: null });
      await PasswordReset.create({
        userId: user._id,
        tokenHash,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });

      try {
        await sendPasswordResetEmail(user.email, resetUrl(token));
      } catch (error) {
        await PasswordReset.deleteOne({ tokenHash });
        console.error('Password reset email delivery failed:', error.message);
        return res.status(503).json({ success: false, message: 'Password reset email is unavailable. Please try again later.' });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
    });
  } catch (error) {
    console.error('Password reset request failed:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to process the password reset request' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (typeof token !== 'string' || !token || typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: 'A valid reset token and an 8-128 character password are required' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const reset = await PasswordReset.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!reset) {
      return res.status(400).json({ success: false, message: 'Reset link is invalid or expired. Request a new one.' });
    }

    const user = await User.findById(reset.userId);
    if (!user) return res.status(400).json({ success: false, message: 'Reset link is invalid or expired. Request a new one.' });

    user.password = await bcrypt.hash(password, await bcrypt.genSalt(10));
    await user.save();
    reset.usedAt = new Date();
    await reset.save();
    await PasswordReset.deleteMany({ userId: user._id, _id: { $ne: reset._id } });

    return res.status(200).json({ success: true, message: 'Password reset successfully. Please sign in.' });
  } catch (error) {
    console.error('Password reset failed:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to reset the password' });
  }
};
