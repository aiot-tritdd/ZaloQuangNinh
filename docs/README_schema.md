# ZaloMuseum-QN — Database Schema

> Full design spec: [ZAL-8 plan](/ZAL/issues/ZAL-8#document-plan)
> Implementation issue: [ZAL-15](/ZAL/issues/ZAL-15)

## Overview

PostgreSQL 15 schema for ZaloMuseum-QN, a multi-tenant BLE-guided museum tour platform for Quảng Ninh Museum.

Migration tool: **golang-migrate** (`NNN_name.up.sql` convention).

## Running migrations

```bash
# Preferred runner (strict failure mode + ordered output)
./scripts/run-migrations.sh

# Apply all migrations in order (manual fallback)
for f in docs/migrations/*.up.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done

# Or with golang-migrate
migrate -path docs/migrations -database "$DATABASE_URL" up
```

## Tables (13)

| # | Table | Purpose |
|---|-------|---------|
| 1 | `tenants` | Multi-tenant namespace |
| 2 | `collections` | LIDO E78 Curated Holding groups |
| 3 | `artifacts` | Core artifact with 15 Dublin Core columns + LIDO/CIDOC-CRM JSONB |
| 4 | `artifact_translations` | Per-locale rows (vi, en, zh, fr, ko) with auto-updated `tsvector` |
| 5 | `artifact_media` | Images, audio, video, 3D, AR assets |
| 6 | `exhibitions` | Curated tour definitions |
| 7 | `exhibition_stops` | Ordered artifact stops linked to beacons |
| 8 | `beacon_devices` | BLE iBeacon inventory (UUID/major/minor) |
| 9 | `visitors` | Personal data with `pd_` prefix per Decree 13/2023 |
| 10 | `personal_data_consent_log` | Append-only consent audit trail (DELETE/UPDATE revoked) |
| 11 | `visit_sessions` | Per-visit analytics sessions |
| 12 | `beacon_events` | BLE proximity events — monthly range partitions |
| 13 | `tour_interactions` | Visitor actions — monthly range partitions |

## Key Design Decisions

### Multi-tenancy via RLS

Every tenant-scoped table has Row-Level Security enabled. The application must set the GUC before any query:

```sql
SET app.tenant_id = '<tenant-uuid>';
SELECT * FROM artifacts;  -- returns only that tenant's rows
```

### Dublin Core compliance

`artifacts` carries all 15 Dublin Core elements as first-class columns (`dc_title` … `dc_rights`) alongside `lido_data JSONB` and `cidoc_crm_data JSONB` for richer heritage metadata.

### Full-text search

`artifact_translations.search_vec` is a `TSVECTOR` column updated by a trigger (`trg_artifact_translations_search_vec`) that combines `title`, `description`, and `provenance` with `unaccent()` for diacritic-insensitive Vietnamese search.

### Monthly partitioning

`beacon_events` and `tour_interactions` use `PARTITION BY RANGE (occurred_at)` with pre-created monthly child tables for 2025–2026.

### Personal data (Decree 13/2023)

All personal data fields in `visitors` carry the `pd_` prefix. The `personal_data_consent_log` table is append-only: `REVOKE DELETE, UPDATE ON personal_data_consent_log FROM PUBLIC` is applied in migration 011.

## ERD

The full DBML source is at `docs/migrations/schema.dbml`. Import it at [dbdiagram.io](https://dbdiagram.io) to render the visual ERD.

## Seed data

`999_seed_tenant.up.sql` inserts:
- Tenant: `quangninh_museum` (Bảo tàng Quảng Ninh)
- 1 collection: Cổ vật lịch sử
- 3 sample artifacts: Trống đồng Đông Sơn, Bình gốm men ngọc thời Trần, Bia đá chùa Quỳnh Lâm
