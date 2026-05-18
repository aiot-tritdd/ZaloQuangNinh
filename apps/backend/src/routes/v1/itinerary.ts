import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../auth/middleware';

export const itineraryRouter = Router();
itineraryRouter.use(authenticate);

const DEFAULT_TENANT = 'btqn';
function tenantId(req: Request): string {
  return req.header('X-Tenant-Id') ?? DEFAULT_TENANT;
}

// Artifact catalog with interest tags — in production this comes from DB
const ARTIFACT_CATALOG = [
  { id: 'a1', name: 'Trống đồng Đông Sơn', era: 'Thế kỷ 3–2 TCN', tags: ['archaeology', 'bronze', 'history'], durationMin: 10, zone: 'Phòng cổ vật Đông Sơn' },
  { id: 'a2', name: 'Bình gốm men ngọc thời Trần', era: 'Thế kỷ 13–14', tags: ['ceramics', 'art', 'medieval'], durationMin: 8, zone: 'Phòng gốm sứ' },
  { id: 'a3', name: 'Bia đá Hán Nôm', era: 'Thế kỷ 15', tags: ['history', 'literature', 'inscriptions'], durationMin: 7, zone: 'Phòng lịch sử Hạ Long' },
  { id: 'a4', name: 'Thuyền nan truyền thống Hạ Long', era: 'Thế kỷ 19–20', tags: ['maritime', 'craft', 'halong'], durationMin: 12, zone: 'Phòng văn hóa dân tộc' },
  { id: 'a5', name: 'Trang phục lễ hội dân tộc Dao', era: 'Thế kỷ 20', tags: ['ethnology', 'textile', 'minority'], durationMin: 9, zone: 'Phòng văn hóa dân tộc' },
  { id: 'a6', name: 'Tượng Phật đá thời Lý', era: 'Thế kỷ 11–12', tags: ['religion', 'sculpture', 'history'], durationMin: 8, zone: 'Sảnh chính' },
  { id: 'a7', name: 'Bản đồ hành chính Quảng Ninh', era: 'Thời Nguyễn', tags: ['cartography', 'history', 'geography'], durationMin: 6, zone: 'Phòng lịch sử Hạ Long' },
  { id: 'a8', name: 'Đồ trang sức đồng thau Sa Huỳnh', era: 'Thế kỷ 4–1 TCN', tags: ['archaeology', 'jewelry', 'bronze'], durationMin: 7, zone: 'Phòng cổ vật Đông Sơn' },
];

const VALID_INTERESTS = ['archaeology', 'bronze', 'history', 'ceramics', 'art', 'medieval', 'literature', 'inscriptions', 'maritime', 'craft', 'halong', 'ethnology', 'textile', 'minority', 'religion', 'sculpture', 'cartography', 'geography', 'jewelry'] as const;

const itinerarySchema = z.object({
  durationMin: z.union([z.literal(30), z.literal(60), z.literal(120)]),
  interests: z.array(z.enum(VALID_INTERESTS)).min(1).max(5),
  locale: z.enum(['vi', 'en', 'zh', 'ko', 'ja']).default('vi'),
  startZone: z.string().optional(),
});

function scoreArtifact(artifact: typeof ARTIFACT_CATALOG[0], interests: string[]): number {
  return artifact.tags.filter((t) => interests.includes(t)).length;
}

function buildItinerary(durationMin: number, interests: string[], startZone?: string) {
  // Score and sort — artifacts matching more interests come first
  const scored = ARTIFACT_CATALOG.map((a) => ({ ...a, score: scoreArtifact(a, interests) }))
    .sort((a, b) => b.score - a.score || a.durationMin - b.durationMin);

  // If startZone provided, prefer artifacts in that zone first
  if (startZone) {
    scored.sort((a, b) => {
      const aInZone = a.zone === startZone ? 1 : 0;
      const bInZone = b.zone === startZone ? 1 : 0;
      if (bInZone !== aInZone) return bInZone - aInZone;
      return b.score - a.score;
    });
  }

  // Fill up to durationMin (leave 5 min buffer for transitions)
  const stops: typeof ARTIFACT_CATALOG = [];
  let elapsed = 0;
  const buffer = 5;

  for (const artifact of scored) {
    if (elapsed + artifact.durationMin + buffer > durationMin) continue;
    stops.push(artifact);
    elapsed += artifact.durationMin;
    if (elapsed >= durationMin - buffer) break;
  }

  return { stops, totalDurationMin: elapsed };
}

// POST /api/v1/itinerary/generate
itineraryRouter.post('/itinerary/generate', (req: Request, res: Response) => {
  const parsed = itinerarySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues });
  }

  const { durationMin, interests, locale, startZone } = parsed.data;
  const _tid = tenantId(req);

  const { stops, totalDurationMin } = buildItinerary(durationMin, interests, startZone);

  if (stops.length === 0) {
    return res.status(422).json({ error: 'No artifacts match your interests for the given duration' });
  }

  return res.json({
    tenantId: _tid,
    locale,
    requestedDurationMin: durationMin,
    actualDurationMin: totalDurationMin,
    stops: stops.map((s, i) => ({
      order: i + 1,
      artifactId: s.id,
      name: s.name,
      era: s.era,
      zone: s.zone,
      suggestedDurationMin: s.durationMin,
    })),
    generatedAt: new Date().toISOString(),
  });
});

// GET /api/v1/itinerary/interests — list valid interest tags
itineraryRouter.get('/itinerary/interests', (_req: Request, res: Response) => {
  return res.json({ data: VALID_INTERESTS });
});
