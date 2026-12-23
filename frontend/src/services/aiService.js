import api from './api';

export const generateContent = async (payload) => {
  const response = await api.post('/api/ai/generate', payload);
  return response.data;
};

export const getGenerationHistory = async (options = {}) => {
  // options: { page, limit, q, category }
  const params = {};
  if (options.page) params.page = options.page;
  if (options.limit) params.limit = options.limit;
  if (options.q) params.q = options.q;
  if (options.category) params.category = options.category;

  const response = await api.get('/api/ai/history', { params });
  return response.data;
};

export const exportGenerationHistory = async () => {
  const response = await api.get('/api/ai/export', { responseType: 'blob' });
  return response.data;
};

export const favoriteGeneration = async (generationId, favorite = true) => {
  const response = await api.post('/api/ai/favorite', { generationId, favorite });
  return response.data;
};

export const shareGeneration = async (generationId) => {
  const response = await api.post('/api/ai/share', { generationId });
  return response.data;
};

// Stream helper: returns an async iterator for chunks
export const generateContentStream = async (payload, onChunk) => {
  const apiBase = api.defaults.baseURL || '';
  const token = localStorage.getItem('synthoai_token');

  const res = await fetch(`${apiBase}/api/ai/generate/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorResponse = await res.json().catch(() => null);
    const error = new Error(
      errorResponse?.error || errorResponse?.message || `Generation failed (HTTP ${res.status})`
    );
    error.status = res.status;
    throw error;
  }

  if (!res.body) throw new Error('Stream not available');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();

  let done = false;
  while (!done) {
    const { value, done: d } = await reader.read();
    done = d;
    if (value) {
      const text = decoder.decode(value);
      onChunk(text);
    }
  }
};

export const saveTemplate = async ({ name, prompt, category = 'general' }) => {
  const response = await api.post('/api/templates', { name, prompt, category });
  return response.data;
};

export const getTemplates = async (params = {}) => {
  const response = await api.get('/api/templates', { params });
  return response.data;
};

export const deleteTemplate = async (id) => {
  const response = await api.delete(`/api/templates/${id}`);
  return response.data;
};

export const updateTemplate = async (id, payload) => {
  const response = await api.patch(`/api/templates/${id}`, payload);
  return response.data;
};

export const getSharedGeneration = async (shareId) => {
  const response = await api.get(`/api/ai/shared/${shareId}`);
  return response.data;
};

export const upgradePlan = async (plan) => {
  if (plan === 'free') {
    const response = await api.post('/api/payments/downgrade');
    return response.data;
  }

  const orderResponse = await api.post('/api/payments/create-order', {
    plan,
    amount: plan === 'enterprise' ? 799 : 299,
  });

  const verifyResponse = await api.post('/api/payments/verify', {
    transactionId: orderResponse.data.transactionId,
    paymentId: `mock_${plan}`,
    status: 'success',
  });

  return verifyResponse.data;
};
