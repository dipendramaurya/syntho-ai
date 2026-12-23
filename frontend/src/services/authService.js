import api from './api';

export const registerUser = async (userData) => {
  const response = await api.post('/api/auth/register', userData);
  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post('/api/auth/login', credentials);
  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post('/api/auth/logout');
  return response.data;
};

export const getProfile = async () => {
  const response = await api.get('/api/users/profile');
  return response.data;
};

export const updateProfile = async (profileData) => {
  const response = await api.put('/api/users/profile', profileData);
  return response.data;
};

export const requestPasswordReset = async (email) => {
  const response = await api.post('/api/auth/password/request', { email });
  return response.data;
};

export const resetPassword = async (payload) => {
  const response = await api.post('/api/auth/password/reset', payload);
  return response.data;
};
