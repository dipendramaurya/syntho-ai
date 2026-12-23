import { getUserUsageAnalytics } from '../services/analytics.service.js';

// @desc Get usage stats for current user
// @route GET /api/analytics/usage
// @access Private
export const getUsageStats = async (req, res) => {
  try {
    const data = await getUserUsageAnalytics(req.user._id);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
