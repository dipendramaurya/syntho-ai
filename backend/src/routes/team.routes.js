import express from 'express';
import {
  createTeam,
  addMember,
  listTeams,
  acceptInvitation,
  shareGenerationWithTeam,
  getTeamGenerations,
} from '../controllers/team.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/', protect, createTeam);
router.post('/:id/members', protect, addMember);
router.get('/', protect, listTeams);
router.post('/invitations/accept', protect, acceptInvitation);
router.get('/:id/generations', protect, getTeamGenerations);
router.post('/:id/generations/:generationId/share', protect, shareGenerationWithTeam);

export default router;
