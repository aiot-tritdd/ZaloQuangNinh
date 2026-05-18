import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../../auth/middleware';
import { analyticsService, type AnalyticsEventType } from '../../services/analytics';

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

const DEFAULT_TENANT = 'btqn';

function tenantId(req: Request): string {
  return req.header('X-Tenant-Id') ?? DEFAULT_TENANT;
}

const eventSchema = z.object({
  type: z.enum([
    'artifact.view',
    'audio.play',
    'tour.completed',
    'ticket.purchased',
    'chatbot.query',
  ]),
  locale: z.string().min(2).max(5).optional(),
  artifactId: z.string().min(1).optional(),
  zone: z.string().min(1).max(100).optional(),
  sessionId: z.string().min(4).max(256).optional(),
});

analyticsRouter.post('/events', (req: Request, res: Response) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
  }

  const auth = (req as Request & { auth?: { userId: string } }).auth;
  const clientContext = req.header('X-Client-Context') ?? 'unknown';
  const tid = tenantId(req);

  analyticsService.ingest({
    tenantId: tid,
    type: parsed.data.type as AnalyticsEventType,
    locale: parsed.data.locale,
    artifactId: parsed.data.artifactId,
    zone: parsed.data.zone,
    clientContext,
    // Hashing happens in the service; raw session id never leaves request scope.
    sessionKey: parsed.data.sessionId ?? auth?.userId,
  });

  return res.status(202).json({
    status: 'accepted',
    tenantId: tid,
    analytics: { mode: 'anonymized-only', storesRawPII: false },
  });
});

analyticsRouter.get('/dashboard', requireRole('staff'), (req: Request, res: Response) => {
  const data = analyticsService.dashboard(tenantId(req));
  return res.status(200).json({ status: 'ok', data });
});
