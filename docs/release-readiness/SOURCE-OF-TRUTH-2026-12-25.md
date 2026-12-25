# HV + HOVIN — Source of Truth Report (2026-12-25)

**Status:** VERIFIED (local inspection only). No production secrets read, no deployments, no migrations applied, no production data changed.

## 1) Actual repository / git source of truth

| Item | Evidence |
|---|---|
| Requested working directory | `/Users/Moatazi/hotels-vendors-new` — exists, is a git worktree. |
| Current working directory for this session | `/Users/Moatazi/.backups/hotels-vendors-new-preserved-archive-20261103` (different repo/worktree, detached HEAD `80252b0d5`, dirty marketing files) — **NOT the HV/HOVIN engineering source of truth**. |
| Canonical engineering workspace (verified) | `/Users/Moatazi/hotels-vendors-new` |
| Branch | `hovin/recovery-audit-20261222` |
| HEAD | `e43979fb4d1d51edd99936a71f639e4dd0b46b99` ("feat(founder): install founder-skill-codex at .agents/skills + HV/HOVIN commercial & production readiness assessment") |
| Working tree | clean (`git status` empty) |
| Remotes | `origin` + `platform` = `git@github.com:Moataz301179/hotels-vendors-platform.git` (same repo) |
| origin/main | `7831697b4c26b73cafed5b9cfaf61117fe4c646c` (2026-12-22 "chore(mobile): exclude local Pods checkout..." ) |
| Merge base | `7831697b4` = `origin/main` (ancestor of HEAD). |
| Ahead/behind | **12 ahead / 0 behind** `origin/main`. Not pushed as PR evidence in this session. |
| Other local worktrees (awareness only) | Multiple old Codex/audit worktrees exist under `/Users/Moatazi/.codex/worktrees/*` and `/Users/Moatazi/hv-bridge-worktrees/*`; some prunable. No uncommitted changes observed in canonical worktree. |

## 2) Recent commits on the inspected branch (latest first)

- `e43979fb4` feat(founder): install founder-skill-codex at .agents/skills + HV/HOVIN commercial & production readiness assessment
- `dfe14e6b2` docs(hovin): record pre-Astra stage completion (G-12b, unit-test config) in Astra handover
- `b7cee2e31` fix(budgetary/unit-tests): repair G-12b type-safe budgetary modules, bring under tsc, fix test:unit config
- `4c4c45572` feat(ap/solver/reporting): G-05 supplier performance, G-02 AP lifecycle, G-06 consolidated report, G-12 inheritance repair + Astra 6.3 handover
- `c6aedf4e5` feat(solver): department budget/commitment/approval briefs + HV-HOVIN integrated execution records
- `5febe0b45` docs(hovin): production deployment plan + final RC1 revalidation (evidence accuracy fixes)
- `b904649ab` docs(hovin): RC1 acceptance — mobile device acceptance evidence, PR summary, 13/13 boundary regression, Neon/Sentry status
- `c4b24afcf` docs(hovin): confirm build fingerprint parity at latest HEAD

Branch delta vs `origin/main`: 235 files changed, 10,250 insertions, 630 deletions (`git diff --stat origin/main...HEAD`).

## 3) Canonical app / architecture (verified by inspection)

- Web/API: Next.js App Router + TypeScript (`app/`, `app/api/v2/*` = 128 route handlers), Prisma/PostgreSQL (`prisma/schema.prisma`, 191 models), Redis/BullMQ dependencies present in repo, Clerk auth deps present.
- Mobile: Expo React Native app at `mobile/` (`mobile/package.json` = `hovin-mobile@1.0.0`, Expo 55 / RN 0.83.4 / Clerk Expo). No `mobile/hovin/` package in this worktree (prior summary referenced it; actual path is `mobile/`).
- DB migrations: 90 migration directories present under `prisma/migrations` + `migration_lock.toml`; latest is `20261224150000_accounts_payable`.
- CI/deploy workflows: `.github/workflows/ci.yml`, `browser-e2e.yml`, `deploy-production.yml` (manual `workflow_dispatch`, main-only, requires green CI + browser E2E + `APPLY_AFTER_NEON_BACKUP`, PM2/VPS SSH activation with release identity checks), `hovin-mobile.yml`, recovery/prune workflows.

## 4) Environments / runtime (no secrets exposed)

