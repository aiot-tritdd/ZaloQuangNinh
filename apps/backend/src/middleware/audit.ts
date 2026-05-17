import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';

export type AuditEvent = {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  requestId: string;
  method: string;
  path: string;
  statusCode: number;
  userId?: string;
  tenantId?: string;
  ip: string;
  durationMs: number;
};

// Minimal interface so callers can inject any pg-compatible pool without
// importing pg directly in this file (keeps the module testable without a DB).
export interface PgPool {
  query(sql: string, params: unknown[]): Promise<unknown>;
}

const LOG_DIR = process.env.AUDIT_LOG_DIR ?? path.join(process.cwd(), 'logs');

// Injected at startup by index.ts once the DB pool is ready.
// Fire-and-forget: audit failures MUST NOT break the HTTP response path.
let pgPool: PgPool | null = null;

export function setAuditPgPool(pool: PgPool | null): void {
  pgPool = pool;
}

export function getAuditPgPool(): PgPool | null {
  return pgPool;
}

// INSERT SQL kept as a named constant so tests can assert against it.
export const AUDIT_INSERT_SQL = `
  INSERT INTO audit_events
    (event_type, actor_id, actor_role, target_resource, action, outcome,
     ip_address, request_id, http_method, http_path, http_status,
     duration_ms, tenant_id)
  VALUES ($1,$2,$3,$4,$5,$6,$7::inet,$8,$9,$10,$11,$12,$13::uuid)
`;

async function persistToPostgres(event: AuditEvent): Promise<void> {
  if (!pgPool) return;
  const outcome = event.statusCode >= 500 ? 'error' : event.statusCode >= 400 ? 'failure' : 'success';
  await pgPool.query(AUDIT_INSERT_SQL, [
    'http.request',           // event_type
    event.userId ?? null,     // actor_id
    null,                     // actor_role (populated by auth middleware when available)
    'api',                    // target_resource
    event.method.toLowerCase(), // action
    outcome,
    event.ip,
    event.requestId,
    event.method,
    event.path,
    event.statusCode,
    event.durationMs,
    event.tenantId ?? null,
  ]);
}

function writeAuditLog(event: AuditEvent): void {
  const line = JSON.stringify(event) + '\n';
  process.stdout.write(line);

  if (process.env.NODE_ENV === 'production') {
    const filePath = path.join(LOG_DIR, `audit-${new Date().toISOString().slice(0, 10)}.jsonl`);
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(filePath, line);
  }

  // Fire-and-forget write to PostgreSQL audit_events table.
  // Errors are logged to stderr but never propagate to the HTTP response.
  persistToPostgres(event).catch((err: unknown) => {
    process.stderr.write(`[audit] pg write failed: ${String(err)}\n`);
  });
}

export function auditLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const requestId = req.header('X-Request-Id') ?? crypto.randomUUID();
  (req as Request & { requestId: string }).requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const auth = (req as Request & { auth?: { userId: string; tenantId?: string } }).auth;
    const event: AuditEvent = {
      timestamp: new Date().toISOString(),
      level: res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO',
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      userId: auth?.userId,
      tenantId: auth?.tenantId ?? req.header('X-Tenant-Id'),
      ip: (req.header('X-Forwarded-For') ?? req.socket.remoteAddress ?? 'unknown')
        .split(',')[0]
        .trim(),
      durationMs: Date.now() - start,
    };
    writeAuditLog(event);
  });

  next();
}
