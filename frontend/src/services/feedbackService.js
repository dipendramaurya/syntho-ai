import api from './api';

export const getGenerationFeedback = async (generationIds) => {
  const response = await api.get('/api/feedback', {
    params: { generationIds: generationIds.join(',') },
  });
  return response.data;
};

export const saveGenerationFeedback = async (generationId, payload) => {
  const response = await api.put(`/api/feedback/${generationId}`, payload);
  return response.data;
};
