import express from 'express';
import {
  generateContent,
  getGenerationHistory,
  exportHistory,
  exportGeneration,
  getGenerationVersions,
  saveGenerationVersion,
  restoreGenerationVersion,
} from '../controllers/ai.controller.js';
import { favoriteGeneration, shareGeneration, getSharedGeneration, generateContentStream } from '../controllers/ai.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Protected AI routes with stricter limiter for generation endpoint
router.post('/generate', protect, aiLimiter, generateContent);
router.post('/generate/stream', protect, aiLimiter, generateContentStream);
router.get('/history', protect, getGenerationHistory);
router.get('/export', protect, exportHistory);
router.get('/:generationId/export/:format', protect, exportGeneration);
router.get('/:generationId/versions', protect, getGenerationVersions);
router.post('/:generationId/versions', protect, saveGenerationVersion);
router.post('/:generationId/versions/:versionId/restore', protect, restoreGenerationVersion);
router.post('/favorite', protect, favoriteGeneration);
router.post('/share', protect, shareGeneration);
// Public shared access
router.get('/shared/:shareId', getSharedGeneration);

export default router;