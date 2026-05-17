# ZAL-20 QA & Security Heartbeat Evidence (2026-05-16)

## Scope Checked
- Backend API surface: `/api/v1/health`, `/api/v1/payments/purchase`, `/api/v1/payments/webhooks/*`
- CI security controls for dependency and filesystem vulnerability scanning
- ATTT Level 2 / OWASP API baseline controls present in repository

## Actions Performed
1. Installed workspace dependencies and generated root `package-lock.json` to enable deterministic security scans.
2. Added CI pipeline at `.github/workflows/security.yml` with:
- `npm audit --audit-level=critical` gate
- Snyk critical gate (requires `SNYK_TOKEN` secret)
- Trivy filesystem critical gate
3. Executed backend test and typecheck.
4. Executed npm audit locally.

## QA Evidence
- `npm run typecheck --workspace=apps/backend`: PASS
- `npm test --workspace=apps/backend`: FAIL
- Failure observed in `tests/payments.test.ts` with `TypeError: mime.getType is not a function` during `.send(payload)`

## Security Findings

### 1) Missing required controls (ATTT L2 gap)
- Class: Missing security controls / broken access control posture
- Attack path: current API has no staff auth, MFA, lockout, or session policy enforcement paths; any future admin endpoint would be high-risk if merged on this baseline.
- Blast radius: all privileged operations not yet implemented/guarded; cannot meet go-live ATTT Level 2 gate.
- Concrete fix:
- Implement auth module with RBAC roles (`visitor`, `staff`, `content-admin`, `system-admin`)
- Add TOTP MFA for staff accounts
- Enforce account lockout policy (5 failed attempts, 15 min lock)
- Enforce 8h hard timeout for staff sessions, 1h+7d token model for visitors
- Residual risk after fix: medium until penetration/UAT verifies bypass resistance and replay protections.
- Regression tests required: authn/authz integration tests for every protected route + lockout and timeout tests.

### 2) Supply-chain vulnerability exposure in mini-app dependency tree
- Class: Vulnerable and outdated components (OWASP A06 / API8:2023)
- Evidence: `npm audit` reports 2 moderate vulnerabilities (`@sentry/browser` via `zmp-sdk`).
- Attack path: vulnerable SDK components can expose client-side data integrity risk depending on exploit preconditions.
- Blast radius: mini-app runtime clients.
- Concrete fix:
- Upgrade/replace `zmp-sdk` to a non-vulnerable chain after compatibility validation.
- Add explicit SLA for dependency remediation and version pin policy.
- Residual risk after fix: low-medium due to upstream transitive dependency churn.
- Regression tests required: mini-app smoke/E2E and SDK integration sanity checks.

### 3) CI security gate newly added but not yet validated in remote runner
- Class: Security misconfiguration if secrets absent
- Attack path: if `SNYK_TOKEN` is missing in CI, Snyk stage will fail and block merge; if maintainers bypass checks, vulnerabilities may ship.
- Blast radius: entire release pipeline.
- Concrete fix:
- Set repository secret `SNYK_TOKEN` and enforce branch protection requiring `Security Pipeline` workflow.
- Residual risk after fix: low.
- Regression tests required: open a PR and confirm all 3 jobs execute with expected fail/pass semantics.

## Compliance Status vs ZAL-20 Acceptance Criteria
- CI security checks green: PARTIAL (workflow added; remote validation pending)
- MFA working: FAIL (not implemented)
- Audit log capturing required events: FAIL (not implemented)
- Data export/deletion endpoints tested: FAIL (endpoints absent)
- Privacy notice reviewed: NOT EVIDENCED in repo heartbeat
- Incident response runbook complete: NOT EVIDENCED in repo heartbeat

## Recommended Immediate Next Actions
1. Backend engineer fixes `mime`/supertest dependency mismatch so API regression suite is reliable.
2. Backend + CTO implement auth/session/audit/data-rights controls as priority blockers for ATTT Level 2.
3. CTO configures branch protection + `SNYK_TOKEN`, then run one proving PR to validate security gates.
