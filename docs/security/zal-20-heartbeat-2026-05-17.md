# ZAL-20 QA & Security Verification Evidence (2026-05-17)

## Exact Steps Run
1. `npm test --workspace=apps/backend`
2. `npm run typecheck --workspace=apps/backend`
3. `npm audit --audit-level=critical`
4. `npm audit --json`
5. Source verification for acceptance criteria:
   - searched for `/account/data-export` and `/account/delete`
   - reviewed `apps/backend/src` auth/session/audit code
   - reviewed `.github/workflows/security.yml`
   - searched docs for privacy notice and incident response runbook

## Expected vs Actual

### A) CI security checks
- Expected: critical security gates configured and enforceable
- Actual: `security.yml` exists with npm audit + Snyk + Trivy critical gates. Local critical audit passes.
- Result: PASS (local verification), remote GitHub enforcement pending repository settings.

### B) AuthN/AuthZ controls
- Expected: MFA for staff, lockout, RBAC, session policies
- Actual: implemented and tested in backend (`auth/service.ts`, `auth/middleware.ts`, `tests/auth.test.ts`).
- Result: PASS

### C) Data subject rights endpoints
- Expected: `GET /account/data-export` and `DELETE /account/delete` with tests
- Actual: no `/account` routes found in backend source/tests.
- Result: FAIL (release blocker)

### D) ATTT Level 2 audit logging requirements
- Expected: append-only PostgreSQL audit table for auth/admin events, WAL archival (12 months), read-only audit role
- Actual: request audit middleware writes JSON lines/stdout; no code/migration evidence of dedicated PostgreSQL audit table + WAL archival/runbooked retention + DB read-only audit role for operational logs.
- Result: PARTIAL/FAIL (release blocker)

### E) Privacy and incident response documentation
- Expected: privacy notice + incident response runbook + vulnerability disclosure policy + patch SLA
- Actual: created in this heartbeat:
  - `docs/security/privacy-notice.vi-en.md`
  - `docs/security/incident-response-runbook.md`
  - `docs/security/vulnerability-disclosure-policy.md`
  - `docs/security/patch-management-sla.md`
- Result: PASS (content present, pending CTO review)

## Security Findings (Open)

1) Missing data-subject rights API endpoints (OWASP API3 / API5 risk)
- Attack path: inability to execute lawful access/deletion requests increases legal/compliance risk and manual handling errors.
- Blast radius: all user PII subject-right requests.
- Concrete fix: implement `/api/v1/account/data-export` and `/api/v1/account/delete` with auth checks, confirmation semantics, and integration tests.
- Residual risk after fix: low-medium until legal UAT confirms decree workflow.

2) Incomplete ATTT L2 audit-operability controls
- Attack path: without immutable DB audit path + archival/retention controls, incident forensics and compliance evidence may be insufficient.
- Blast radius: all security investigations and external audits.
- Concrete fix: add PostgreSQL append-only audit event table + role restrictions + WAL archival configuration and restoration test evidence.
- Residual risk after fix: medium until infra-level backup/restore drill is executed.

## Local Verification Outputs
- `npm test --workspace=apps/backend`: PASS (16 tests)
- `npm run typecheck --workspace=apps/backend`: PASS
- `npm audit --audit-level=critical`: PASS
- `npm audit`: 2 moderate vulnerabilities (`@sentry/browser` via `zmp-sdk`) tracked via `.snyk` policy.
