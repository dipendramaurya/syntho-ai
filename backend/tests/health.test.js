import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';

describe('Health route', () => {
  it('should return 200 and success true', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('success', true);
  });

  it('should log rejected CORS requests without logging request data', async () => {
    const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const res = await request(app)
        .get('/health')
        .set('Origin', 'https://blocked-origin.example');

      expect(res.statusCode).toBe(500);
      expect(errorLog).toHaveBeenCalledWith('Request failed:', expect.objectContaining({
        method: 'GET',
        path: '/health',
        origin: 'https://blocked-origin.example',
        statusCode: 500,
        errorMessage: 'CORS policy: Origin not allowed',
      }));
    } finally {
      errorLog.mockRestore();
    }
  });
});

describe('Payment routes', () => {
  it('should list the payment methods available to the checkout', async () => {
    const res = await request(app).get('/api/payments/methods');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.map((method) => method.id)).toEqual([
      'googlepay',
      'phonepe',
      'upi',
      'netbanking',
      'card',
    ]);
  });

  it('should require authentication to create a Razorpay order', async () => {
    const res = await request(app)
      .post('/api/payments/razorpay/create-order')
      .send({ plan: 'pro', amount: 999, paymentMethod: 'upi' });
    expect(res.statusCode).toBe(401);
  });
});
