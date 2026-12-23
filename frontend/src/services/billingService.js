import api from './api';

export const getBillingHistory = async () => (
  (await api.get('/api/payments/transactions')).data.data
);

export const downloadReceipt = async (transactionId) => (
  (await api.get(`/api/payments/transactions/${transactionId}/receipt`, { responseType: 'blob' })).data
);
