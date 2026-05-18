import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../../auth/middleware';
import { lgspAdapter } from '../../services/lgsp';
import { eventBus } from '../../services/eventBus';
import crypto from 'node:crypto';

export const museumRouter = Router();

museumRouter.use(authenticate);

export const DEFAULT_TENANT = 'btqn';

function tenantId(req: Request): string {
  return req.header('X-Tenant-Id') ?? DEFAULT_TENANT;
}

// ── Seed data (demo) ───────────────────────────────────────────────────────

const SEED_ARTIFACTS = [
  {
    id: 'a1',
    qrCode: 'BTQN-A001',
    name: 'Trống đồng Đông Sơn',
    era: 'Thế kỷ 3–2 TCN',
    description:
      'Trống đồng nghi lễ tiêu biểu của văn hóa Đông Sơn, phát hiện tại vùng Quảng Ninh. Hoa văn hình học và cảnh sinh hoạt cộng đồng khắc nổi trên mặt trống.',
    mediaUrls: {
      image: '/media/artifacts/a1/image.jpg',
      thumbnail: '/media/artifacts/a1/thumb.jpg',
    },
    audio: {
      vi: '/media/artifacts/a1/audio_vi.mp3',
      en: '/media/artifacts/a1/audio_en.mp3',
      zh: '/media/artifacts/a1/audio_zh.mp3',
      ko: '/media/artifacts/a1/audio_ko.mp3',
      ja: '/media/artifacts/a1/audio_ja.mp3',
    },
  },
  {
    id: 'a2',
    qrCode: 'BTQN-A002',
    name: 'Bình gốm men ngọc thời Trần',
    era: 'Thế kỷ 13–14',
    description:
      'Bình gốm hoa lam men ngọc thời Trần, sản xuất tại lò gốm Chu Đậu. Nét vẽ hoa sen và rồng mây thể hiện đỉnh cao gốm sứ Đại Việt.',
    mediaUrls: {
      image: '/media/artifacts/a2/image.jpg',
      thumbnail: '/media/artifacts/a2/thumb.jpg',
    },
    audio: {
      vi: '/media/artifacts/a2/audio_vi.mp3',
      en: '/media/artifacts/a2/audio_en.mp3',
      zh: '/media/artifacts/a2/audio_zh.mp3',
      ko: '/media/artifacts/a2/audio_ko.mp3',
      ja: '/media/artifacts/a2/audio_ja.mp3',
    },
  },
  {
    id: 'a3',
    qrCode: 'BTQN-A003',
    name: 'Bia đá Hán Nôm',
    era: 'Thế kỷ 15',
    description:
      'Bia đá khắc chữ Hán Nôm ghi lại sự kiện lịch sử thời Lê Sơ tại Quảng Ninh. Đây là tư liệu quý về lịch sử hành chính địa phương.',
    mediaUrls: {
      image: '/media/artifacts/a3/image.jpg',
      thumbnail: '/media/artifacts/a3/thumb.jpg',
    },
    audio: {
      vi: '/media/artifacts/a3/audio_vi.mp3',
      en: '/media/artifacts/a3/audio_en.mp3',
      zh: '/media/artifacts/a3/audio_zh.mp3',
      ko: '/media/artifacts/a3/audio_ko.mp3',
      ja: '/media/artifacts/a3/audio_ja.mp3',
    },
  },
  {
    id: 'a4',
    qrCode: 'BTQN-A004',
    name: 'Thuyền nan truyền thống Hạ Long',
    era: 'Thế kỷ 19–20',
    description:
      'Thuyền nan được đan từ tre và nứa, sử dụng bởi ngư dân vịnh Hạ Long. Minh chứng cho kỹ thuật thủ công và cuộc sống trên biển đặc trưng vùng Đông Bắc.',
    mediaUrls: {
      image: '/media/artifacts/a4/image.jpg',
      thumbnail: '/media/artifacts/a4/thumb.jpg',
    },
    audio: {
      vi: '/media/artifacts/a4/audio_vi.mp3',
      en: '/media/artifacts/a4/audio_en.mp3',
      zh: '/media/artifacts/a4/audio_zh.mp3',
      ko: '/media/artifacts/a4/audio_ko.mp3',
      ja: '/media/artifacts/a4/audio_ja.mp3',
    },
  },
  {
    id: 'a5',
    qrCode: 'BTQN-A005',
    name: 'Trang phục lễ hội dân tộc Dao',
    era: 'Thế kỷ 20',
    description:
      'Bộ trang phục lễ hội thêu tay của phụ nữ dân tộc Dao Quảng Ninh với họa tiết hình học nhiều màu sắc, thể hiện bản sắc văn hóa phong phú.',
    mediaUrls: {
      image: '/media/artifacts/a5/image.jpg',
      thumbnail: '/media/artifacts/a5/thumb.jpg',
    },
    audio: {
      vi: '/media/artifacts/a5/audio_vi.mp3',
      en: '/media/artifacts/a5/audio_en.mp3',
      zh: '/media/artifacts/a5/audio_zh.mp3',
      ko: '/media/artifacts/a5/audio_ko.mp3',
      ja: '/media/artifacts/a5/audio_ja.mp3',
    },
  },
];

