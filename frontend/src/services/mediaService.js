import api from './api';

export const getMediaAvailability = async () => {
  const response = await api.get('/api/media/availability');
  return response.data;
};

export const generateMedia = async (payload) => {
  const response = await api.post('/api/media/generate', payload);
  return response.data;
};

export const getMediaLibrary = async () => {
  const response = await api.get('/api/media');
  return response.data;
};

export const getMediaFile = async (id, download = false) => {
  const action = download ? 'download' : 'file';
  const response = await api.get(`/api/media/${id}/${action}`, { responseType: 'blob' });
  return response.data;
};

export const deleteMedia = async (id) => {
  const response = await api.delete(`/api/media/${id}`);
  return response.data;
};
