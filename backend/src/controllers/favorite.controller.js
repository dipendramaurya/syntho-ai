import Generation from '../models/Generation.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getPositiveInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const getFavorites = async (req, res) => {
  try {
    const page = getPositiveInteger(req.query.page, 1);
    const limit = Math.min(getPositiveInteger(req.query.limit, 12), 50);
    const filter = { userId: req.user._id, favorite: true };
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

    if (query) {
      const safeQuery = new RegExp(escapeRegex(query), 'i');
      filter.$or = [{ prompt: safeQuery }, { content: safeQuery }];
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    const [favorites, total] = await Promise.all([
      Generation.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Generation.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      count: favorites.length,
      data: favorites,
    });
  } catch (error) {
    console.error('Favorites retrieval error:', error);
    res.status(500).json({ success: false, message: 'Unable to load favorites' });
  }
};