const SEED_TOURS = [
  {
    id: 't1',
    name: 'Hành trình Đông Sơn – Hạ Long',
    artifactIds: ['a1', 'a2', 'a3'],
    durationMin: 45,
  },
  { id: 't2', name: 'Di sản văn hóa phi vật thể', artifactIds: ['a4', 'a5'], durationMin: 30 },
];

export const artifacts = new Map<
  string,
  { id: string; tenantId: string; name: string; era: string; description: string }
>();
export const tours = new Map<
  string,
  { id: string; tenantId: string; name: string; artifactIds: string[]; durationMin: number }
>();

// Populate seed data once at startup
for (const a of SEED_ARTIFACTS) artifacts.set(a.id, { ...a, tenantId: DEFAULT_TENANT });
for (const t of SEED_TOURS) tours.set(t.id, { ...t, tenantId: DEFAULT_TENANT });

museumRouter.get('/artifacts', (_req: Request, res: Response) => {
  const all = [...artifacts.values()].filter((a) => a.tenantId === tenantId(_req));
  res.json({ data: all });
});

museumRouter.get('/artifacts/:id', (req: Request, res: Response) => {
  const item = artifacts.get(String(req.params['id']));
  if (!item || item.tenantId !== tenantId(req)) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(item);
});

const artifactSchema = z.object({
  name: z.string().min(1),
  era: z.string().min(1),
  description: z.string().min(1),
});

museumRouter.post('/artifacts', requireRole('content-admin'), (req: Request, res: Response) => {
  const parsed = artifactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
    return;
  }

  const id = crypto.randomUUID();
  const item = { id, tenantId: tenantId(req), ...parsed.data };
  artifacts.set(id, item);
  res.status(201).json(item);
});

// ── Tours ──────────────────────────────────────────────────────────────────

museumRouter.get('/tours', (req: Request, res: Response) => {
  const all = [...tours.values()].filter((t) => t.tenantId === tenantId(req));
  res.json({ data: all });
});

museumRouter.get('/tours/:id', (req: Request, res: Response) => {
  const item = tours.get(String(req.params['id']));
  if (!item || item.tenantId !== tenantId(req)) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(item);
});

const tourSchema = z.object({
  name: z.string().min(1),
  artifactIds: z.array(z.string()).min(1),
  durationMin: z.number().positive(),
});

museumRouter.post('/tours', requireRole('content-admin'), (req: Request, res: Response) => {
  const parsed = tourSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
    return;
  }

  const id = crypto.randomUUID();
  const item = { id, tenantId: tenantId(req), ...parsed.data };
  tours.set(id, item);
  res.status(201).json(item);
});

museumRouter.post('/tours/:id/complete', async (req: Request, res: Response) => {
  const tour = tours.get(String(req.params['id']));
  if (!tour || tour.tenantId !== tenantId(req)) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  const auth = (req as Request & { auth?: { userId: string } }).auth;
  eventBus.publish({
    type: 'tour.completed',
    tenantId: tenantId(req),
    tourId: tour.id,
    userId: auth?.userId ?? 'anonymous',
  });
  res.json({ status: 'completed', tourId: tour.id });
});

