# Tham quan thông minh – Bảo tàng Quảng Ninh

Zalo Mini App for smart museum touring at Bảo tàng Quảng Ninh, built for VNPT Quảng Ninh (Bid 9.6, go-live T9/2026).

## Prerequisites

- Node.js ≥ 20
- npm ≥ 10

## Quick start (< 10 minutes)

```bash
# 1. Clone
git clone <repo-url>
cd bao-tang-quang-ninh

# 2. Install dependencies
npm ci

# 3. Configure backend environment
cp apps/backend/.env.example apps/backend/.env
# Edit apps/backend/.env — set DATABASE_URL, JWT_SECRET, etc.

# 4. Start backend API
npm run dev
# → http://localhost:3000

# 5. (Optional) Start Zalo Mini App dev server
npm run dev:mini
```

Health check: `curl http://localhost:3000/api/v1/health`

## Project structure

```
apps/
  backend/      Node.js + Express REST API (TypeScript)
  mini-app/     Zalo Mini App (ZMP SDK, JavaScript)
packages/       Shared types and utilities
docs/           Architecture, wireframes, security docs
scripts/        Dev-ops helpers (branch protection, migrations)
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start backend in watch mode |
| `npm run dev:mini` | Start Zalo Mini App dev server |
| `npm test` | Run all tests |
| `npm run lint` | ESLint check |
| `npm run format` | Prettier format (write) |
| `npm run format:check` | Prettier format (CI check) |
| `npm run typecheck` | TypeScript type check |
| `npm run build` | Production build (all workspaces) |

## Branching strategy

- `main` — always deployable; protected; requires PR + CI green + 1 review
- `feat/<ticket>-short-description` — feature branches per ticket
- `fix/<ticket>-short-description` — bug fix branches
- `chore/<ticket>-short-description` — tooling, deps, docs

Commit format: [Conventional Commits](https://www.conventionalcommits.org/) — `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.

## CI

GitHub Actions runs on every PR and push to `main`:

- **CI** (`ci.yml`) — lint, format check, typecheck, tests
- **Security** (`security.yml`) — npm audit, Snyk OSS scan, Trivy filesystem scan

## Architecture constraints

- Backend is Zalo-decoupled — can be redeployed as web/native without Zalo SDK
- All data on VNPT Cloud Vietnam (no AWS, no GCP)
- Security: ATTT Level 2 (TT 12/2022/TT-BTTTT)
- Personal data: Decree 13/2023/NĐ-CP compliant
- Heritage metadata: Dublin Core + LIDO + CIDOC-CRM

## Key docs

- `docs/README_schema.md` — database schema overview
- `docs/security/` — security architecture, threat model
- `docs/wireframes/` — UX wireframes
