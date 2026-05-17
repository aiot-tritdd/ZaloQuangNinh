# Incident Response Runbook (ATTT Level 2 Baseline)

Effective date: 2026-05-17
Owner: QA & Security

## 1. Detection
- Trigger sources: API error spikes, suspicious auth attempts, SIEM alerts, dependency advisories, user reports.
- Open incident ticket with severity (`critical`, `high`, `medium`, `low`) and timestamp.

## 2. Triage
- Identify impacted assets: Mini App, backend API, payment webhook, admin routes, database.
- Classify likely attack type (OWASP Top 10 / OWASP API Top 10).
- Assign incident commander (CTO delegate) and recorder (QA/Security).

## 3. Containment
- Short-term: isolate affected route/service, revoke tokens/keys if needed, enforce temporary blocks/rate limits.
- Preserve evidence: request IDs, logs, hashes of impacted artifacts, deployment metadata.

## 4. Eradication
- Remove root cause (code fix, config hardening, dependency patch, key rotation).
- Verify no persistence mechanism remains.

## 5. Recovery
- Restore services gradually with monitored checkpoints.
- Validate critical user journeys and security tests before full traffic restoration.

## 6. Communication and reporting
- Internal notification: CTO immediately for `high`/`critical`.
- External notification: follow legal and contractual obligations (including Decree 13/2023 where applicable).
- Keep vulnerability details in controlled channels until remediation is deployed.

## 7. Post-incident review
- Complete RCA within 5 business days for `high`/`critical`.
- Record blast radius, time-to-detect, time-to-contain, time-to-recover.
- Create mandatory regression tests for the exploited weakness class.

## 8. Evidence checklist
- Incident timeline with exact UTC+7 timestamps.
- Affected endpoints/services and data classes.
- Log excerpts sanitized (no secrets, no raw PII).
- Fix commits and verification results.