// ── Tickets ────────────────────────────────────────────────────────────────

export const tickets = new Map<
  string,
  {
    id: string;
    tenantId: string;
    artifactId: string;
    userId: string;
    purchasedAt: string;
    eticketId?: string;
  }
>();

museumRouter.get('/tickets', (req: Request, res: Response) => {
  const auth = (req as Request & { auth?: { userId: string } }).auth;
  const all = [...tickets.values()].filter(
    (t) => t.tenantId === tenantId(req) && t.userId === auth?.userId,
  );
  res.json({ data: all });
});

const ticketSchema = z.object({
  artifactId: z.string().min(1),
  citizenId: z.string().optional(),
});

museumRouter.post('/tickets', async (req: Request, res: Response) => {
  const parsed = ticketSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
    return;
  }

  const auth = (req as Request & { auth?: { userId: string } }).auth;
  const id = crypto.randomUUID();
  const tid = tenantId(req);
  const ticket = {
    id,
    tenantId: tid,
    artifactId: parsed.data.artifactId,
    userId: auth?.userId ?? 'anonymous',
    purchasedAt: new Date().toISOString(),
  };

  let eticketResult;
  if (parsed.data.citizenId) {
    eticketResult = await lgspAdapter.eticketIssue(id, parsed.data.citizenId, tid);
    if (eticketResult.ok) {
      (ticket as typeof ticket & { eticketId: string }).eticketId = eticketResult.eticketId;
    }
  }

  tickets.set(id, ticket);
  eventBus.publish({
    type: 'ticket.purchased',
    tenantId: tid,
    ticketId: id,
    artifactId: parsed.data.artifactId,
    userId: auth?.userId ?? 'anonymous',
  });

  res.status(201).json({ ...ticket, eticket: eticketResult });
});

// ── Visitors ───────────────────────────────────────────────────────────────

export const visitors = new Map<
  string,
  { id: string; tenantId: string; nationalId: string; name: string; checkedInAt: string }
>();

museumRouter.get('/visitors', requireRole('staff'), (req: Request, res: Response) => {
  const all = [...visitors.values()].filter((v) => v.tenantId === tenantId(req));
  res.json({ data: all });
});

const visitorSchema = z.object({ nationalId: z.string().min(1) });

museumRouter.post(
  '/visitors/check-in',
  requireRole('staff'),
  async (req: Request, res: Response) => {
    const parsed = visitorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
      return;
    }

    const tid = tenantId(req);
    const verifyResult = await lgspAdapter.citizenVerify(parsed.data.nationalId, tid);

    const id = crypto.randomUUID();
    const visitorName = verifyResult.ok ? verifyResult.name : `Visitor-${id.slice(0, 8)}`;
    const visitor = {
      id,
      tenantId: tid,
      nationalId: parsed.data.nationalId,
      name: visitorName,
      checkedInAt: new Date().toISOString(),
    };
    visitors.set(id, visitor);

    eventBus.publish({ type: 'visitor.checked_in', tenantId: tid, visitorId: id });
    res.status(201).json({ ...visitor, citizenVerify: verifyResult });
  },
);

// ── Content ────────────────────────────────────────────────────────────────

export const content = new Map<
  string,
  { id: string; tenantId: string; artifactId: string; locale: string; body: string }
>();

museumRouter.get('/content', (req: Request, res: Response) => {
  const locale = req.query.locale as string | undefined;
  const artifactId = req.query.artifactId as string | undefined;
  const all = [...content.values()].filter(
    (c) =>
      c.tenantId === tenantId(req) &&
      (!locale || c.locale === locale) &&
      (!artifactId || c.artifactId === artifactId),
  );
  res.json({ data: all });
});

const contentSchema = z.object({
  artifactId: z.string().min(1),
  locale: z.string().min(2).max(5),
  body: z.string().min(1),
});

museumRouter.post('/content', requireRole('content-admin'), (req: Request, res: Response) => {
  const parsed = contentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
    return;
  }

  const id = crypto.randomUUID();
  const item = { id, tenantId: tenantId(req), ...parsed.data };
  content.set(id, item);
  res.status(201).json(item);
});
