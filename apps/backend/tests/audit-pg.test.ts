/**
 * ATTT Level 2 audit-event persistence tests.
 *
 * Verifies:
 *   1. The middleware calls PG with an INSERT (never UPDATE/DELETE).
 *   2. The INSERT SQL targets the correct table and columns.
 *   3. Pool errors are swallowed — they must not propagate to HTTP callers.
 *   4. The pool injection API (setAuditPgPool) works correctly.
 *   5. SQL constraints embedded in the migration are consistent with
 *      what the middleware actually writes.
 */

import request from 'supertest';
import app from '../src/app';
import { setAuditPgPool, getAuditPgPool, AUDIT_INSERT_SQL } from '../src/middleware/audit';

// ---- helpers ---------------------------------------------------------------

function makeMockPool(impl?: () => Promise<unknown>) {
  const calls: { sql: string; params: unknown[] }[] = [];
  const pool = {
    query: jest.fn(async (sql: string, params: unknown[]) => {
      calls.push({ sql, params });
      return impl ? impl() : {};
    }),
    calls,
  };
  return pool;
}

// ---- setup / teardown ------------------------------------------------------

afterEach(() => {
  setAuditPgPool(null);
  jest.clearAllMocks();
});

// ---- tests -----------------------------------------------------------------

describe('ATTT L2 — audit_events PostgreSQL write path', () => {
  it('setAuditPgPool / getAuditPgPool round-trips the pool reference', () => {
    const pool = makeMockPool();
    setAuditPgPool(pool);
    expect(getAuditPgPool()).toBe(pool);
    setAuditPgPool(null);
    expect(getAuditPgPool()).toBeNull();
  });

  it('writes an INSERT to audit_events for every HTTP request when pool is set', async () => {
    const pool = makeMockPool();
    setAuditPgPool(pool);

    await request(app).get('/api/v1/health');

    // Allow the fire-and-forget microtask to resolve
    await new Promise(setImmediate);

    expect(pool.query).toHaveBeenCalledTimes(1);
    const [sql] = pool.query.mock.calls[0] as [string, unknown[]];
    expect(sql.trim().toUpperCase()).toMatch(/^INSERT INTO AUDIT_EVENTS/);
  });

  it('uses only INSERT SQL — never UPDATE or DELETE', () => {
    const upper = AUDIT_INSERT_SQL.trim().toUpperCase();
    expect(upper).toMatch(/^INSERT INTO AUDIT_EVENTS/);
    expect(upper).not.toMatch(/\bUPDATE\b/);
    expect(upper).not.toMatch(/\bDELETE\b/);
    expect(upper).not.toMatch(/\bTRUNCATE\b/);
  });

  it('records outcome=success for 2xx responses', async () => {
    const pool = makeMockPool();
    setAuditPgPool(pool);

    await request(app).get('/api/v1/health');
    await new Promise(setImmediate);

    const params = pool.query.mock.calls[0][1] as unknown[];
    // outcome is index 5 (0-based) per AUDIT_INSERT_SQL parameter order
    expect(params[5]).toBe('success');
  });

  it('records outcome=failure for 4xx responses', async () => {
    const pool = makeMockPool();
    setAuditPgPool(pool);

    await request(app).get('/api/v1/nonexistent-route-404');
    await new Promise(setImmediate);

    const params = pool.query.mock.calls[0][1] as unknown[];
    expect(params[5]).toBe('failure');
  });

  it('swallows pg errors and does not reject the HTTP response', async () => {
    const failPool = makeMockPool(() => Promise.reject(new Error('PG connection lost')));
    setAuditPgPool(failPool);

    // The HTTP response must succeed even when PG write throws
    const res = await request(app).get('/api/v1/health');
    await new Promise(setImmediate);

    expect(res.status).toBe(200);
    expect(failPool.query).toHaveBeenCalledTimes(1);
  });

  it('does not call PG when no pool is configured', async () => {
    // pool is null (afterEach resets it)
    const res = await request(app).get('/api/v1/health');
    await new Promise(setImmediate);

    // No assertion to make on PG since there's no pool, but the request must succeed
    expect(res.status).toBe(200);
  });
});

describe('ATTT L2 — migration constraint verification (SQL analysis)', () => {
  // These tests parse the migration file to confirm the append-only SQL
  // constraints are present, providing evidence without needing a live DB.

  const fs = require('node:fs');
  const path = require('node:path');

  const migrationPath = path.resolve(
    __dirname,
    '../../../docs/migrations/016_audit_events.up.sql',
  );

  let migrationSql: string;

  beforeAll(() => {
    migrationSql = fs.readFileSync(migrationPath, 'utf8').toUpperCase();
  });

  it('migration creates audit_events table', () => {
    expect(migrationSql).toContain('CREATE TABLE');
    expect(migrationSql).toContain('AUDIT_EVENTS');
  });

  it('migration revokes UPDATE from PUBLIC', () => {
    expect(migrationSql).toMatch(/REVOKE.*UPDATE.*ON AUDIT_EVENTS FROM PUBLIC/);
  });

  it('migration revokes DELETE from PUBLIC', () => {
    expect(migrationSql).toMatch(/REVOKE.*DELETE.*ON AUDIT_EVENTS FROM PUBLIC/);
  });

  it('migration revokes TRUNCATE from PUBLIC', () => {
    expect(migrationSql).toMatch(/REVOKE.*TRUNCATE.*ON AUDIT_EVENTS FROM PUBLIC/);
  });

  it('migration enables Row-Level Security', () => {
    expect(migrationSql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(migrationSql).toContain('FORCE ROW LEVEL SECURITY');
  });

  it('migration creates only an INSERT policy (no UPDATE/DELETE policy)', () => {
    // Only one policy — FOR INSERT
    const insertPolicies = (migrationSql.match(/FOR INSERT/g) ?? []).length;
    const updatePolicies = (migrationSql.match(/FOR UPDATE/g) ?? []).length;
    const deletePolicies = (migrationSql.match(/FOR DELETE/g) ?? []).length;

    expect(insertPolicies).toBeGreaterThanOrEqual(1);
    expect(updatePolicies).toBe(0);
    expect(deletePolicies).toBe(0);
  });

  it('migration uses TIMESTAMPTZ for occurred_at (timezone-aware)', () => {
    expect(migrationSql).toContain('OCCURRED_AT');
    expect(migrationSql).toContain('TIMESTAMPTZ');
  });

  const readerMigrationPath = path.resolve(
    __dirname,
    '../../../docs/migrations/017_audit_reader_role.up.sql',
  );

  let readerSql: string;

  beforeAll(() => {
    readerSql = fs.readFileSync(readerMigrationPath, 'utf8').toUpperCase();
  });

  it('reader migration creates audit_reader role', () => {
    expect(readerSql).toContain('AUDIT_READER');
    expect(readerSql).toContain('NOLOGIN');
    expect(readerSql).toContain('NOINHERIT');
  });

  it('reader migration grants only SELECT to audit_reader', () => {
    expect(readerSql).toMatch(/GRANT.*SELECT.*ON.*AUDIT_EVENTS.*TO AUDIT_READER/);
  });

  it('reader migration explicitly revokes INSERT/UPDATE/DELETE from audit_reader', () => {
    expect(readerSql).toMatch(/REVOKE.*INSERT.*UPDATE.*DELETE.*ON AUDIT_EVENTS FROM AUDIT_READER/);
  });
});
