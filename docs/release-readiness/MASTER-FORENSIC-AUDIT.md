# HV + HOVIN — Master Forensic Audit (Phase 1)

**Date:** 2026-12-25
**Auditor/Executor:** OpenCode (read + local execution evidence)
**Scope:** Repository ` /Users/Moatazi/hotels-vendors-new`, branch `hovin/recovery-audit-20261222` @ `e43979fb4` (clean at audit start). Local staging runtime/DB inspected. Production/Neon/VPS/external services NOT accessed.
**Rule:** No claim marked VERIFIED without command/runtime evidence in this session or directly cited prior artifact.

## Evidence baseline (executed this session)

| Check | Result | Class |
|---|---|---|
| `npx prisma validate` | schema valid | VERIFIED |
| `npx tsc --noEmit` | exit 0 | VERIFIED |
| `npm run test:unit` | 10 files / 73 tests PASS | VERIFIED |
| `npm run test:solver` | 9 files / 71 tests PASS | VERIFIED |
| `cd mobile && npm test -- --run` | 13 files / 57 tests PASS | VERIFIED |
| CI-scoped lint (12 maintained tx-flow files) | PASS | VERIFIED |
| Full `npm run lint` | FAIL 880 problems (306 errors/574 warnings) after scratch-file removal | FAILED (repo-wide debt) |
| Local staging health `GET :3001/api/health` | ok/db ready/auth configured, `releaseId/sourceCommit null` | PARTIALLY VERIFIED (healthy but non-release identity) |
| `prisma migrate status` (local staging DB) | initially 1 pending (`20261224150000_accounts_payable`); after local `prisma migrate deploy` => up to date | VERIFIED (local fix applied) |
| Local staging DB post-fix | migrations=90 recorded; `Payable` table exists | VERIFIED |
| Production health public DNS | unresolved from this machine | NOT VERIFIED |
| `npm run test` (full root suite) | NOT RUN this session (prior evidence: 256 files/1346 PASS at b7cee2e31 stage; this session ran targeted suites) | NOT TESTED (this session) |
| Browser Playwright E2E | NOT RUN | NOT TESTED |
| Integration DB suite (`tests/integration`) | NOT RUN this session (prior 9 files/53 PASS on scratch DB) | NOT TESTED (this session) |

## Module findings (condensed)

### 1. Source/release integrity
- **Implemented:** GitHub Actions CI (`ci.yml`) runs prisma generate/db push, full npm test, isolated procurement integration, tx-flow lint, build, standalone smoke. `deploy-production.yml` is guarded (main only, same-SHA green CI + Browser E2E, `APPLY_AFTER_NEON_BACKUP`, SSH package activation, PM2 identity verification, health `sourceCommit/releaseId` match).
- **Broken/missing:** Branch 12 ahead of origin/main, no PR/merge evidence. Production identity unreachable/unverified. `docs/recovery/pending-tasks.json` is stale (Nov "verified" claims) and conflicts with current reality. Full lint fails (306 errors) though CI lint is scoped.
- **Risk:** High. Release can be blocked by lint debt if gate widened; stale pending-tasks manifest can mislead.

### 2. Database/schema/migrations
- **Implemented:** 191 Prisma models, 90 migrations, additive payable migration present (`20261224150000_accounts_payable`).
- **Broken before fix:** local staging DB missing Payable migration.
- **Fixed this session:** applied `prisma migrate deploy` to local staging DB; verified table exists and migration recorded. (Local only; no production migration.)
- **Remaining:** production migration state NOT VERIFIED. Prisma 6.19.3 config deprecation warnings (non-blocking).

### 3. Auth/RBAC/tenant isolation
- **Implemented (code):** Clerk-based auth (`getActor`/`getServerSession` patterns), tenant scoping in payables routes (`tenantId` from actor, hotelId constrained for HOTEL), role checks (`PAYABLE_READ_ROLES`), admin override via role. API routes generally follow actor+tenant pattern (128 v2 routes).
- **Not fully verified:** full RBAC matrix across all 128 routes not re-audited this session; browser role isolation not rerun. Prior evidence claims 10/10 Clerk browser acceptance at old SHA.
- **Risk:** High if any new route missed tenant scope; payables routes inspected look scoped.

### 4. Financial engines/AP/accounting
- **Implemented:** `lib/accounting/payables.ts`, `/api/v2/payables` GET/POST, `/api/v2/payables/[payableId]` PATCH, payable lifecycle tests (16 PASS in prior stage; file present). `lib/fintech/external-only.ts` boundary exists. Double-entry/audit/ledger modules exist.
- **Gap:** AP UI missing; invoice lines/partial matching/credit-note routes/PSP external not implemented (G-02b). Payables migration was unapplied on local staging (fixed). No end-to-end API smoke against running server after migration.
- **Risk:** Medium-high.

### 5. Procurement workflows
- **Implemented:** RFQ/quote/order/approval/GRN/variance routes and services exist; prior integration 53/53 and staging device evidence through order approval.
- **Not verified this session:** full workflow E2E, real delivery->GRN->invoice->funding on staging.
- **Risk:** Medium (code/test evidence exists; live E2E incomplete).

### 6. Mobile/HOVIN
- **Implemented:** Expo RN app in `mobile/` (not `mobile/hovin/`), 13 test files/57 tests PASS. EAS config present (`mobile/eas.json`, app.json). HOVIN workflows exist in source.
- **Broken/missing:** Android current-source build evidence absent; iOS ASC/TestFlight linking not confirmed; real-device offline GRN/recovery not verified; no Sentry in mobile.
- **Risk:** High for launch.

### 7. Integrations
- **Implemented (code):** ETA bridge routes/libs present; file-drop/webhook patterns; WhatsApp provider code path exists in env example.
- **Blocked/unverified:** ETA production credentials, real PSP, real funder sandbox, ERP/SAP/OPERA, Sentry DSN.
- **Risk:** External blockers.

### 8. Monitoring/logging
- **Implemented:** `@sentry/nextjs` dependency and `next.config.ts` withSentryConfig + `instrumentation.ts`; health endpoint reports DB/auth/release identity.
- **Missing:** DSN/env not evidenced, alert routing/support rota absent, mobile crash reporting absent.

### 9. Security
- **Positives:** tenant scoping in inspected routes, RBAC checks, idempotency patterns, external-funder boundary tests previously 13/13, no secrets printed.
- **Concerns:** full route audit not complete; full lint debt includes unsafe patterns in scripts/tests; `.env.local` contains mixed local config (gitignored) — must never be used as production source.

## Root-cause notes for critical blockers (initial)

- **PG-02:** Migration file existed but was never applied to local staging DB; staging was running against older schema. Fix: `prisma migrate deploy` against local staging DB. Production remains unapplied.
- **PG-01:** No merge/PR; deploy is intentionally guarded. Not a code defect; release-process blocker.
- **Lint debt:** historical repo-wide accumulation + tracked scratch scripts at root. CI uses scoped lint so it didn't block; full lint does fail.

## Next repair actions (execution order)

1. Keep local staging DB migrated (done). Smoke payable API against a controlled local test harness (not production/staging mutation beyond migration already applied).
2. Remove/fix tracked scratch lint offenders (done) and fix small safe lint issues in touched areas; do not churn unrelated 306 errors blindly.
3. Reconcile stale `docs/recovery/pending-tasks.json` / execution docs with actual state.
4. Run targeted integration tests relevant to payables/procurement/solver on isolated DB.
5. Produce master gap register and continue closing code-resolvable gaps (AP UI/ops gaps, docs, test harness, mobile build checks where possible).
