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

const LOG_DIR = process.env.AUDIT_LOG_DIR ?? path.join(process.cwd(), 'logs');

function writeAuditLog(event: AuditEvent): void {
  const line = JSON.stringify(event) + '\n';
  process.stdout.write(line);

  if (process.env.NODE_ENV === 'production') {
    const filePath = path.join(LOG_DIR, `audit-${new Date().toISOString().slice(0, 10)}.jsonl`);
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(filePath, line);
  }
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
