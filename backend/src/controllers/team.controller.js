import Team from '../models/Team.js';
import User from '../models/User.js';
import crypto from 'crypto';
import { sendTeamInvitationEmail } from '../services/email.service.js';
import Generation from '../models/Generation.js';

// @desc Create a team
// @route POST /api/teams
// @access Private
export const createTeam = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Team name required' });

    const team = await Team.create({ name, owner: req.user._id, members: [req.user._id] });
    res.status(201).json({ success: true, data: team });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc Add member to team
// @route POST /api/teams/:id/members
// @access Private
export const addMember = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (team.owner.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Only owner can add members' });

    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'A valid email address is required' });
    }

    const owner = await User.findById(team.owner);
    if (owner?.email === email) {
      return res.status(400).json({ success: false, message: 'The team owner is already a member' });
    }
    const user = await User.findOne({ email });
    if (user && team.members.some((memberId) => memberId.toString() === user._id.toString())) {
      return res.status(409).json({ success: false, message: 'This user is already a team member' });
    }

    const existingInvite = team.invitations.find(
      (invite) => invite.email === email && !invite.acceptedAt && invite.expiresAt > new Date()
    );
    if (existingInvite) {
      return res.status(409).json({ success: false, message: 'A valid invitation has already been sent to this email' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const invitation = {
      email,
      tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };
    team.invitations.push(invitation);
    await team.save();

    const frontendBase = process.env.PUBLIC_FRONTEND_URL
      || (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim();
    const inviteUrl = `${frontendBase}/team-invite?token=${encodeURIComponent(token)}`;
    try {
      await sendTeamInvitationEmail(email, team.name, inviteUrl);
    } catch (error) {
      team.invitations.pull({ tokenHash: invitation.tokenHash });
      await team.save();
      console.error('Team invitation email delivery failed:', error.message);
      return res.status(503).json({ success: false, message: 'Invitation email could not be sent. Check SMTP configuration and try again.' });
    }

    return res.status(201).json({
      success: true,
      message: `Invitation sent to ${email}`,
      data: { email, expiresAt: invitation.expiresAt },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc List teams for user
// @route GET /api/teams
// @access Private
export const listTeams = async (req, res) => {
  try {
    const teams = await Team.find({ members: req.user._id })
      .populate('owner', 'username email')
      .populate('members', 'username email')
      .select('-invitations.tokenHash');
    res.status(200).json({ success: true, data: teams });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const acceptInvitation = async (req, res) => {
  try {
    const { token } = req.body;
    if (typeof token !== 'string' || token.length !== 64) {
      return res.status(400).json({ success: false, message: 'A valid invitation token is required' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const team = await Team.findOne({
      invitations: {
        $elemMatch: {
          tokenHash,
          email: req.user.email,
          acceptedAt: null,
          expiresAt: { $gt: new Date() },
        },
      },
    });
    if (!team) {
      return res.status(400).json({ success: false, message: 'Invitation is invalid, expired, or for another email address' });
    }

    const invitation = team.invitations.find((entry) => entry.tokenHash === tokenHash);
    invitation.acceptedAt = new Date();
    if (!team.members.some((memberId) => memberId.toString() === req.user._id.toString())) {
      team.members.push(req.user._id);
    }
    await team.save();
    return res.status(200).json({ success: true, message: `You joined ${team.name}`, data: { teamId: team._id, name: team.name } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to accept invitation' });
  }
};

export const shareGenerationWithTeam = async (req, res) => {
  try {
    const team = await Team.findOne({ _id: req.params.id, members: req.user._id }).select('_id');
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    const generation = await Generation.findOne({ _id: req.params.generationId, userId: req.user._id });
    if (!generation) return res.status(404).json({ success: false, message: 'Your generation was not found' });

    if (!generation.sharedWithTeams.some((teamId) => teamId.toString() === team._id.toString())) {
      generation.sharedWithTeams.push(team._id);
      await generation.save();
    }

    return res.status(200).json({ success: true, message: 'Generation shared with your team' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to share generation with team' });
  }
};

export const getTeamGenerations = async (req, res) => {
  try {
    const team = await Team.findOne({ _id: req.params.id, members: req.user._id }).select('_id');
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    const generations = await Generation.find({ sharedWithTeams: team._id })
      .sort({ updatedAt: -1 })
      .limit(50)
      .populate('userId', 'username email');
    return res.status(200).json({ success: true, data: generations });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load shared generations' });
  }
};
