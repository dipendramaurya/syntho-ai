import express from 'express';
import { getUsageStats } from '../controllers/analytics.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get('/usage', protect, getUsageStats);

export default router;
