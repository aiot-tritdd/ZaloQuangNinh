BEGIN;

-- ============================================================
-- ATTT Level 2 compliance: read-only audit role.
-- audit_reader has ONLY SELECT on audit_events — it cannot
-- insert, update, delete, truncate, or drop the table.
-- This role is used by:
--   - Internal security team for forensic queries
--   - SIEM/log aggregation agents
--   - External auditors during ATTT compliance reviews
--
-- To create a login credential that uses this role:
--   CREATE ROLE attt_auditor WITH LOGIN PASSWORD '...' IN ROLE audit_reader;
--   REVOKE CREATE ON SCHEMA public FROM attt_auditor;
-- Rotate the password after each audit engagement.
-- ============================================================

-- Create the role if it does not exist (idempotent).
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'audit_reader') THEN
        CREATE ROLE audit_reader NOLOGIN NOINHERIT;
    END IF;
END
$$;

-- Grant only SELECT; all other privileges are intentionally withheld.
GRANT USAGE  ON SCHEMA public      TO audit_reader;
GRANT SELECT ON TABLE audit_events TO audit_reader;

-- Ensure audit_reader can connect to the database (required for pg_connect).
-- This must be run against the specific database; adjust DB name in deployment.
-- GRANT CONNECT ON DATABASE <db_name> TO audit_reader;
-- (Uncomment and substitute the DB name at deploy time — cannot be parameterised
--  inside a transaction block in standard PostgreSQL.)

-- Explicitly deny all mutation privileges in case of future GRANT ALL errors.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON audit_events FROM audit_reader;

-- ---- WAL read access for pg_basebackup (separate role) -----------------
-- The WAL archival agent uses a dedicated replication role, not audit_reader.
-- See docs/operations/wal-archival-runbook.md for replication slot setup.

COMMIT;
