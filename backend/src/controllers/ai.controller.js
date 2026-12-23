import Generation from '../models/Generation.js';
import User from '../models/User.js';
import { generateGeminiContent } from '../services/gemini.service.js';
import GenerationVersion from '../models/GenerationVersion.js';
import { buildGenerationExport } from '../services/generationExport.service.js';

// @desc    Generate AI Content
// @route   POST /api/ai/generate
// @access  Private
export const generateContent = async (req, res) => {
  try {
    const { prompt, category = 'general' } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, message: 'Prompt is required' });
    }

    const user = await User.findById(req.user._id);

    // Check if user has exceeded token limit
    if (user.tokensUsed >= user.tokenLimit) {
      return res.status(403).json({
        success: false,
        message: 'Token limit reached. Please upgrade your plan to generate more content.',
      });
    }

    // Generate content via the Gemini service wrapper
    const generatedText = await generateGeminiContent(prompt);
    
    // Approximate token counting or estimation
    const estimatedTokens = Math.ceil((prompt.length + generatedText.length) / 4);

    // Save generation history
    const generation = await Generation.create({
      userId: user._id,
      prompt,
      content: generatedText,
      category,
      tokensUsed: estimatedTokens,
    });

    // Update user's total token count
    user.tokensUsed += estimatedTokens;
    await user.save();

    res.status(201).json({
      success: true,
      data: generation,
      remainingTokens: user.tokenLimit - user.tokensUsed,
    });
  } catch (error) {
    console.error('AI Generation Error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate AI content', error: error.message });
  }
};

// @desc    Get user's generation history
// @route   GET /api/ai/history
// @access  Private
export const getGenerationHistory = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const q = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { prompt: { $regex: q, $options: 'i' } },
        { content: { $regex: q, $options: 'i' } },
      ];
    }
    if (typeof req.query.category === 'string' && req.query.category !== 'all') {
      filter.category = req.query.category;
    }

    const total = await Generation.countDocuments(filter);
    const history = await Generation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);

    res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      count: history.length,
      data: history,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Export generation history as CSV
// @route   GET /api/ai/export
// @access  Private
export const exportHistory = async (req, res) => {
  try {
    const history = await Generation.find({ userId: req.user._id }).sort({ createdAt: -1 });

    const header = ['_id', 'prompt', 'category', 'tokensUsed', 'createdAt', 'updatedAt'];
    const rows = history.map((h) => [h._id, `"${(h.prompt || '').replace(/"/g, '""')}"`, h.category, h.tokensUsed, h.createdAt.toISOString(), h.updatedAt.toISOString()]);

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="generation_history_${Date.now()}.csv"`);
    res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Export failed', error: error.message });
  }
};

export const exportGeneration = async (req, res) => {
  try {
    const generation = await Generation.findOne({ _id: req.params.generationId, userId: req.user._id });
    if (!generation) return res.status(404).json({ success: false, message: 'Generation not found' });

    const file = await buildGenerationExport(generation, req.params.format);
    if (!file) return res.status(400).json({ success: false, message: 'Export format must be pdf, docx, or md' });

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="synthoai-${generation._id}.${file.extension}"`);
    return res.status(200).send(file.buffer);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to export generation' });
  }
};

export const getGenerationVersions = async (req, res) => {
  try {
    const generation = await Generation.findOne({ _id: req.params.generationId, userId: req.user._id }).select('_id');
    if (!generation) return res.status(404).json({ success: false, message: 'Generation not found' });

    const versions = await GenerationVersion.find({ generationId: generation._id, userId: req.user._id })
      .sort({ version: -1 });
    return res.status(200).json({ success: true, data: versions });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load generation versions' });
  }
};

export const saveGenerationVersion = async (req, res) => {
  try {
    const generation = await Generation.findOne({ _id: req.params.generationId, userId: req.user._id });
    if (!generation) return res.status(404).json({ success: false, message: 'Generation not found' });

    const label = typeof req.body.label === 'string' ? req.body.label.trim() : '';
    if (label.length > 80) return res.status(400).json({ success: false, message: 'Version label must be 80 characters or fewer' });

    const versionNumber = (await GenerationVersion.countDocuments({ generationId: generation._id })) + 1;
    const version = await GenerationVersion.create({
      generationId: generation._id,
      userId: req.user._id,
      version: versionNumber,
      content: generation.content,
      label,
    });
    generation.versions = versionNumber;
    await generation.save();
    return res.status(201).json({ success: true, data: version });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to save generation version' });
  }
};

