import api from './api';

export const listGenerationVersions = async (generationId) => (
  (await api.get(`/api/ai/${generationId}/versions`)).data.data
);

export const saveGenerationVersion = async (generationId, label) => (
  (await api.post(`/api/ai/${generationId}/versions`, { label })).data.data
);

export const restoreGenerationVersion = async (generationId, versionId) => (
  (await api.post(`/api/ai/${generationId}/versions/${versionId}/restore`)).data.data
);

export const exportGeneration = async (generationId, format) => {
  const response = await api.get(`/api/ai/${generationId}/export/${format}`, { responseType: 'blob' });
  return response.data;
};
