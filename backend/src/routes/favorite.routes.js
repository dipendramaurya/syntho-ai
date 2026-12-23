import express from 'express';
import { getFavorites } from '../controllers/favorite.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get('/', protect, getFavorites);

export default router;
