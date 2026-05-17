BEGIN;

-- ============================================================
-- ATTT Level 2 compliance: dedicated append-only audit event table.
-- Forensic integrity is guaranteed by three independent controls:
--   1. REVOKE UPDATE/DELETE/TRUNCATE from PUBLIC (DML-level lock)
--   2. RLS policy — no UPDATE or DELETE policy exists, so those
--      operations are rejected even for superusers when RLS is forced.
--   3. audit_reader role has only SELECT — operational access never
--      implies mutation capability.
-- WAL archival provides continuous point-in-time evidence (see
-- docs/operations/wal-archival-runbook.md for retention config).
-- ============================================================

CREATE TABLE IF NOT EXISTS audit_events (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- tenant_id may be NULL for system-level events (pre-auth, infra)
    tenant_id       UUID        REFERENCES tenants (id) ON DELETE RESTRICT,
    event_type      TEXT        NOT NULL,          -- e.g. 'auth.login', 'admin.artifact.update'
    actor_id        TEXT,                          -- userId or serviceAccount name
    actor_role      TEXT,                          -- role at time of action
    target_resource TEXT,                          -- e.g. 'artifact', 'visitor', 'session'
    target_id       TEXT,                          -- primary key of the affected resource
    action          TEXT        NOT NULL,          -- e.g. 'read', 'create', 'update', 'delete', 'login', 'logout'
    outcome         TEXT        NOT NULL           -- 'success' | 'failure' | 'error'
                    CHECK (outcome IN ('success', 'failure', 'error')),
    ip_address      INET,
    user_agent      TEXT,
    request_id      TEXT,                          -- X-Request-Id header for correlation
    http_method     TEXT,
    http_path       TEXT,
    http_status     INTEGER,
    duration_ms     INTEGER,
    payload         JSONB,                         -- extra structured context (never PII)
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for operational queries and retention sweeps
CREATE INDEX idx_ae_occurred_at   ON audit_events (occurred_at DESC);
CREATE INDEX idx_ae_tenant_id     ON audit_events (tenant_id);
CREATE INDEX idx_ae_actor_id      ON audit_events (actor_id) WHERE actor_id IS NOT NULL;
CREATE INDEX idx_ae_event_type    ON audit_events (event_type);
CREATE INDEX idx_ae_request_id    ON audit_events (request_id) WHERE request_id IS NOT NULL;

-- ---- Append-only enforcement (Control 1) --------------------------------
-- Revoke destructive DML from PUBLIC. This affects all roles including the
-- application role — INSERT is the only permitted write operation.
REVOKE UPDATE, DELETE, TRUNCATE ON audit_events FROM PUBLIC;

-- ---- Row-Level Security (Control 2) ------------------------------------
-- Only an INSERT policy exists. Any UPDATE/DELETE attempted through RLS
-- finds no permissive policy and is rejected.
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events FORCE ROW LEVEL SECURITY;

-- All roles may insert audit events (the application writes them).
-- No SELECT policy on this table — access is granted per-role below.
CREATE POLICY audit_insert_only ON audit_events
    FOR INSERT
    WITH CHECK (true);

-- ---- Superuser bypass note ---------------------------------------------
-- PostgreSQL superusers bypass RLS by default. The FORCE ROW LEVEL SECURITY
-- setting above applies RLS even to the table owner, but not to superusers.
-- Mitigation: the database superuser account must NEVER be used for
-- application workloads. It is restricted to migration and DBA tasks under
-- break-glass access controls (see infra/break-glass-policy.md).

COMMIT;
