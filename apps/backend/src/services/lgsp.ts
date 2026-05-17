import https from 'node:https';
import http from 'node:http';
import crypto from 'node:crypto';

export type LgspConfig = {
  baseUrl: string;
  apiKey: string;
  timeoutMs?: number;
  maxRetries?: number;
};

export type CitizenVerifyResult =
  | { ok: true; citizenId: string; name: string; dob: string }
  | { ok: false; degraded: true; reason: string };

export type EticketIssueResult =
  | { ok: true; eticketId: string; qrCode: string; issuedAt: string }
  | { ok: false; degraded: true; reason: string };

export type UsageReportResult =
  | { ok: true; reportId: string }
  | { ok: false; degraded: true; reason: string };

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_MAX_RETRIES = 3;
const MAX_BACKOFF_MS = 2000;

function backoffMs(attempt: number): number {
  return Math.min(100 * 2 ** attempt, MAX_BACKOFF_MS);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function lgspRequest<T>(config: LgspConfig, endpoint: string, body: unknown): Promise<T> {
  const maxRetries = config.maxRetries ?? DEFAULT_MAX_RETRIES;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const url = new URL(endpoint, config.baseUrl);

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    if (attempt > 0) {
      await sleep(backoffMs(attempt - 1));
    }

    try {
      const result = await new Promise<T>((resolve, reject) => {
        const payload = JSON.stringify(body);
        const isHttps = url.protocol === 'https:';
        const reqLib = isHttps ? https : http;

        const req = reqLib.request(
          {
            hostname: url.hostname,
            port: url.port || (isHttps ? 443 : 80),
            path: url.pathname + url.search,
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
              'X-API-Key': config.apiKey,
              'X-Request-Id': crypto.randomUUID(),
            },
            timeout: timeoutMs,
          },
          (res) => {
            let raw = '';
            res.on('data', (chunk: Buffer) => {
              raw += chunk.toString();
            });
            res.on('end', () => {
              try {
                resolve(JSON.parse(raw) as T);
              } catch {
                reject(new Error(`LGSP parse error: ${raw}`));
              }
            });
          },
        );

        req.on('timeout', () => {
          req.destroy();
          reject(new Error('LGSP timeout'));
        });
        req.on('error', reject);
        req.write(payload);
        req.end();
      });

      return result;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error('LGSP unreachable');
}

function degraded(reason: string): { ok: false; degraded: true; reason: string } {
  return { ok: false, degraded: true, reason };
}

export class LgspAdapter {
  constructor(private readonly config: LgspConfig) {}

  async citizenVerify(nationalId: string, tenantId: string): Promise<CitizenVerifyResult> {
    if (!this.config.baseUrl || this.config.baseUrl === 'stub') {
      return { ok: true, citizenId: `stub-${nationalId}`, name: 'Stub Citizen', dob: '1990-01-01' };
    }

    try {
      type RawResponse = { citizenId: string; name: string; dob: string };
      const raw = await lgspRequest<RawResponse>(this.config, '/lgsp/citizen-verify', {
        nationalId,
        tenantId,
      });
      return { ok: true, citizenId: raw.citizenId, name: raw.name, dob: raw.dob };
    } catch (err) {
      return degraded((err as Error).message);
    }
  }

  async eticketIssue(
    ticketId: string,
    citizenId: string,
    tenantId: string,
  ): Promise<EticketIssueResult> {
    if (!this.config.baseUrl || this.config.baseUrl === 'stub') {
      return {
        ok: true,
        eticketId: `stub-et-${ticketId}`,
        qrCode: Buffer.from(`${ticketId}:${citizenId}`).toString('base64'),
        issuedAt: new Date().toISOString(),
      };
    }

    try {
      type RawResponse = { eticketId: string; qrCode: string; issuedAt: string };
      const raw = await lgspRequest<RawResponse>(this.config, '/lgsp/eticket/issue', {
        ticketId,
        citizenId,
        tenantId,
      });
      return { ok: true, eticketId: raw.eticketId, qrCode: raw.qrCode, issuedAt: raw.issuedAt };
    } catch (err) {
      return degraded((err as Error).message);
    }
  }

  async reportUsage(payload: {
    tenantId: string;
    period: string;
    count: number;
  }): Promise<UsageReportResult> {
    if (!this.config.baseUrl || this.config.baseUrl === 'stub') {
      return { ok: true, reportId: `stub-report-${Date.now()}` };
    }

    try {
      type RawResponse = { reportId: string };
      const raw = await lgspRequest<RawResponse>(this.config, '/lgsp/report/usage', payload);
      return { ok: true, reportId: raw.reportId };
    } catch (err) {
      return degraded((err as Error).message);
    }
  }
}

export const lgspAdapter = new LgspAdapter({
  baseUrl: process.env.LGSP_BASE_URL ?? 'stub',
  apiKey: process.env.LGSP_API_KEY ?? 'stub-key',
  timeoutMs: Number(process.env.LGSP_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS),
  maxRetries: Number(process.env.LGSP_MAX_RETRIES ?? DEFAULT_MAX_RETRIES),
});
