import Generation from '../models/Generation.js';
import User from '../models/User.js';

export const getUserUsageAnalytics = async (userId) => {
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const recentFilter = { userId, createdAt: { $gte: since } };
  const [totalGenerations, totalUsage, recent, daily, categories, user] = await Promise.all([
    Generation.countDocuments({ userId }),
    Generation.aggregate([
      { $match: { userId } },
      { $group: { _id: null, total: { $sum: '$tokensUsed' } } },
    ]),
    Generation.aggregate([
      { $match: recentFilter },
      { $group: { _id: null, count: { $sum: 1 }, tokens: { $sum: '$tokensUsed' } } },
    ]),
    Generation.aggregate([
      { $match: recentFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          tokens: { $sum: '$tokensUsed' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Generation.aggregate([
      { $match: recentFilter },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          tokens: { $sum: '$tokensUsed' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    User.findById(userId).select('subscriptionPlan tokensUsed tokenLimit usageAlertThreshold'),
  ]);

  const recentStats = recent[0] || { count: 0, tokens: 0 };

  return {
    totalGenerations,
    totalTokens: totalUsage[0]?.total || 0,
    recentCount: recentStats.count,
    recentTokens: recentStats.tokens,
    daily,
    categories,
    subscriptionPlan: user?.subscriptionPlan,
    tokensUsed: user?.tokensUsed,
    tokenLimit: user?.tokenLimit,
    usageAlertThreshold: user?.usageAlertThreshold ?? 80,
    tokenUsagePercent: user?.tokenLimit ? Math.min(100, Math.round((user.tokensUsed / user.tokenLimit) * 100)) : 0,
    usageAlert: user?.tokenLimit
      ? user.tokensUsed / user.tokenLimit * 100 >= (user.usageAlertThreshold ?? 80)
      : false,
  };
};
