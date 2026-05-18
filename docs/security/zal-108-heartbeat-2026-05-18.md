# ZAL-108 QA & Security Heartbeat Evidence (2026-05-18)

Issue: ZAL-108  
Scope this heartbeat: backend feature/security regression sweep, baseline load test, supply-chain audit snapshot.

## 1) QA regression execution (8 backend feature/security suites)

Command:
```bash
npm test --workspace=apps/backend
```

Expected:
- Core API feature paths and security controls pass with no regressions.

Actual:
- PASS: `tests/health.test.ts`
- PASS: `tests/auth.test.ts`
- PASS: `tests/account.test.ts`
- PASS: `tests/museum.test.ts`
- PASS: `tests/analytics.test.ts`
- PASS: `tests/payments.test.ts`
- PASS: `tests/security-baseline.test.ts`
- PASS: `tests/audit-pg.test.ts`
- Total: 8/8 suites, 41/41 tests passed.

Assessment:
- No backend regression detected in covered flows.

## 2) Load baseline (health endpoint)

Commands:
```bash
npm run build --workspace=apps/backend
PORT=4010 node apps/backend/dist/index.js
npx --yes autocannon -c 50 -d 20 http://127.0.0.1:4010/api/v1/health
```

Expected:
- Stable response under moderate concurrent load.

Actual:
- 14k requests / 20.19s
- Average latency: 73.33 ms
- p99 latency: 402 ms
- Throughput average: 678.7 req/s
- Max latency spike: 969 ms

Assessment:
- Baseline acceptable for a local non-production run.
- Max spike indicates need for staged environment load profile before go-live.

## 3) Supply-chain security audit

Commands:
```bash
npm audit --omit=dev --json
npm audit --workspace=apps/mini-app --omit=dev --json
```

Expected:
- No unresolved high/critical vulnerabilities; moderate findings triaged with owner and fix path.

Actual:
- 2 moderate vulnerabilities reported (same chain):
  - `GHSA-593m-55hh-j8gv` in `@sentry/browser` (< 7.119.1), transitively via `zmp-sdk`
  - Direct dependency exposure: `zmp-sdk`
- `npm audit` indicates fix path requires `zmp-sdk` update (`2.9.4` offered by audit resolver).

Vulnerability class:
- Supply-chain risk / vulnerable third-party SDK component (OWASP A06: Vulnerable and Outdated Components).

Attack path / PoC framing:
- If an exploitable prototype pollution gadget path is reachable in client runtime, attacker-controlled object payloads can alter object behavior in-app.

Blast radius:
- Mini-app runtime integrity risk on affected client flows that include vulnerable bundle path.

Concrete fix:
1. Pin `zmp-sdk` to a patched version that pulls `@sentry/browser >= 7.119.1`.
2. Re-run `npm audit --omit=dev --json` and capture clean report.
3. Add CI gate to fail on unresolved moderate+ in production dependencies for mini-app release branch.

Residual risk after fix:
- Low to moderate, depending on other transitive updates and SDK changelog impact.
- Requires regression check on QR scan, auth handoff, and payment entry points after SDK bump.

## 4) ATTT Level 2 / Decree 13 posture in this heartbeat

Verified evidence in repo:
- Audit persistence tests: `apps/backend/tests/audit-pg.test.ts`
- Auth/session controls: `apps/backend/tests/auth.test.ts`
- Security baseline checks: `apps/backend/tests/security-baseline.test.ts`
- Decree 13 privacy/control docs present under `docs/security/` and `docs/contracts/`.

Open compliance gap this heartbeat:
- No fresh UI/UAT evidence package for all 8 Mini App features (screenshots + expected/actual per flow) was produced in this run because no dedicated QA app session/credentials were provided in wake context.

Required next action:
- Execute guided UAT on QA environment with VNPT Quang Ninh stakeholders and capture per-feature artifacts.

## 5) Handoff-ready actions

1. Backend/Frontend owner: patch mini-app SDK dependency chain and attach post-fix audit output.
2. QA & Security: run full 8-feature UAT evidence capture in QA environment (screenshots + repro logs).
3. CTO: approve release gate that blocks go-live when unresolved moderate+ vulns remain in production deps.

