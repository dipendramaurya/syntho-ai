import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ai from '../config/gemini.js';

const storageDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../storage/generated-media');
const MAX_MEDIA_SIZE_BYTES = 100 * 1024 * 1024;
const mediaFormats = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
};

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const pollVideoOperation = async (operation) => {
  const timeoutAt = Date.now() + 10 * 60 * 1000;
  let current = operation;

  while (!current.done) {
    if (Date.now() >= timeoutAt) {
      throw new Error('Video generation timed out. Please try again with a shorter prompt.');
    }
    await sleep(5000);
    current = await ai.operations.getVideosOperation({ operation: current });
  }

  if (current.error) {
    throw new Error(current.error.message || 'Google rejected the video generation request.');
  }

  return current;
};

const getImageBuffer = async (response) => {
  const parts = response.candidates?.[0]?.content?.parts || [];

  for (const part of parts) {
    const inlineData = part.inlineData || part.inline_data;
    if (inlineData?.data) {
      return {
        buffer: Buffer.from(inlineData.data, 'base64'),
        mimeType: inlineData.mimeType || inlineData.mime_type || 'image/png',
      };
    }
  }

  throw new Error('The image model did not return an image.');
};

const getVideoBuffer = async (operation) => {
  const generatedVideo = operation.response?.generatedVideos?.[0];
  const uri = generatedVideo?.video?.uri;

  if (!uri) {
    throw new Error('The video model did not return a downloadable video.');
  }

  const bytes = await ai.downloadMedia(uri);
  return Buffer.from(bytes);
};

export const generateAndStoreMedia = async ({ type, prompt, aspectRatio }) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the backend.');
  }

  if (!['image', 'video'].includes(type)) {
    throw new Error('Unsupported media type.');
  }

  let mimeType;
  let buffer;
  let model;

  if (type === 'image') {
    model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: {
          aspectRatio: aspectRatio || '1:1',
          imageSize: '1K',
        },
      },
    });
    const image = await getImageBuffer(response);
    buffer = image.buffer;
    mimeType = image.mimeType;
  } else {
    model = process.env.GEMINI_VIDEO_MODEL || 'veo-2.0-generate-001';
    let operation = await ai.models.generateVideos({
      model,
      source: { prompt },
      config: {
        numberOfVideos: 1,
        aspectRatio: aspectRatio || '16:9',
        durationSeconds: 8,
      },
    });
    operation = await pollVideoOperation(operation);
    buffer = await getVideoBuffer(operation);
    mimeType = 'video/mp4';
  }

  const extension = mediaFormats[mimeType];
  if (!extension) {
    throw new Error(`The model did not return a supported ${type} file.`);
  }

  if (buffer.length === 0 || buffer.length > MAX_MEDIA_SIZE_BYTES) {
    throw new Error('Generated media file is empty or exceeds the 100 MB storage limit.');
  }

  const fileName = `${randomUUID()}.${extension}`;
  await mkdir(storageDirectory, { recursive: true });
  await writeFile(path.join(storageDirectory, fileName), buffer, { flag: 'wx' });

  return { fileName, mimeType, sizeBytes: buffer.length, model };
};

export const getGeneratedMediaPath = (fileName) => {
  if (!/^[a-f0-9-]+\.(png|jpg|webp|mp4)$/.test(fileName)) {
    throw new Error('Invalid generated media filename.');
  }
  return path.join(storageDirectory, fileName);
};

export const deleteGeneratedMediaFile = async (fileName) => {
  try {
    await unlink(getGeneratedMediaPath(fileName));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
};
