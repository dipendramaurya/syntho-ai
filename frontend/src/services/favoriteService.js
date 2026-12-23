import api from './api';

export const getFavorites = async ({ page = 1, limit = 12, q = '', category = 'all' } = {}) => {
  const response = await api.get('/api/favorites', {
    params: { page, limit, q, category },
  });
  return response.data;
};
