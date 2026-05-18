import crypto from 'node:crypto';

export type PresignInput = {
  objectPath: string;
  expiresInSec?: number;
};

const DEFAULT_TTL_SEC = 900;

function normalizeBaseUrl(raw: string): string {
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

function safePath(input: string): string {
  return input.startsWith('/') ? input : `/${input}`;
}

export class VnptObsClient {
  private readonly baseUrl: string;
  private readonly bucket: string;
  private readonly accessKey: string;
  private readonly secretKey: string;

  constructor() {
    this.baseUrl = normalizeBaseUrl(
      process.env.VNPT_OBS_BASE_URL ?? 'https://obs.vnptcloud.vnpt.vn',
    );
    this.bucket = process.env.VNPT_OBS_BUCKET ?? 'btqn-media';
    this.accessKey = process.env.VNPT_OBS_ACCESS_KEY ?? 'dev-obs-access';
    this.secretKey = process.env.VNPT_OBS_SECRET_KEY ?? 'dev-obs-secret';
  }

  presignGetObject(input: PresignInput): { url: string; expiresAt: string } {
    const expiresInSec = input.expiresInSec ?? DEFAULT_TTL_SEC;
    const expiresAtEpoch = Math.floor(Date.now() / 1000) + expiresInSec;
    const path = safePath(input.objectPath);
    const canonical = `GET\n${this.bucket}${path}\n${expiresAtEpoch}`;
    const signature = crypto.createHmac('sha256', this.secretKey).update(canonical).digest('hex');

    const url = `${this.baseUrl}/${this.bucket}${path}?accessKey=${encodeURIComponent(this.accessKey)}&expires=${expiresAtEpoch}&signature=${signature}`;

    return {
      url,
      expiresAt: new Date(expiresAtEpoch * 1000).toISOString(),
    };
  }
}

export const vnptObsClient = new VnptObsClient();
