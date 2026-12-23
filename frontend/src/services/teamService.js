import api from './api';

export const listTeams = async () => (await api.get('/api/teams')).data.data;
export const createTeam = async (name) => (await api.post('/api/teams', { name })).data.data;
export const inviteTeamMember = async (teamId, email) => (
  (await api.post(`/api/teams/${teamId}/members`, { email })).data
);
export const acceptTeamInvitation = async (token) => (
  (await api.post('/api/teams/invitations/accept', { token })).data
);
export const getTeamGenerations = async (teamId) => (
  (await api.get(`/api/teams/${teamId}/generations`)).data.data
);
export const shareGenerationWithTeam = async (teamId, generationId) => (
  (await api.post(`/api/teams/${teamId}/generations/${generationId}/share`)).data
);
