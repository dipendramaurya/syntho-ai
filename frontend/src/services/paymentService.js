import api from './api';

export const getPaymentMethods = async () => {
  const response = await api.get('/api/payments/methods');
  if (!response.data?.success || !Array.isArray(response.data.data)) {
    throw new Error(response.data?.message || 'Payment methods response is invalid.');
  }
  return response.data.data;
};

export const createRazorpayOrder = async (payload) => {
  const response = await api.post('/api/payments/razorpay/create-order', payload);
  if (!response.data?.success || !response.data.data) {
    throw new Error(response.data?.message || 'Failed to create a payment order.');
  }
  return response.data.data;
};

export const verifyRazorpayPayment = async (payload) => {
  const response = await api.post('/api/payments/razorpay/verify', payload);
  if (!response.data?.success) {
    throw new Error(response.data?.message || 'Payment verification failed.');
  }
  return response.data;
};

export const reportPaymentFailure = async (transactionId, orderId) => {
  const response = await api.post(`/api/payments/razorpay/${transactionId}/failure`, { orderId });
  return response.data;
};

export const getTransactionHistory = async () => {
  const response = await api.get('/api/payments/transactions');
  return response.data.data;
};

export const downloadTransactionReceipt = async (transactionId) => {
  const response = await api.get(`/api/payments/transactions/${transactionId}/receipt`, {
    responseType: 'blob',
  });
  return response.data;
};