export const restoreGenerationVersion = async (req, res) => {
  try {
    const [generation, version] = await Promise.all([
      Generation.findOne({ _id: req.params.generationId, userId: req.user._id }),
      GenerationVersion.findOne({
        _id: req.params.versionId,
        generationId: req.params.generationId,
        userId: req.user._id,
      }),
    ]);
    if (!generation || !version) return res.status(404).json({ success: false, message: 'Generation version not found' });

    const nextVersion = (await GenerationVersion.countDocuments({ generationId: generation._id })) + 1;
    await GenerationVersion.create({
      generationId: generation._id,
      userId: req.user._id,
      version: nextVersion,
      content: generation.content,
      label: 'Before restore',
    });
    generation.content = version.content;
    generation.versions = nextVersion;
    await generation.save();
    return res.status(200).json({ success: true, data: { content: generation.content } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to restore generation version' });
  }
};

// @desc    Toggle favorite for a generation
// @route   POST /api/ai/favorite
// @access  Private
export const favoriteGeneration = async (req, res) => {
  try {
    const { generationId, favorite } = req.body;
    if (!generationId) return res.status(400).json({ success: false, message: 'generationId required' });

    const generation = await Generation.findOne({ _id: generationId, userId: req.user._id });
    if (!generation) return res.status(404).json({ success: false, message: 'Generation not found' });

    generation.favorite = !!favorite;
    await generation.save();

    res.status(200).json({ success: true, data: generation });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Create a public share link for a generation
// @route   POST /api/ai/share
// @access  Private
export const shareGeneration = async (req, res) => {
  try {
    const { generationId } = req.body;
    if (!generationId) return res.status(400).json({ success: false, message: 'generationId required' });

    const generation = await Generation.findOne({ _id: generationId, userId: req.user._id });
    if (!generation) return res.status(404).json({ success: false, message: 'Generation not found' });

    // generate a short share id if not present
    if (!generation.shareId) {
      generation.shareId = `s_${Math.random().toString(36).slice(2, 9)}`;
      await generation.save();
    }

    const url = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/shared/${generation.shareId}`;
    res.status(200).json({ success: true, shareId: generation.shareId, url });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Publicly fetch shared generation by shareId
// @route   GET /api/ai/shared/:shareId
// @access  Public
export const getSharedGeneration = async (req, res) => {
  try {
    const { shareId } = req.params;
    const generation = await Generation.findOne({ shareId });
    if (!generation) return res.status(404).json({ success: false, message: 'Shared generation not found' });

    res.status(200).json({ success: true, data: generation });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Stream generated content as chunks (basic fallback streaming)
// @route   POST /api/ai/generate/stream
// @access  Private
export const generateContentStream = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ success: false, message: 'Prompt is required' });

    const user = await User.findById(req.user._id);
    if (!user) return res.status(401).json({ success: false, message: 'User not found' });

    if (user.tokensUsed >= user.tokenLimit) {
      return res.status(403).json({ success: false, message: 'Token limit reached' });
    }

    // Generate full text first (SDK may support streaming; using fallback)
    const generatedText = await generateGeminiContent(prompt);
    const estimatedTokens = Math.ceil((prompt.length + generatedText.length) / 4);

    // Save the generation record
    const generation = await Generation.create({ userId: user._id, prompt, content: generatedText, tokensUsed: estimatedTokens });
    user.tokensUsed += estimatedTokens;
    await user.save();

    // stream chunks to client
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.flushHeaders && res.flushHeaders();

    const chunkSize = 60;
    for (let i = 0; i < generatedText.length; i += chunkSize) {
      const chunk = generatedText.slice(i, i + chunkSize);
      res.write(`${chunk}\n`);
      // small pause to simulate streaming
      await new Promise((r) => setTimeout(r, 40));
    }

    res.end();
  } catch (error) {
    console.error('Stream Error:', error);
    // If headers not sent, send JSON error
    if (!res.headersSent) return res.status(500).json({ success: false, message: 'Stream failed', error: error.message });
    try { res.end(); } catch (e) {}
  }
};