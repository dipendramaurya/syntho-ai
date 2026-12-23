import mongoose from 'mongoose';
import Generation from '../models/Generation.js';
import GenerationFeedback from '../models/GenerationFeedback.js';

const getOwnedGeneration = async (generationId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(generationId)) return null;
  return Generation.findOne({ _id: generationId, userId }).select('_id');
};

export const getGenerationFeedback = async (req, res) => {
  try {
    const rawIds = req.query.generationIds;
    if (typeof rawIds !== 'string' || !rawIds.trim()) {
      return res.status(400).json({ success: false, message: 'generationIds are required' });
    }

    const generationIds = [...new Set(rawIds.split(',').map((id) => id.trim()).filter(Boolean))];
    if (generationIds.length > 50 || generationIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ success: false, message: 'Provide up to 50 valid generation IDs' });
    }

    const ownedGenerations = await Generation.find({
      _id: { $in: generationIds },
      userId: req.user._id,
    }).distinct('_id');

    const feedback = await GenerationFeedback.aggregate([
      { $match: { generationId: { $in: ownedGenerations } } },
      {
        $group: {
          _id: '$generationId',
          averageRating: { $avg: '$rating' },
          ratingCount: { $sum: 1 },
          myRating: {
            $max: {
              $cond: [{ $eq: ['$userId', req.user._id] }, '$rating', null],
            },
          },
        },
      },
    ]);

    const data = Object.fromEntries(
      feedback.map((entry) => [
        entry._id.toString(),
        {
          averageRating: Math.round(entry.averageRating * 10) / 10,
          ratingCount: entry.ratingCount,
          myRating: entry.myRating,
        },
      ])
    );

    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load generation feedback' });
  }
};

export const saveGenerationFeedback = async (req, res) => {
  try {
    const { generationId } = req.params;
    const { rating, comment = '' } = req.body;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be a whole number from 1 to 5' });
    }
    if (typeof comment !== 'string' || comment.trim().length > 500) {
      return res.status(400).json({ success: false, message: 'Comment must be 500 characters or fewer' });
    }

    const generation = await getOwnedGeneration(generationId, req.user._id);
    if (!generation) {
      return res.status(404).json({ success: false, message: 'Generation not found' });
    }

    await GenerationFeedback.findOneAndUpdate(
      { generationId: generation._id, userId: req.user._id },
      { $set: { rating, comment: comment.trim() } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    const [summary] = await GenerationFeedback.aggregate([
      { $match: { generationId: generation._id } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          ratingCount: { $sum: 1 },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: {
        averageRating: Math.round(summary.averageRating * 10) / 10,
        ratingCount: summary.ratingCount,
        myRating: rating,
      },
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Unable to save generation feedback' });
  }
};
