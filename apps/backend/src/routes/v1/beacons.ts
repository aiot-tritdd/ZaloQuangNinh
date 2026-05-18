import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../auth/middleware';

export const beaconsRouter = Router();
beaconsRouter.use(authenticate);

const DEFAULT_TENANT = 'btqn';
function tenantId(req: Request): string {
  return req.header('X-Tenant-Id') ?? DEFAULT_TENANT;
}

// BLE beacon registry: uuid/major/minor → zone name
const BEACON_ZONES: Record<string, string> = {
  'F7826DA6-4FA2-4E98-8024-BC5B71E0893E:1:1': 'Sảnh chính',
  'F7826DA6-4FA2-4E98-8024-BC5B71E0893E:1:2': 'Phòng cổ vật Đông Sơn',
  'F7826DA6-4FA2-4E98-8024-BC5B71E0893E:1:3': 'Phòng gốm sứ',
  'F7826DA6-4FA2-4E98-8024-BC5B71E0893E:1:4': 'Phòng văn hóa dân tộc',
  'F7826DA6-4FA2-4E98-8024-BC5B71E0893E:1:5': 'Phòng lịch sử Hạ Long',
};

// In-memory last-known position per visitor session
const visitorPositions = new Map<
  string,
  { zone: string; beaconKey: string; rssi: number; updatedAt: string }
>();

const beaconEventSchema = z.object({
  uuid: z.string().uuid(),
  major: z.number().int().min(0).max(65535),
  minor: z.number().int().min(0).max(65535),
  rssi: z.number().min(-120).max(0),
  sessionId: z.string().min(4).max(256),
});

// POST /api/v1/beacon-events — receive BLE proximity scan from mini-app
beaconsRouter.post('/beacon-events', (req: Request, res: Response) => {
  const parsed = beaconEventSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
  }

  const { uuid, major, minor, rssi, sessionId } = parsed.data;
  const beaconKey = `${uuid.toUpperCase()}:${major}:${minor}`;
  const zone = BEACON_ZONES[beaconKey] ?? 'Khu vực không xác định';
  const tid = tenantId(req);

  // Store anonymized position — session ID is hashed for Decree 13 compliance
  const anonSession = crypto.createHash('sha256').update(`${tid}:${sessionId}`).digest('hex').slice(0, 16);

  visitorPositions.set(anonSession, {
    zone,
    beaconKey,
    rssi,
    updatedAt: new Date().toISOString(),
  });

  return res.status(202).json({
    status: 'accepted',
    zone,
    beaconKey,
  });
});

// GET /api/v1/map/position — return last known zone for session
beaconsRouter.get('/map/position', (req: Request, res: Response) => {
  const sessionId = req.query.sessionId as string | undefined;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId query param required' });
  }

  const tid = tenantId(req);
  const anonSession = crypto.createHash('sha256').update(`${tid}:${sessionId}`).digest('hex').slice(0, 16);
  const pos = visitorPositions.get(anonSession);

  if (!pos) {
    return res.status(404).json({ error: 'No position data for session' });
  }

  return res.json({
    zone: pos.zone,
    rssi: pos.rssi,
    updatedAt: pos.updatedAt,
  });
});

// GET /api/v1/map/zones — static zone map metadata
beaconsRouter.get('/map/zones', (_req: Request, res: Response) => {
  const zones = Object.entries(BEACON_ZONES).map(([key, name]) => {
    const [uuid, major, minor] = key.split(':');
    return { uuid, major: Number(major), minor: Number(minor), name };
  });
  return res.json({ data: zones });
});
