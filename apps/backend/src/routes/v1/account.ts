import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../auth/middleware';
import { exportSubjectData, queueSubjectDeletion } from '../../services/account';

const deleteSchema = z.object({
  confirm: z.literal(true),
  reason: z.string().min(3).max(500).optional(),
});

export const accountRouter = Router();

accountRouter.get('/data-export', authenticate, (req: Request, res: Response) => {
  const auth = (req as Request & { auth?: { userId: string } }).auth;
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthenticated' });
  }

  try {
    const data = exportSubjectData(auth.userId);
    return res.status(200).json({ status: 'ok', data });
  } catch {
    return res.status(404).json({ error: 'Profile not found' });
  }
});

accountRouter.delete('/delete', authenticate, (req: Request, res: Response) => {
  const auth = (req as Request & { auth?: { userId: string } }).auth;
  if (!auth?.userId) {
    return res.status(401).json({ error: 'Unauthenticated' });
  }

  const parsed = deleteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid request body',
      issues: parsed.error.issues,
      hint: 'Set confirm=true to submit deletion request',
    });
  }

  const ticket = queueSubjectDeletion(auth.userId);
  return res.status(202).json({
    status: 'queued',
    requestId: ticket.requestId,
    requestedAt: ticket.requestedAt,
    purgeAfter: ticket.purgeAfter,
    analytics: {
      mode: 'anonymized-only',
    },
  });
});
