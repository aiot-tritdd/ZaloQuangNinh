import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../auth/middleware';
import { artifacts, DEFAULT_TENANT } from './museum';
import { vnptObsClient } from '../../services/vnptObs';

const SUPPORTED_LOCALES = ['vi', 'en', 'zh', 'ko', 'ja'] as const;
type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

type ArtifactRecord = {
  id: string;
  tenantId: string;
  qrCode?: string;
  name: string;
  era: string;
  description: string;
  mediaUrls?: {
    image?: string;
    thumbnail?: string;
    model3d?: string;
    video?: string;
  };
  audio?: Partial<Record<SupportedLocale, string>>;
};

const artifactRouter = Router();
artifactRouter.use(authenticate);

function tenantId(req: Request): string {
  return req.header('X-Tenant-Id') ?? DEFAULT_TENANT;
}

function mediaUrl(path: string | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `https://cdn.baotangquangninh.vn${path.startsWith('/') ? path : `/${path}`}`;
}

function translationMap(name: string, description: string): Record<SupportedLocale, { title: string; description: string }> {
  return {
    vi: { title: name, description },
    en: { title: `${name} (EN)`, description: `${description} (English translation)` },
    zh: { title: `${name} (ZH)`, description: `${description} (中文翻译)` },
    ko: { title: `${name} (KO)`, description: `${description} (한국어 번역)` },
    ja: { title: `${name} (JA)`, description: `${description} (日本語訳)` },
  };
}

artifactRouter.get('/qr/:code', (req: Request, res: Response) => {
  const code = String(req.params['code']).trim().toUpperCase();
  const tid = tenantId(req);

  const found = [...artifacts.values()].find((item) => {
    const a = item as ArtifactRecord;
    return a.tenantId === tid && String(a.qrCode ?? '').toUpperCase() === code;
  }) as ArtifactRecord | undefined;

  if (!found) {
    return res.status(404).json({ error: 'Artifact QR not found' });
  }

  const translations = translationMap(found.name, found.description);

  return res.status(200).json({
    artifactId: found.id,
    qrCode: found.qrCode,
    tenantId: found.tenantId,
    dublinCore: {
      identifier: found.id,
      title: found.name,
      description: found.description,
      type: 'artifact',
      language: 'vi',
      rights: 'Bao tang Quang Ninh',
      coverage: 'Quang Ninh, Viet Nam',
    },
    lido: {
      objectWorkType: 'Museum object',
      repositoryName: 'Bao tang Quang Ninh',
      repositoryLocation: 'Ha Long, Quang Ninh',
    },
    cidocCrm: {
      class: 'E22_Human-Made_Object',
      identifiers: [found.id, found.qrCode],
    },
    translations,
    mediaManifest: {
      images: [mediaUrl(found.mediaUrls?.image), mediaUrl(found.mediaUrls?.thumbnail)].filter(Boolean),
      audio: Object.fromEntries(
        SUPPORTED_LOCALES.map((locale) => [locale, mediaUrl(found.audio?.[locale])]),
      ),
      model3d: mediaUrl(found.mediaUrls?.model3d),
      video: mediaUrl(found.mediaUrls?.video),
    },
    cache: {
      maxAgeSec: 3,
    },
  });
});

const audioQuerySchema = z.object({
  lang: z.enum([...SUPPORTED_LOCALES]),
});

artifactRouter.get('/:id/audio', (req: Request, res: Response) => {
  const parseQuery = audioQuerySchema.safeParse(req.query);
  if (!parseQuery.success) {
    return res.status(400).json({ error: 'Invalid lang. Use one of vi,en,zh,ko,ja' });
  }

  const tid = tenantId(req);
  const artifactId = String(req.params['id']);

  const found = artifacts.get(artifactId) as ArtifactRecord | undefined;
  if (!found || found.tenantId !== tid) {
    return res.status(404).json({ error: 'Artifact not found' });
  }

  const locale: SupportedLocale = parseQuery.data.lang;
  const objectPath = found.audio?.[locale];
  if (!objectPath) {
    return res.status(404).json({ error: 'Audio not found for requested language' });
  }

  const presigned = vnptObsClient.presignGetObject({ objectPath, expiresInSec: 15 * 60 });

  res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600');
  res.setHeader('Vary', 'Accept-Encoding, X-Tenant-Id');

  return res.status(200).json({
    artifactId,
    lang: locale,
    provider: 'vnpt-obs',
    url: presigned.url,
    expiresAt: presigned.expiresAt,
  });
});

export { artifactRouter };
