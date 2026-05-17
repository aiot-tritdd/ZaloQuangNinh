# Patch Management SLA

Effective date: 2026-05-17
Owner: CTO + QA & Security

## Severity targets
- Critical: workaround <= 24h, permanent fix <= 5 business days.
- High: fix <= 10 business days.
- Moderate: fix in next planned sprint or documented risk acceptance with expiry.
- Low: backlog with review date and owner.

## Workflow
1. Detect: scanner/advisory/manual report.
2. Assess: exploitability, blast radius, affected systems.
3. Decide: patch now, mitigate temporarily, or risk accept with expiry.
4. Implement: code/config/dependency update.
5. Verify: regression tests + security checks in CI.
6. Document: decision, owner, due date, residual risk.

## Non-negotiable controls
- No unresolved critical vulnerabilities at go-live.
- No unresolved high vulnerabilities in authn/authz, injection, or sensitive data exposure classes.
- Every security fix must include a regression test.
