import express from 'express';
import { getGenerationFeedback, saveGenerationFeedback } from '../controllers/feedback.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);
router.get('/', getGenerationFeedback);
router.put('/:generationId', saveGenerationFeedback);

export default router;
