import api from './api';

export const getUsageAnalytics = async () => {
  const response = await api.get('/api/analytics/usage');
  return response.data;
};
