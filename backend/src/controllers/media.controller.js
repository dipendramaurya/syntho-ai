import mongoose from 'mongoose';
import MediaAsset from '../models/MediaAsset.js';
import {
  deleteGeneratedMediaFile,
  generateAndStoreMedia,
  getGeneratedMediaPath,
} from '../services/mediaGeneration.service.js';

const mediaGenerationEnabled = () => process.env.ENABLE_BILLABLE_MEDIA_GENERATION === 'true';
const publicMediaFields = 'type prompt model mimeType sizeBytes createdAt';

export const getMediaAvailability = (req, res) => {
  res.status(200).json({ success: true, enabled: mediaGenerationEnabled() });
};

export const generateMedia = async (req, res) => {
  if (!mediaGenerationEnabled()) {
    return res.status(503).json({
      success: false,
      message: 'Media generation is disabled. Enable it only after confirming your Google API billing and access.',
    });
  }

  const type = req.body.type;
  const prompt = typeof req.body.prompt === 'string' ? req.body.prompt.trim() : '';
  const aspectRatio = req.body.aspectRatio || '16:9';

  if (req.body.confirmBilling !== true) {
    return res.status(400).json({ success: false, message: 'Confirm the possible API charges before generating media.' });
  }
  if (!['image', 'video'].includes(type)) {
    return res.status(400).json({ success: false, message: 'Media type must be image or video.' });
  }
  if (!prompt || prompt.length > 2000) {
    return res.status(400).json({ success: false, message: 'Prompt must be between 1 and 2000 characters.' });
  }
  if (type === 'video' && !['16:9', '9:16'].includes(aspectRatio)) {
    return res.status(400).json({ success: false, message: 'Video aspect ratio must be 16:9 or 9:16.' });
  }
  if (type === 'image' && !['1:1', '3:4', '4:3', '9:16', '16:9'].includes(aspectRatio)) {
    return res.status(400).json({ success: false, message: 'Image aspect ratio is not supported.' });
  }

  let generatedFile;
  try {
    generatedFile = await generateAndStoreMedia({ type, prompt, aspectRatio });
    const asset = await MediaAsset.create({
      userId: req.user._id,
      type,
      prompt,
      ...generatedFile,
    });

    return res.status(201).json({
      success: true,
      data: {
        _id: asset._id,
        type: asset.type,
        prompt: asset.prompt,
        model: asset.model,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        createdAt: asset.createdAt,
      },
    });
  } catch (error) {
    if (generatedFile?.fileName) {
      try {
        await deleteGeneratedMediaFile(generatedFile.fileName);
      } catch (cleanupError) {
        console.error('Generated media cleanup failed:', cleanupError);
      }
    }

    console.error('Media generation failed:', {
      type,
      userId: String(req.user._id),
      errorName: error.name,
      errorMessage: error.message,
    });
    const providerStatus = Number(error.status ?? error.error?.code);
    const statusCode = providerStatus === 503 ? 503 : 502;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Media generation failed. Check the backend logs.',
    });
  }
};

export const listMedia = async (req, res) => {
  try {
    const items = await MediaAsset.find({ userId: req.user._id })
      .select(publicMediaFields)
      .sort({ createdAt: -1 })
      .limit(50);
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error('Media library retrieval failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your media library.' });
  }
};

const findOwnedMedia = async (id, userId) => {
  if (!mongoose.isValidObjectId(id)) return null;
  return MediaAsset.findOne({ _id: id, userId });
};

const serveMediaFile = async (req, res, download) => {
  try {
    const asset = await findOwnedMedia(req.params.id, req.user._id);
    if (!asset) return res.status(404).json({ success: false, message: 'Media not found.' });

    const extension = pathExtension(asset.fileName);
    const fileName = `synthoai-${asset.type}-${asset._id}.${extension}`;
    return res.sendFile(getGeneratedMediaPath(asset.fileName), {
      headers: {
        'Content-Type': asset.mimeType,
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${fileName}"`,
      },
    }, (error) => {
      if (error && !res.headersSent) {
        console.error('Generated media file could not be served:', error);
        res.status(error.statusCode || 500).json({ success: false, message: 'Unable to serve this media file.' });
      }
    });
  } catch (error) {
    console.error('Generated media retrieval failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to retrieve this media file.' });
  }
};

const pathExtension = (fileName) => fileName.split('.').pop();

export const previewMedia = (req, res) => serveMediaFile(req, res, false);
export const downloadMedia = (req, res) => serveMediaFile(req, res, true);

export const deleteMedia = async (req, res) => {
  try {
    const asset = await findOwnedMedia(req.params.id, req.user._id);
    if (!asset) return res.status(404).json({ success: false, message: 'Media not found.' });

    await deleteGeneratedMediaFile(asset.fileName);
    await asset.deleteOne();
    return res.status(200).json({ success: true, message: 'Media deleted.' });
  } catch (error) {
    console.error('Generated media deletion failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to delete this media.' });
  }
};
