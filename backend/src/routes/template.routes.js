import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { createTemplate, getTemplates, deleteTemplate, updateTemplate } from '../controllers/template.controller.js';

const router = express.Router();

router.post('/', protect, createTemplate);
router.get('/', protect, getTemplates);
router.delete('/:id', protect, deleteTemplate);
router.patch('/:id', protect, updateTemplate);

export default router;
