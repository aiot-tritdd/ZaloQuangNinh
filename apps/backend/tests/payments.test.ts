import crypto from 'node:crypto';
import request from 'supertest';
import app from '../src/app';
import { __paymentsTestUtils } from '../src/routes/v1/payments';

const originalZaloSecret = process.env.ZALOPAY_WEBHOOK_SECRET;
const originalVnpaySecret = process.env.VNPAY_WEBHOOK_SECRET;

describe('Payment router', () => {
  beforeEach(() => {
    __paymentsTestUtils.resetIdempotencyStore();
    process.env.ZALOPAY_WEBHOOK_SECRET = 'test-zalopay-secret';
    process.env.VNPAY_WEBHOOK_SECRET = 'test-vnpay-secret';
  });

  afterAll(() => {
    if (originalZaloSecret === undefined) {
      delete process.env.ZALOPAY_WEBHOOK_SECRET;
    } else {
      process.env.ZALOPAY_WEBHOOK_SECRET = originalZaloSecret;
    }

    if (originalVnpaySecret === undefined) {
      delete process.env.VNPAY_WEBHOOK_SECRET;
    } else {
      process.env.VNPAY_WEBHOOK_SECRET = originalVnpaySecret;
    }
  });

  it('deduplicates purchase requests by Idempotency-Key', async () => {
    const payload = { amount: 120000, currency: 'VND', artifactId: 'artifact-01' };

    const first = await request(app)
      .post('/api/v1/payments/purchase')
      .set('Idempotency-Key', 'idem-001')
      .set('X-Client-Context', 'zalo-mini-app')
      .set('content-type', 'application/json')
      .send(JSON.stringify(payload));

    expect(first.status).toBe(201);
    expect(first.body.status).toBe('accepted');
    expect(first.body.provider).toBe('zalopay');

    const second = await request(app)
      .post('/api/v1/payments/purchase')
      .set('Idempotency-Key', 'idem-001')
      .set('X-Client-Context', 'web-client')
      .set('content-type', 'application/json')
      .send(JSON.stringify(payload));

    expect(second.status).toBe(200);
    expect(second.body.status).toBe('deduplicated');
    expect(second.body.provider).toBe('zalopay');
    expect(second.body.transactionId).toBe(first.body.transactionId);
  });

  it('validates ZaloPay webhook signatures using HMAC-SHA256', async () => {
    const payload = JSON.stringify({ event: 'payment.success', orderId: 'zalo-123' });
    const signature = crypto
      .createHmac('sha256', process.env.ZALOPAY_WEBHOOK_SECRET as string)
      .update(payload)
      .digest('hex');

    const res = await request(app)
      .post('/api/v1/payments/webhooks/zalopay')
      .set('content-type', 'application/json')
      .set('x-zalopay-signature', signature)
      .send(payload);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects invalid VNPay webhook signatures for HMAC-SHA512', async () => {
    const payload = JSON.stringify({ event: 'payment.success', orderId: 'vnpay-456' });

    const res = await request(app)
      .post('/api/v1/payments/webhooks/vnpay')
      .set('content-type', 'application/json')
      .set('x-vnpay-signature', 'deadbeef')
      .send(payload);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid signature');
  });

  it('accepts valid VNPay webhook signatures for HMAC-SHA512', async () => {
    const payload = JSON.stringify({ event: 'payment.success', orderId: 'vnpay-789' });
    const signature = crypto
      .createHmac('sha512', process.env.VNPAY_WEBHOOK_SECRET as string)
      .update(payload)
      .digest('hex');

    const res = await request(app)
      .post('/api/v1/payments/webhooks/vnpay')
      .set('content-type', 'application/json')
      .set('x-vnpay-signature', signature)
      .send(payload);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
