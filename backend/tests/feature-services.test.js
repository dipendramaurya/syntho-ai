import crypto from 'crypto';
import { buildGenerationExport } from '../src/services/generationExport.service.js';
import { verifyPaymentSignature } from '../src/services/razorpay.service.js';

const sampleGeneration = {
  _id: 'generation-test',
  category: 'marketing',
  prompt: 'Write a product announcement',
  content: 'Meet our new product.',
  createdAt: new Date('2026-10-15T12:00:00.000Z'),
};

describe('Generation exports', () => {
  it('exports Markdown with prompt and generated output', async () => {
    const result = await buildGenerationExport(sampleGeneration, 'md');
    expect(result.contentType).toContain('text/markdown');
    expect(result.buffer.toString()).toContain('Write a product announcement');
    expect(result.buffer.toString()).toContain('Meet our new product.');
  });

  it.each([
    ['pdf', 'application/pdf', '%PDF'],
    ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'PK'],
  ])('exports a valid %s document', async (format, contentType, signature) => {
    const result = await buildGenerationExport(sampleGeneration, format);
    expect(result.contentType).toBe(contentType);
    expect(result.buffer.subarray(0, signature.length).toString()).toBe(signature);
  });
});

describe('Razorpay signature verification', () => {
  it('accepts a matching HMAC and rejects a different signature', () => {
    process.env.RAZORPAY_KEY_SECRET = 'test-secret';
    const orderId = 'order_test';
    const paymentId = 'payment_test';
    const signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(verifyPaymentSignature({ orderId, paymentId, signature })).toBe(true);
    expect(verifyPaymentSignature({ orderId, paymentId, signature: 'invalid' })).toBe(false);
  });
});
