import { useState, useCallback } from 'react';
import axios from 'axios';

export const usePayment = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const initiatePayment = useCallback(async (plan, amount, paymentMethod) => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await axios.post('/api/payments/razorpay/create-order', {
        plan,
        amount,
        paymentMethod,
      });

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      return response.data.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Payment initiation failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyPayment = useCallback(async (transactionId, paymentId, orderId, signature) => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await axios.post('/api/payments/razorpay/verify', {
        transactionId,
        paymentId,
        orderId,
        signature,
      });

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      setSuccess(true);
      return response.data.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Payment verification failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const getTransactionHistory = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await axios.get('/api/payments/transactions');

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      return response.data.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch transactions';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const refundPayment = useCallback(async (transactionId) => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await axios.post('/api/payments/refund', {
        transactionId,
      });

      if (!response.data.success) {
        throw new Error(response.data.message);
      }

      setSuccess(true);
      return response.data.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Refund failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError('');
  }, []);

  const clearSuccess = useCallback(() => {
    setSuccess(false);
  }, []);

  return {
    loading,
    error,
    success,
    initiatePayment,
    verifyPayment,
    getTransactionHistory,
    refundPayment,
    clearError,
    clearSuccess,
  };
};