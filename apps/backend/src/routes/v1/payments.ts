import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';

type Provider = 'zalopay' | 'vnpay';

type PurchaseRecord = {
  provider: Provider;
  transactionId: string;
};

const purchaseSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().min(3).max(3).default('VND'),
  artifactId: z.string().min(1),
});

const idempotencyStore = new Map<string, PurchaseRecord>();

export const paymentsRouter = Router();

export const __paymentsTestUtils = {
  resetIdempotencyStore: () => {
    idempotencyStore.clear();
  },
};

function getRawBody(req: Request): string {
  return (req as Request & { rawBody?: string }).rawBody ?? '';
}

function verifySignature(
  payload: string,
  secret: string,
  receivedSignature: string,
  algorithm: 'sha256' | 'sha512',
): boolean {
  const expected = crypto.createHmac(algorithm, secret).update(payload).digest('hex');
  const expectedBuf = Buffer.from(expected, 'hex');
  const receivedBuf = Buffer.from(receivedSignature, 'hex');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function resolveProvider(clientContextHeader: string | undefined): Provider {
  const ctx = (clientContextHeader ?? '').toLowerCase();
  if (ctx.includes('web') || ctx.includes('native')) {
    return 'vnpay';
  }

  return 'zalopay';
}

paymentsRouter.post('/purchase', (req: Request, res: Response) => {
  const idempotencyKey = req.header('Idempotency-Key');
  if (!idempotencyKey) {
    return res.status(400).json({ error: 'Idempotency-Key header is required' });
  }

  const parsed = purchaseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request body', issues: parsed.error.issues });
  }

  const existing = idempotencyStore.get(idempotencyKey);
  if (existing) {
    return res.status(200).json({
      status: 'deduplicated',
      idempotencyKey,
      provider: existing.provider,
      transactionId: existing.transactionId,
    });
  }

  const provider = resolveProvider(req.header('X-Client-Context'));
  const transactionId = crypto.randomUUID();

  idempotencyStore.set(idempotencyKey, { provider, transactionId });

  return res.status(201).json({
    status: 'accepted',
    idempotencyKey,
    provider,
    transactionId,
  });
});

function requireSecret(envVar: string, devFallback: string): string {
  if (process.env.NODE_ENV === 'production' && !process.env[envVar]) {
    throw new Error(`${envVar} must be set in production`);
  }
  return process.env[envVar] ?? devFallback;
}

paymentsRouter.post('/webhooks/zalopay', (req: Request, res: Response) => {
  const signature = req.header('x-zalopay-signature');
  const secret = requireSecret('ZALOPAY_WEBHOOK_SECRET', 'dev-zalopay-secret');

  if (!signature) {
    return res.status(400).json({ error: 'Missing x-zalopay-signature header' });
  }

  const isValid = verifySignature(getRawBody(req), secret, signature, 'sha256');
  if (!isValid) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  return res.status(200).json({ status: 'ok' });
});

paymentsRouter.post('/webhooks/vnpay', (req: Request, res: Response) => {
  const signature = req.header('x-vnpay-signature');
  const secret = requireSecret('VNPAY_WEBHOOK_SECRET', 'dev-vnpay-secret');

  if (!signature) {
    return res.status(400).json({ error: 'Missing x-vnpay-signature header' });
  }

  const isValid = verifySignature(getRawBody(req), secret, signature, 'sha512');
  if (!isValid) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  return res.status(200).json({ status: 'ok' });
});
