# WAL Archival & Audit Retention Runbook

**Owner:** Infrastructure / DBA  
**Compliance scope:** ATTT Level 2 (TT 12/2022/TT-BTTTT), Decree 13/2023/NĐ-CP  
**Retention target:** 12 months continuous WAL archive + 3-year cold backup  
**Review cadence:** Quarterly + after every incident

---

## 1. Why WAL Archival for Audit Evidence

PostgreSQL Write-Ahead Logging (WAL) records every committed write to the
database before it is applied to data files. When WAL is archived continuously:

- Every `INSERT` into `audit_events` is captured in the WAL stream.
- Point-in-time recovery (PITR) allows replaying the entire audit trail to any
  second within the retention window.
- Archived WAL segments are immutable binary files — an attacker who gains
  application-level access cannot delete WAL segments already shipped to the
  archive location.

Together with the SQL-level `REVOKE UPDATE, DELETE, TRUNCATE` on
`audit_events`, this satisfies the ATTT L2 requirement for tamper-evident,
durable audit storage.

---

## 2. PostgreSQL Server Configuration

Apply the following settings in `postgresql.conf` (or equivalent VNPT Cloud
managed-PostgreSQL parameter group):

```ini
# Enable WAL archiving
wal_level            = replica        # minimum for archiving; 'logical' also works
archive_mode         = on
archive_command      = '/usr/bin/pgbackrest --stanza=btqn archive-push %p'
archive_timeout      = 300            # force segment rotation every 5 minutes
                                      # ensures recent events are archived even at
                                      # low write volume

# Retention via replication slots (optional — pgBackRest manages retention)
# max_replication_slots = 3

# Checkpoint tuning for audit workload
checkpoint_completion_target = 0.9
wal_buffers              = 64MB
```

Restart PostgreSQL after changing `wal_level` or `archive_mode`.

---

## 3. pgBackRest Stanza Configuration

File: `/etc/pgbackrest/pgbackrest.conf`

```ini
[global]
repo1-path        = /mnt/vnpt-objectstorage/pgbackrest
repo1-retention-full = 4        # 4 full backups (quarterly = ~12 months)
repo1-retention-diff = 13       # weekly diffs between fulls
repo1-retention-archive = 12    # 12 months of WAL archive
repo1-retention-archive-type = time
repo1-cipher-type = aes-256-cbc
repo1-cipher-pass = ${PGBACKREST_CIPHER_PASS}   # injected from VNPT Vault

[btqn]
pg1-path          = /var/lib/postgresql/16/main
pg1-user          = postgres
log-level-console = info
log-level-file    = detail
log-path          = /var/log/pgbackrest
```

**Storage target:** VNPT Cloud Object Storage (S3-compatible). All data must
remain within VNPT Cloud Vietnam — no cross-border replication.

---

## 4. Initial Setup Procedure

```bash
# 1. Create the stanza
sudo -u postgres pgbackrest --stanza=btqn stanza-create

# 2. Take the initial full backup
sudo -u postgres pgbackrest --stanza=btqn --type=full backup

# 3. Verify archive is reachable
sudo -u postgres pgbackrest --stanza=btqn check

# 4. Confirm WAL is being archived (wait ~5 minutes for archive_timeout)
sudo -u postgres pgbackrest --stanza=btqn info
```

Expected output from `info`:

```
stanza: btqn
    status: ok
    cipher: aes-256-cbc
    db (current)
        wal archive min/max: 16-1/000000010000000000000001 ...
```

---

## 5. Scheduled Backup Jobs

```bash
# Full backup — first Sunday of each month at 01:00 VNT
0 18 1-7 * 0   postgres pgbackrest --stanza=btqn --type=full backup

# Differential backup — every Sunday except full-backup Sunday at 01:00 VNT
0 18 8-31 * 0  postgres pgbackrest --stanza=btqn --type=diff backup

# Optional: weekly audit_events row count to ops log
0 2 * * 1  postgres psql "$DATABASE_URL" -c \
  "SELECT date_trunc('week', occurred_at) AS week, count(*) \
   FROM audit_events WHERE occurred_at > NOW() - INTERVAL '4 weeks' \
   GROUP BY 1 ORDER BY 1;" >> /var/log/audit-event-counts.log
```

---

## 6. Verification Procedure (ATTT L2 Evidence)

Run this procedure quarterly and before each external audit:

### 6.1 Verify WAL archival is active

```sql
-- Must return 'on'; any other value is a compliance finding.
SHOW archive_mode;

-- Must contain a non-empty archive_command pointing to pgbackrest.
SHOW archive_command;

-- Check no WAL segments are failing to archive.
SELECT failed_count FROM pg_stat_archiver;
-- Expected: 0
```

### 6.2 Verify append-only privileges on audit_events

```sql
-- Must show NO update, delete, or truncate for any role.
SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_name = 'audit_events'
  AND privilege_type IN ('UPDATE', 'DELETE', 'TRUNCATE');
-- Expected: 0 rows

-- Must show the insert policy and NO update/delete policies.
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'audit_events';
-- Expected: one row, cmd = 'INSERT'
```

### 6.3 Verify audit_reader role constraints

```sql
-- Show all privileges granted to audit_reader on audit_events.
SELECT privilege_type
FROM information_schema.role_table_grants
WHERE table_name = 'audit_events'
  AND grantee = 'audit_reader';
-- Expected: exactly one row — privilege_type = 'SELECT'
```

### 6.4 PITR restore drill (run in staging environment)

```bash
# Restore to a point 1 hour ago on a clone instance
RESTORE_TIME=$(date -u -d '1 hour ago' '+%Y-%m-%d %H:%M:%S')

pgbackrest --stanza=btqn --type=time \
  --target="$RESTORE_TIME" \
  --target-action=promote \
  restore

# After restore, verify audit_events row count is plausible
psql "$CLONE_DATABASE_URL" -c \
  "SELECT COUNT(*) FROM audit_events WHERE occurred_at <= '$RESTORE_TIME';"
```

Record the output in the quarterly compliance report.

### 6.5 Retention window proof

```bash
# Show oldest archived WAL segment — must be within 12 months.
pgbackrest --stanza=btqn info --output=json \
  | jq '.[] | .archive[] | .min'
```

---

## 7. Incident Response — Audit Log Integrity Suspected

1. **Do not restart PostgreSQL** — preserve pg_stat_archiver state.
2. Run Section 6.1–6.3 verification immediately and capture output.
3. If `failed_count > 0` in `pg_stat_archiver`: check archive destination
   availability; retry with `SELECT pg_switch_wal()`.
4. Escalate to CISO if any UPDATE or DELETE row is found in `audit_events`
   via WAL replay — this indicates a privilege escalation incident.
5. Follow `docs/security/incident-response-runbook.md`.

---

## 8. Compliance Mapping

| Control | Requirement | Implementation |
|---|---|---|
| Audit log integrity | ATTT L2 §4.3 — immutable audit storage | REVOKE UPDATE/DELETE + RLS |
| Retention | ATTT L2 §4.3 — 12-month minimum | `repo1-retention-archive = 12` |
| Access control | ATTT L2 §5.2 — least privilege for audit access | `audit_reader` role (SELECT only) |
| Encryption at rest | ATTT L2 §6.1 — data at rest encryption | pgBackRest `aes-256-cbc` |
| PITR capability | Decree 13/2023 — data recovery | Continuous WAL + full/diff backups |

---

*Last updated: 2026-05-17. Next review: 2026-08-17.*
