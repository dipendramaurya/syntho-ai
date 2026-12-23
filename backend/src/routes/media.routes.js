import express from 'express';
import {
  deleteMedia,
  downloadMedia,
  generateMedia,
  getMediaAvailability,
  listMedia,
  previewMedia,
} from '../controllers/media.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(protect);
router.get('/availability', getMediaAvailability);
router.get('/', listMedia);
router.post('/generate', aiLimiter, generateMedia);
router.get('/:id/file', previewMedia);
router.get('/:id/download', downloadMedia);
router.delete('/:id', deleteMedia);

export default router;
