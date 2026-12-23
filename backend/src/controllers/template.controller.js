import Template from '../models/Template.js';

export const createTemplate = async (req, res) => {
  try {
    const { name, prompt, category = 'general', folder = 'My prompts', tags = [] } = req.body;
    if (!name || !prompt) return res.status(400).json({ success: false, message: 'Name and prompt are required' });
    if (typeof folder !== 'string' || folder.trim().length > 60 || !Array.isArray(tags) || tags.length > 10
      || tags.some((tag) => typeof tag !== 'string' || tag.trim().length > 30)) {
      return res.status(400).json({ success: false, message: 'Folder must be 60 characters or fewer and tags must be up to 10 labels of 30 characters each' });
    }

    const tpl = await Template.create({
      userId: req.user._id,
      name: name.trim(),
      prompt,
      category,
      folder: folder.trim() || 'My prompts',
      tags: [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))],
    });
    res.status(201).json({ success: true, data: tpl });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getTemplates = async (req, res) => {
  try {
    const filter = { userId: req.user._id };
    if (typeof req.query.folder === 'string' && req.query.folder.trim()) filter.folder = req.query.folder.trim();
    if (typeof req.query.tag === 'string' && req.query.tag.trim()) filter.tags = req.query.tag.trim();
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const q = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ name: { $regex: q, $options: 'i' } }, { prompt: { $regex: q, $options: 'i' } }];
    }
    const templates = await Template.find(filter).sort({ folder: 1, createdAt: -1 });
    res.status(200).json({ success: true, count: templates.length, data: templates });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const deleteTemplate = async (req, res) => {
  try {
    const tpl = await Template.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!tpl) return res.status(404).json({ success: false, message: 'Template not found' });
    res.status(200).json({ success: true, message: 'Template deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateTemplate = async (req, res) => {
  try {
    const { name, prompt, category, folder, tags } = req.body;
    if (folder !== undefined && (typeof folder !== 'string' || folder.trim().length > 60)) {
      return res.status(400).json({ success: false, message: 'Folder must be 60 characters or fewer' });
    }
    if (tags !== undefined && (!Array.isArray(tags) || tags.length > 10 || tags.some((tag) => typeof tag !== 'string' || tag.trim().length > 30))) {
      return res.status(400).json({ success: false, message: 'Tags must be up to 10 labels of 30 characters each' });
    }
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (prompt !== undefined) updates.prompt = prompt;
    if (category !== undefined) updates.category = category;
    if (folder !== undefined) updates.folder = folder.trim() || 'My prompts';
    if (tags !== undefined) updates.tags = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
    const tpl = await Template.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true }
    );
    if (!tpl) return res.status(404).json({ success: false, message: 'Template not found' });
    res.status(200).json({ success: true, data: tpl });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