| Environment | Evidence | Status |
|---|---|---|
| Local env files present (names only) | `.env.example`, `.env.local` (14 keys), `.env.staging` (10 keys) — all gitignored | Present locally; contents not inspected beyond key names. `.env.local` must be treated as sensitive/untrusted for production decisions. |
| Local staging runtime (running now) | Ports listening: Postgres `127.0.0.1:55432`, Redis `127.0.0.1:6390`, Next server `*:3001` (PID 51804). | RUNNING (local) |
| Local staging health | `GET http://127.0.0.1:3001/api/health` => `{"ok":true,"database":"ready","authorization":"configured","releaseId":null,"sourceCommit":null,"scrapedMedia":false,...}` | VERIFIED healthy, but **release identity null** (not a release-built process). |
| Local staging DB (`hovin_staging`) | Prisma migrate status: 90 migrations found, **1 not applied: `20261224150000_accounts_payable`**. Direct SQL: `_prisma_migrations` count=89, `Payable` table does not exist. | **BLOCKED/MISMATCH (PG-02 confirmed).** |
| Production DB target | Not accessible. `.github/workflows/deploy-production.yml` references `secrets.PRODUCTION_DATABASE_URL` and requires confirmation string `APPLY_AFTER_NEON_BACKUP`; no production DB credentials used. | NOT VERIFIED. |
| Production web runtime | Public DNS for `hotels-vendors.com` / `www.hotels-vendors.com` did not resolve from this machine (`curl` Could not resolve host). Prior docs state PM2 github-c6d1ad… (2026-11-02, stale). | **NOT VERIFIED / UNREACHABLE from this environment.** |
| Deploy model | GitHub Actions `deploy-production.yml`: packages standalone release, uploads to VPS via SSH, activates PM2 process `hotels-vendors-production` on port 3008 behind protected start script, verifies `/api/health` sourceCommit/releaseId match. Requires owner confirmation and green CI/browser E2E. | VERIFIED by code inspection only (not executed). |

## 5) Verification commands executed now (local)

| Command | Result |
|---|---|
| `npx prisma validate` | PASS (`schema valid`) |
| `npx tsc --noEmit` | PASS (exit 0) |
| `npm run test:unit` | PASS — 10 files / 73 tests |
| `npm run test:solver` | PASS — 9 files / 71 tests |
| `npm run lint` | **FAIL** — 884 problems (309 errors, 575 warnings). Includes tracked scratch files `tmp-check-profiles.js` and `verify-screenshots.cjs` (lint errors) plus many repo-wide issues. |
| `cd mobile && npm test -- --run` | PASS — 13 files / 57 tests |
| `npx prisma migrate status` against local staging DB | **FAIL/BLOCKED for readiness** — pending `20261224150000_accounts_payable` |
| `curl http://127.0.0.1:3001/api/health` | PASS (local staging, release identity null) |
| `curl https://hotels-vendors.com/api/health` | NOT VERIFIED (DNS unresolved from this machine) |

## 6) Existing evidence / control docs

- Founder assessment: `docs/commercial/founder-assessment-2026-12-25/HV-HOVIN-FOUNDER-COMMERCIAL-ASSESSMENT-2026-12-25.md` (+ `cfo-report.md`, `scenario-numbers.json`).
- Execution control: `docs/execution/HV-HOVIN-MASTER-BACKLOG.md`, `HV-HOVIN-VERIFICATION-REGISTER.md`, `HV-HOVIN-DECISION-LOG.md`, `ASTRA-6.3-EXCELLENCE-HANDOVER.md`.
- HOVIN evidence: `docs/hovin/` (staging screenshots/results, TestFlight evidence, RC1 summary, production deployment plan).
- Recovery manifest: `docs/recovery/pending-tasks.json` exists but contains Nov/earlier "verified" states that are **stale relative to current branch/production reality** and must not be treated as current release truth without re-verification.
- Release-readiness folder: **did not exist** before this mandate; created now for this audit.

## 7) Immediate source-of-truth conclusions

- The founder assessment's repo/branch/HEAD claims matched at inspection time (`/Users/Moatazi/hotels-vendors-new`, `hovin/recovery-audit-20261222`, `e43979fb4`, clean).
- Local staging is running but **not migration-complete** (Payable missing) and has **null release identity**.
- Production identity is **not verifiable** from this environment.
- `tmp-check-profiles.js` and `verify-screenshots.cjs` are tracked root scratch files and contribute to lint failure; they need disposition (remove/move/ignore) under controlled change.
- No code changes were made before this SOT report. This file is the first artifact created under the mandate.
