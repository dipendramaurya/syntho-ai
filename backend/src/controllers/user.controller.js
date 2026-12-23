import User from '../models/User.js';
import bcrypt from 'bcryptjs';

// @desc    Get user profile data
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.body.username !== undefined) {
      if (typeof req.body.username !== 'string' || req.body.username.trim().length < 2 || req.body.username.trim().length > 40) {
        return res.status(400).json({ success: false, message: 'Username must be between 2 and 40 characters' });
      }
      user.username = req.body.username.trim();
    }

    if (req.body.avatar !== undefined) {
      if (typeof req.body.avatar !== 'string' || req.body.avatar.length > 2048) {
        return res.status(400).json({ success: false, message: 'Avatar must be a valid URL or empty' });
      }
      const avatar = req.body.avatar.trim();
      if (avatar) {
        let avatarUrl;
        try {
          avatarUrl = new URL(avatar);
        } catch {
          return res.status(400).json({ success: false, message: 'Avatar must be a valid URL or empty' });
        }
        if (!['http:', 'https:'].includes(avatarUrl.protocol)) {
          return res.status(400).json({ success: false, message: 'Avatar must be a valid URL or empty' });
        }
      }
      user.avatar = avatar;
    }

    if (req.body.usageAlertThreshold !== undefined) {
      const threshold = Number(req.body.usageAlertThreshold);
      if (![50, 75, 80, 90, 100].includes(threshold)) {
        return res.status(400).json({ success: false, message: 'Usage alert threshold must be 50, 75, 80, 90, or 100' });
      }
      user.usageAlertThreshold = threshold;
    }

    if (req.body.newPassword !== undefined && req.body.newPassword !== '') {
      if (typeof req.body.currentPassword !== 'string' || !req.body.currentPassword) {
        return res.status(400).json({ success: false, message: 'Enter your current password to set a new password' });
      }
      if (!(await bcrypt.compare(req.body.currentPassword, user.password))) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect' });
      }
      if (typeof req.body.newPassword !== 'string' || req.body.newPassword.length < 8 || req.body.newPassword.length > 128) {
        return res.status(400).json({ success: false, message: 'New password must be between 8 and 128 characters' });
      }
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.newPassword, salt);
    }

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      data: {
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        subscriptionPlan: updatedUser.subscriptionPlan,
        tokensUsed: updatedUser.tokensUsed,
        tokenLimit: updatedUser.tokenLimit,
        usageAlertThreshold: updatedUser.usageAlertThreshold,
        planRenewalAt: updatedUser.planRenewalAt,
      },
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};