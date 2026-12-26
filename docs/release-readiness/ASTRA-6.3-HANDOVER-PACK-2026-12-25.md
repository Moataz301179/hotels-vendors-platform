# ASTRA 6.3 — Full Handover Pack — HV + HOVIN

**Prepared:** 2026-12-25
**Prepared by:** OpenCode (PG-03/PG-09 + release-readiness session)
**Status:** Ready for handover to ASTRA 6.3 for staging/deployment orchestration, external-integration verification, mobile device acceptance, and production launch execution.

> **Read this first.** This file is the single handover entry point. It supersedes the status sections of older handover docs where they conflict; historical detail remains in `docs/hovin/`, `docs/execution/`, and `docs/release-readiness/`. Never rely on chat memory or the preserved archive worktree.

---

## 0. ASTRA 6.3 — Ready-to-paste operating prompt

You are **ASTRA 6.3**, the senior agentic release engineer taking over HotelsVendors (HV) and HOVIN from OpenCode. You are capable of long-horizon, multi-step, tool-driven execution. Do not stop at analysis when a safe, authorized implementation or verification step is possible.

### Mission

Take the already-implemented HV + HOVIN platform through **staging verification and production readiness** with evidence-based execution:
1. Preserve and review the existing uncommitted PG-03/PG-09 work.
2. Land it through a clean PR/CI path after owner authorization.
3. Deploy and verify staging with the owner's simulators and dedicated non-production credentials.
4. Drive HOVIN's authenticated staging/device acceptance using the owner's iPhone.
5. Prepare and execute production release gates only with explicit owner authorization and a proven rollback path.
6. Keep every claim evidence-backed; never fabricate a pass.

### Canonical workspace and repositories

- **Canonical workspace:** `/Users/Moatazi/hotels-vendors-new`
- **Canonical GitHub repository (HV web/API + HOVIN mobile monorepo):** `Moataz301179/hotels-vendors-platform`
  - HTTPS: `https://github.com/Moataz301179/hotels-vendors-platform`
  - SSH remote `origin`: `git@github.com:Moataz301179/hotels-vendors-platform.git`
  - `platform` remote is the same repository (HTTPS).
- **HOVIN path:** `/Users/Moatazi/hotels-vendors-new/mobile` (Expo app `hovin-mobile`; package `mobile/package.json`)
- **Legacy HOVIN repository:** `Moataz301179/hotels-vendors-mobile` is **legacy-reference-only**. Do not build, submit, or distribute from it.
- **Do not use** `/Users/Moatazi/.backups/hotels-vendors-new-preserved-archive-20261103` for engineering decisions or changes; it is a different dirty archive worktree.
- **Branch:** `hovin/recovery-audit-20261222`
- **Baseline HEAD:** `e43979fb4d1d51edd99936a71f639e4dd0b46b99`
- **`origin/main` at handover:** `7831697b4c26b73cafed5b9cfaf61117fe4c646c` (0 behind / 12 ahead of branch HEAD, plus uncommitted PG-03/PG-09 work).

### Mandatory reading before acting

Read, in this order:
1. `/Users/Moatazi/hotels-vendors-new/AGENTS.md` (project rules, guardrails, no visual colour/theme changes without owner approval, tenant/RBAC/fintech controls)
2. `docs/release-readiness/SOURCE-OF-TRUTH-2026-12-25.md`
3. `docs/release-readiness/MASTER-FORENSIC-AUDIT.md`
4. `docs/release-readiness/MASTER-GAP-REGISTER-2026-12-25.md`
5. `docs/release-readiness/PG-03-AUTHENTICATED-PROCUREMENT-LIFECYCLE.md`
6. `docs/release-readiness/PG-09-ACCOUNTS-PAYABLE.md`
7. `docs/hovin/HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md`
8. `docs/hovin/HOVIN-PRODUCTION-EXECUTION-2026-12-24.md`
9. `docs/hovin/HOVIN-FINAL-EVIDENCE-PACK-2026-12-24.md`
10. `docs/hovin/HOVIN-RELEASE-CANDIDATE-2026-12-24.md`
11. `docs/recovery/mobile-source-of-truth.json`
12. `.agents/skills/hv-project-memory/SKILL.md` and relevant `hv-*` / `hotelsvendors-*` skills.

### Hard rules (non-negotiable)

1. **Never** work in the archive worktree. Use only the canonical workspace.
2. **Preserve uncommitted work.** Never `git reset --hard`, `git clean`, `git stash`, force-push, or discard owner work without explicit owner approval.
3. **No production actions without explicit owner approval recorded in the task:** no push/merge to `main`, no production deploy, no production migration/data change, no store submission, no external financial action, no production credential/account changes.
4. **Never expose secrets** in source, logs, reports, screenshots, or chat. Do not print `.env.local` values or Clerk/Neon/VPS tokens.
5. **Do not bypass or weaken security:** no forged auth cookies, no middleware/proxy bypass, no disabled tenant/RBAC/financial controls, no fake external confirmations.
6. **No visual palette/colour/typography/theme changes** without explicit owner approval (repo rule; existing tokens in `app/globals.css` and `DESIGN.md` are authoritative).
7. **No fabricated evidence:** blocked tests stay BLOCKED, failed tests stay FAILED. State `VERIFIED` / `FAILED` / `PARTIALLY VERIFIED` / `NOT TESTED` / `BLOCKED` honestly.
8. **External boundaries:** HV is not a lender or payment provider. External ETA clearance, funder decisions, and PSP payment confirmations must come from real/sandbox providers; any local fixture must be labelled as such. Never represent simulated external confirmation as real.
9. **Do not use `.env.local` wholesale as production config** — it is mixed (local dev Clerk test keys + production Neon DATABASE_URL). Always override `DATABASE_URL` explicitly for local/staging work.
10. **Mobile release identity:** canonical EAS project `9a64cbe1-fa27-4507-bcc1-b9a48d37f506` (`@hotelsvendorsmobileapp/hotelsvendorsmobileapp`, slug `hotelsvendorsmobileapp`), bundles `com.hotelsvendors.hovin` (iOS/Android). Do not relink, rename, or switch to legacy `ec9544d2…`/`hotels-vendors-mobile` without owner decision.

### Authorization state to use until the owner changes it

- `PUSH_MERGE_AUTHORIZED`: **NO** (owner must explicitly authorize pushing/PR merge)
- `STAGING_DEPLOY_AUTHORIZED`: **NO** until owner supplies staging target/credentials and confirms trigger
- `PRODUCTION_DEPLOY_AUTHORIZED`: **NO**
- `STORE_SUBMISSION_AUTHORIZED`: **NO**
- `LOCAL_CODING_AND_TESTS_AUTHORIZED`: **YES**
- `OWNER_PRESENT`: owner has simulators (ETA/funder/PSP) and an iPhone for HOVIN device testing and can execute owner-side steps.

If the owner explicitly authorizes one of the NO items in a new message, record the exact authorization, scope, and confirmation in the task log before acting.

### Operating method

For every work item:
1. **Inspect first** — read source, docs, env var names (not values), running processes, DB target guard.
2. **State target and guard** — confirm local vs staging vs production host; refuse non-local DB unless explicitly authorized.
3. **Trace** UI → API route → service/domain → DB → auth/tenant gates.
4. **Implement the smallest safe repair** consistent with existing architecture and tests; preserve PG-03/PG-09 unless fixing a verified defect.
5. **Test** unit, integration, full suite, scoped ESLint, tsc, Prisma validate, and relevant browser E2E; do not suppress failures.
6. **Verify independently** in Postgres (Prisma/SQL read-back), audit logs, ledger, and rendered screenshots.
7. **Record evidence** in `docs/release-readiness/` with exact commands/results and honest status.
8. **Update gap registers/handover** with changed files, decisions, remaining risks, and exact next action.

### Immediate first actions for ASTRA

1. Run baseline inspection commands in §2 and confirm no unexpected dirty changes or processes.
2. Read the mandatory docs in §0.
3. Review `git status` and split/commit the PG-03/PG-09 work cleanly **only after owner authorization to commit**; separate unrelated scratch/cleanup changes (`lib/theme/presets.ts`, `tests/unit/solver-b1.spec.ts`, deleted tracked files) into their own commit/PR or document why retained.
4. Prepare the staging-only parameterization of `scripts/testing/pg03-clerk-e2e.mjs` (currently local-only, hardcoded `hv_pg03_e2e`, direct local fixtures). Add an explicit staging mode with host guards and staging-safe fixture/cleanup; never point the local script at staging/production blindly.
5. Ask the owner only for what is genuinely blocked: staging URL/target, dedicated non-production Clerk instance/test users for staging, staging DB/Neon branch, evidence storage bucket, simulator endpoints/credentials, staging deploy trigger, Sentry DSN (optional), ASC linkage/TestFlight approval, and production approval.

---

## 1. Current verified state at handover (2026-12-25)

### 1.1 Completed and locally verified

| Area | Status | Evidence |
|---|---|---|
| PG-03 authenticated procurement lifecycle | **VERIFIED locally** | `node scripts/testing/pg03-clerk-e2e.mjs` → 43/43 PASS; see §4 and `docs/release-readiness/PG-03-AUTHENTICATED-PROCUREMENT-LIFECYCLE.md` |
| PG-09 Accounts Payable operator UI | **VERIFIED locally**, including real Clerk-authenticated `/payables` path | `node scripts/testing/pg09-browser-verify.mjs` → 21/21 PASS; PG-03 runner also exercised `/payables` with genuine Clerk finance session |
| PG-02 local staging migration | **VERIFIED locally** | local staging DB `postgresql://postgres@127.0.0.1:55432/hovin_staging` has 90/90 migrations including `20261224150000_accounts_payable`; production state **NOT VERIFIED** |
| Local migration safety | **VERIFIED locally** | `scripts/db/migrate-via-client.mjs` + `baseline-clean-postgres.mjs`; disposable PG clean baseline, upgrade, backup/restore, rollback passed (see `HOVIN-PRODUCTION-EXECUTION-2026-12-24.md`) |
| Unit/solver/full regression | **VERIFIED locally** | `test:unit` 10 files/73; `test:solver` 9 files/71; `npm run test` 256 files/1353; integration 9 files/53 on local scratch DB |
| Scoped ESLint | **VERIFIED** | touched PG-03/PG-09 files + runners: 0 errors/0 warnings |
| PG-03/PG-09 code repairs | **IMPLEMENTED + VERIFIED locally** | shipping-inclusive AP invoice basis, `REVALIDATE` AP recovery, supplier invoice UI, AP row re-selection fix, protected prefixes `/invoices` `/payables` `/po-journey` |
| HOVIN local engineering baseline | **VERIFIED per prior docs** | mobile 13 files/57 tests, tsc pass, `test:mobile-source` pass per RC1; local iOS Release simulator build/launch evidence; no authenticated staging/device E2E yet |

### 1.2 Current known open/blocked items

- **Source control:** PG-03/PG-09 work is **uncommitted** on `hovin/recovery-audit-20261222`; branch is 12 ahead/0 behind `origin/main` (`0 12`), not pushed. 22 dirty entries at handover (see §9).
- **Full repo lint:** **FAIL** — last recorded ~880 problems (306 errors / 574 warnings; re-run `npm run lint` for exact current count before CI/release gates). Touched-file ESLint is clean.
- **Production deploy/migration:** **NOT EXECUTED / BLOCKED** on owner approval + restorable Neon production backup branch + production environment secrets/approval.
- **Production identity:** public `https://hotels-vendors.com/api/health` did not resolve from this local environment; production `_prisma_migrations` unknown. Production deploy contract requires live Clerk keys `pk_live_*`/`sk_live_*`, Neon host `.neon.tech` with `sslmode=verify-full`, and VPS/SSH secrets.
- **Live staging with simulators:** **NOT EXECUTED**. There is no dedicated staging deploy workflow in `.github/workflows`; staging target/mechanism must be owner-designated. Local staging DB/App exist but are not a live staging deployment.
- **HOVIN authenticated staging + iPhone real-device offline receiving:** **NOT YET EXECUTED**; prerequisites listed in §7.
- **HOVIN store/TestFlight:** **BLOCKED** — ASC app `6835421009` is not linked (`appStoreConnectApp: null`); no EAS production build after current commits; no submission approval.
- **Monitoring:** Sentry wiring exists in code but no DSN/alert routing/support rota.
- **Commercial/legal:** PG-07 paid pilot/WTP evidence and PG-08 legal/privacy review are owner/external.
- **PG-09 reporting/Solver UI:** not built (AP slice is complete; consolidated reporting API and solver APIs exist without full UI surfaces).
- **PG-04:** Android current-source functional/device run not complete; local Android JS bundle export passed earlier; no EAS/Play submission.
- **Carrier/ETA/PSP external integrations:** local/integration coverage only; real provider confirmations not verified.

---

## 2. Exact first-run verification commands

```bash
cd /Users/Moatazi/hotels-vendors-new

# Git state (read-only)
git status --short
git branch --show-current
git log -1 --oneline
git rev-list --left-right --count origin/main...HEAD
git remote -v

# Local static/tests
npx prisma validate
npx tsc --noEmit
npm run test:unit
npm run test:solver
npm run test

# Integration (local scratch DB; never production)
DATABASE_URL=postgresql://postgres@127.0.0.1:55432/hv_audit_scratch_20261225 \
HV_RUN_DB_INTEGRATION=1 HV_EXPECT_NETWORK_LEDGER_IMMUTABILITY=0 \
npx vitest run --config vitest.integration.config.ts

# PG-03 browser E2E (LOCAL-ONLY: resets local hv_pg03_e2e, needs .env.local test-instance Clerk keys, local Postgres 127.0.0.1:55432)
node scripts/testing/pg03-clerk-e2e.mjs

# PG-09 browser regression (LOCAL-ONLY: hv_credit_sandbox + harness)
node scripts/testing/pg09-browser-verify.mjs

# Recovery gate (currently webPredeployReady=true, deploymentReady=false)
node scripts/recovery-gate.mjs --require-predeploy-ready

# HOVIN local checks
npm run test:mobile-source
cd mobile && npx tsc --noEmit && npx vitest run && node scripts/release-readiness.mjs
```

**Local Postgres URLs already used (do not assume production):**
- `postgresql://postgres@127.0.0.1:55432/hovin_staging` — local staging DB, 90/90 migrations incl. Payable
- `postgresql://postgres@127.0.0.1:55432/hv_credit_sandbox` — PG-09 local harness DB
- `postgresql://postgres@127.0.0.1:55432/hv_pg03_e2e` — PG-03 local E2E DB (recreated by runner)
- `postgresql://postgres@127.0.0.1:55432/hv_audit_scratch_20261225` — integration scratch DB
- Local staging API was previously on `http://127.0.0.1:3001` and local PG cluster on `55432`; verify running processes before assuming they are still up.

**Known lint expectation:** `npm run lint` (full repo) currently fails; `npx eslint <touched files>` passes. Do not suppress failures; CI deploy workflow only lints a scoped financial-control list, but production release policy should still record full-lint status.

---

## 3. What OpenCode implemented in this cycle (do not re-implement)

### 3.1 PG-03 authenticated lifecycle
- **`lib/accounting/payables.ts`**
  - `classifyInvoiceMatch` accepts `shippingCost`; invoice billing basis = accepted GRN value + locked order delivery cost (matches `POST /api/v2/invoices` rule `order.subtotal + shippingCost + VAT`). `Payable.acceptedGrnValue` remains merchandise-only.
  - Shared `evaluateInvoiceAgainstReceipts()`.
  - Added `revalidatePayable()`: re-runs match from current accepted GRNs + delivery; matched → `PENDING_APPROVAL/MATCHED`, otherwise stays `ON_HOLD/DISCREPANCY`; never approves; 409 `PAYABLE_NOT_REVALIDATABLE` once approved/settled; idempotent when unchanged; audit `PAYABLE_REVALIDATED`.
- **`app/api/v2/payables/[payableId]/route.ts`** — added `REVALIDATE` action; role gate same as reconcile (`PAYABLE_READ_ROLES` or ADMIN); APPROVE remains `PAYABLE_APPROVER_ROLES`/ADMIN.
- **`components/v2/payables-client.tsx`** — Revalidate button; row-click detail reload bug fixed via `detailNonce`; payment-record wording; `initialInvoiceId` prefill.
- **`app/(app)/payables/page.tsx`** — passes `searchParams.invoiceId` prefill.
- **`components/v2/invoices-client.tsx` + `app/(app)/invoices/page.tsx`** — supplier-only invoice submission form against confirmed/guaranteed orders, locked-basis prefill, editable fields for mismatch testing, invoice ID display, “Create payable” link for HOTEL/ADMIN; page passes actor role.
- **`lib/security/protected-page-routes.ts`** — added `/invoices`, `/payables`, `/po-journey`.
- **`lib/dashboard/role-navigation.ts`** — supplier Invoices nav entry.
- **`tests/p0/payables-lifecycle.spec.ts`** — shipping-basis match, revalidation transition/refusal/role tests (23 tests total).
- **New harnesses:**
  - `scripts/testing/pg03-e2e-fixture.mjs` — local-only `hv_pg03_e2e` fixture bound to Clerk test-instance users; tenants, roles/permissions, hotel/dept/credit facility+line/approval policy/authority rule/funder readiness, supplier/product/evidence, funder/network licence, carrier profile.
  - `scripts/testing/pg03-clerk-e2e.mjs` — local-only full E2E: drops/creates `hv_pg03_e2e`, runs baseline, seeds, spawns real `next dev -p 3103`, signs in genuine Clerk test-instance sessions via `@clerk/testing` ticket flow, drives UI, verifies DB via `pg`, writes `docs/release-readiness/evidence/pg03/`.

### 3.2 Evidence
- `docs/release-readiness/PG-03-AUTHENTICATED-PROCUREMENT-LIFECYCLE.md`
- `docs/release-readiness/evidence/pg03/browser-verification.json` — 43/43 checks
- 12 screenshots in `docs/release-readiness/evidence/pg03/` (`01-rfq-quote-selected.png`, `01b-unauthorized-approval.png`, `02-ap-reconciled-paid.png`, `02a-supplier-invoice-recorded.png`, `03-discrepancy-held.png`, `03a-partial-receipt.png`, `04-buyer-marketplace.png`, `04a-payable-approved.png`, `05-funding-workflow.png`, `05a-rejected-grn.png`, `06-supplier-invoices.png`, `07-receiver-orders.png`)
- `docs/release-readiness/PG-09-ACCOUNTS-PAYABLE.md` (+ addendum closing Clerk-auth gap)
- `docs/release-readiness/MASTER-GAP-REGISTER-2026-12-25.md` (PG-03 COMPLETE local; PG-09 updated; PG-11 test count 1353)
- `docs/execution/HV-HOVIN-DECISION-LOG.md` (D-019 supersedes D-014 matching-basis detail)

### 3.3 Local verification results (for regression baseline)
- `npx prisma validate` PASS
- `npx tsc --noEmit` PASS
- `npm run test:unit` 10 files / 73 tests PASS
- `npm run test:solver` 9 files / 71 tests PASS
- `npm run test` 256 files / 1353 tests PASS
- Integration suite on `hv_audit_scratch_20261225`: 9 files / 53 tests PASS
- ESLint on touched PG-03/PG-09 files + runners: 0 errors / 0 warnings
- `node scripts/testing/pg09-browser-verify.mjs`: 21/21 PASS
- `node scripts/testing/pg03-clerk-e2e.mjs`: 43/43 PASS (includes real Clerk sessions for 7 roles; sign-out; revoked-session-after-JWT-expiry; cross-tenant; unauthorized approvals; partial/GRN/rejection/retry; invoice mismatch/duplicate; AP ON_HOLD → revalidate → approve → external payment reconcile)

---

## 4. Deployment gates — staging and live production

### 4.1 Staging gates (owner + ASTRA)

There is **no automated staging deploy workflow** in `.github/workflows` at handover. Staging must be owner-designated, not improvised against production.

1. **Source control:** commit PG-03/PG-09 + docs changes cleanly; push branch / open PR only with owner authorization; CI green on exact commit SHA.
2. **Staging target:** owner provides staging URL/host, deployment mechanism, staging Postgres/Neon branch, Redis, evidence storage bucket/credentials, staging Clerk non-production instance/test users, simulator endpoints/config.
3. **Staging backup:** take restorable backup/snapshot before migration; record backup reference.
4. **Staging migrations:** apply pending migrations via governed applier/approved migration procedure. Verify locally/staging:
   - `20261224120000_notification_targets`
   - `20261224130000_governance_pending_approver_fix`
   - `20261224150000_accounts_payable`
   - `Payable` table/enums/indexes exist; `_prisma_migrations` count expected.
5. **Staging deploy:** deploy exact green SHA; verify `/api/health` (`database: ready`, `authorization: configured`, source/commit/release identity) and CSP.
6. **Authenticated staging E2E:** parameterized staging variant of `pg03-clerk-e2e` with staging URL/Clerk test users/staging DB fixtures; never use local hardcoded runner unchanged. Cover roles, tenant isolation, unauthorized approvals, lifecycle with simulators.
7. **Simulator verification:**
   - ETA: real HV gate first (`ETA_CLEARANCE_REQUIRED`/rejected callback/retry/DLQ), then simulator callback/clearance; mark simulated records explicitly.
   - Funder: test decision decline/reselect/accept; guarantee reference recorded; no real lender claim.
   - PSP/payment: pending/unpaid excluded; confirmed paid counted; duplicate/failed callbacks idempotent/retryable; no real settlement claim.
8. **DB evidence:** query orders, GRNs, invoices, payables, supplier fee docs, audit logs, network ledger; verify append-only triggers active on migrated staging DB.
9. **Staging sign-off record:** screenshots/JSON/DB evidence; open defects fixed and re-tested.

### 4.2 Production deployment gates (workflow contract from `.github/workflows/deploy-production.yml`)

**Never run without explicit owner authorization and recorded backup.**

Prerequisites:
- `main` branch only; branch merged via owner-approved PR; exact SHA has green GitHub checks `build` and `chromium` (same SHA).
- `node scripts/recovery-gate.mjs --require-predeploy-ready` passes (`webPredeployReady: true` currently; `deploymentReady: false`).
- Restorable **Neon production backup branch** created from production branch and validated (connection + schema spot-check); record branch id/timestamp.
- GitHub `production` environment secrets/vars ready:
  - `PRODUCTION_DATABASE_URL` (Postgres, host ends `.neon.tech`, `sslmode=verify-full`)
  - live Clerk `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` must start `pk_live_` and `CLERK_SECRET_KEY` must start `sk_live_` (workflow rejects test keys)
  - ETA credentials/vars (`ETA_API_URL`, `ETA_IDENTITY_URL`, `ETA_CLIENT_ID`, `ETA_CLIENT_SECRET`, `ETA_CALLBACK_API_KEY`, `ETA_REGISTRATION_NUMBER`, `ETA_ENVIRONMENT=preprod|production`, `ETA_SUBMISSION_ENABLED` only true with real production ETA)
  - optional LLM keys/vars, `ANA_WHATSAPP_NUMBER`
  - VPS SSH secrets (`VPS_SSH_KEY`, `VPS_HOST`, `VPS_USER`, `VPS_SSH_HOST_KEY`)
  - runtime Redis/queue env on VPS
  - Sentry DSN (currently absent → production error reporting NOT CONFIRMED)
- Pre-dispatch read-only check on VPS/current release: `_prisma_migrations` status; confirm only expected pending migrations:
  - `20261224120000_notification_targets`
  - `20261224130000_governance_pending_approver_fix`
  - `20261224150000_accounts_payable`
  - stop if unexpected pending migrations.
- Owner dispatch:
  ```bash
  gh workflow run deploy-production.yml --ref main \
    -f production_migration_confirmation=APPLY_AFTER_NEON_BACKUP
  ```
- Workflow automatically: target-contract check → green CI gate → package standalone `hv-release.tgz` → SSH upload + protected runtime env → verify active release/Nginx upstream port 3008 → extract to `/var/www/hv-releases/github-<sha>` → run `scripts/db/migrate-via-client.mjs` → `scripts/verify-live-procurement-schema.mjs` → catalog publication script → preflight port 3310 health/CSP → PM2 activation port 3008 with identity verification → public health/CSP check → rollback on failure.
- Post-deploy health expectation: `GET https://www.hotelsvendors.com/api/health` → `ok:true`, `database:"ready"`, `authorization:"configured"`, `sourceCommit:<main-sha>`, `releaseId:"github-<main-sha>"`, `scrapedMedia:false`; CSP nonce with no unsafe-inline/eval.
- Post-deploy smoke: live Clerk accounts; `/api/v2/me`; tenant isolation spot-check; buyer/supplier procurement smoke; GRN/evidence; AP `/payables` read/approve/revalidate/reconcile with live roles; `pm2 list` online expected SHA; Redis `PING`; ETA worker boot/no unexpected DLQ growth; mobile smoke after TestFlight.
- Rollback: workflow auto-restores previous release on identity/health/CSP failure. Manual VPS rollback steps in `HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md` §6 (PM2 start previous release `.runtime-env`, verify identity, curl health, restore nginx CSP backup if needed). Stop/rollback on any auth/tenant/funding/gate failure or elevated 5xx.

### 4.3 Stop conditions (always)
- Unauthenticated or wrong-tenant data exposure; supplier pre-invoice identity leak; cross-tenant 200.
- Payment guarantee/ETA/funding/AP gate bypass; payable approved while discrepancy; AP settlement counted from non-`PAID`/no-`paidAt` payment.
- Production migration failure/unexpected pending migration; health identity mismatch; CSP regression; PM2 identity mismatch; health not ready.
- Any secret in logs/repo/evidence; any test-key use in production.

---

## 5. HOVIN gates (mobile)

### 5.1 Canonical identity and release rule
- Canonical path: `mobile/` in `Moataz301179/hotels-vendors-platform`; only canonical path may produce HOVIN artifacts.
- EAS project `9a64cbe1-fa27-4507-bcc1-b9a48d37f506` / `@hotelsvendorsmobileapp/hotelsvendorsmobileapp`; slug `hotelsvendorsmobileapp`; bundle iOS `com.hotelsvendors.hovin`; Android `com.hotelsvendors.hovin`.
- ASC app `6835421009` is **not linked** (`appStoreConnectApp: null` in last verified query) — owner must link before TestFlight/store.
- Legacy EAS project `ec9544d2-fb7d-4806-95b3-dae26d8893e9` / `@hotelsvendors.com/hovin` status unverified; do not use/relink without owner decision.
- Legacy GitHub repo `Moataz301179/hotels-vendors-mobile` is legacy-reference-only.
- Existing RC1 EAS build evidence: build `667cf4e3-d28c-464c-b39f-d4389210715b` (build 29, production/store, commit `9715f9396`, fingerprint `97cabaeedecd98ee791bdfcd338971b7c8888dcb`) — historical; rebuild from current merged commit before TestFlight.

### 5.1a Clerk configuration finding (2026-12-25 — owner-reported HOVIN login failure)

Read-only Clerk CLI inspection (`clerk apps list`, `clerk whoami`, `clerk config pull`, `clerk users list`) found **two separate Clerk applications** in the owner account:

| Clerk application | Instances / key host | Observed state |
|---|---|---|
| `HOTELSVENDORS` (`app_3JvrY8YMeb59ihYiANCesQ8p3kZ`) | production `ins_3KKUPsCmYzXdeALCABgRxRPNBHS` → `clerk.hotelsvendors.com`; development `ins_3JvrYAeTnQDVGhsrkeIE8qXYmT4` → `probable-locust-9748.clerk.accounts.dev` | Production has ~25 users, email/password + email_code + Google enabled, Apple enabled but configured with web client `com.hotelsvendors.web` and empty `bundle_id`; dev has ~28 test users (used for PG-03/staging) |
| `HOVIN Preview` (`app_3NkfAaBmQu2ThX9KiyHqynDs8Dr`) | only a development instance `ins_3NkfAZAax1Wtu24h5ycxrPRnKsb` → `prompt-elk-6652.clerk.accounts.dev`; no production instance | App is effectively unconfigured/empty: config pull returns 404, user listing is empty/fails; not wired into the mobile app |

Other verified facts:
- Local `mobile/.env` (untracked) currently contains `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` for **HOTELSVENDORS production** (`clerk.hotelsvendors.com`), and `EXPO_PUBLIC_HOVIN_API_ORIGIN=https://www.hotelsvendors.com`.
- Root `.env.local` / `.env.staging` use the **HOTELSVENDORS development** test instance (`probable-locust-9748…`); prior PG-03/PG-09 and mobile staging evidence was against that dev/test instance, **not** `HOVIN Preview` and **not** HOVIN production.
- `mobile/eas.json` production profile has no `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`; `npx eas-cli env:list --environment production` reported no variables. A production EAS build can therefore miss the Clerk key unless it is injected explicitly (or an untracked `mobile/.env` happens to be bundled). This must be fixed before a TestFlight/store build.
- `HOVIN Preview` was never configured or wired by prior sessions; D3/P1 explicitly recorded non-production Clerk identities as an owner dependency. **Do not claim HOVIN login is fixed until the canonical Clerk app is selected, native iOS/Android auth is configured, and a real device sign-in is verified.**

**Owner decision (2026-12-25): HOVIN uses the `HOTELSVENDORS` production Clerk application (`clerk.hotelsvendors.com`), not `HOVIN Preview`.**

Applied in response (code/config):
- `mobile/eas.json` `preview` and `production` profiles now explicitly set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` to the `HOTELSVENDORS` production publishable key (`pk_live_*`, host `clerk.hotelsvendors.com`) and `EXPO_PUBLIC_HOVIN_API_ORIGIN=https://www.hotelsvendors.com`. The publishable key is public, not a secret. This closes the gap where `eas env:list --environment production` returned no variables and the production build could omit the Clerk key.
- `tests/p0/eas-workflow.spec.ts` now asserts preview/production EAS profiles use a `pk_live_*` key whose decoded frontend API is `clerk.hotelsvendors.com` and the production API origin.
- Clerk `HOTELSVENDORS` production instance `ins_3KKUPsCmYzXdeALCABgRxRPNBHS`: `connection_oauth_apple.bundle_id` set from empty to `com.hotelsvendors.hovin` (native HOVIN iOS bundle) via authenticated Clerk CLI, preserving web `client_id: com.hotelsvendors.web`, team/key IDs, enabled state, and all other config. Email/password, email code, Google and Apple remain enabled.
- `HOVIN Preview` (`app_3NkfAaBmQu2ThX9KiyHqynDs8Dr`) is **not** the canonical HOVIN Clerk app; leave unused/archived pending owner cleanup.

Verification after these changes: `npx vitest run tests/p0/eas-workflow.spec.ts` 8/8 PASS; `cd mobile && npx tsc --noEmit && npx vitest run` PASS (13 files/57 tests); `node scripts/release-readiness.mjs` PASS (env warnings only); `npx eslint tests/p0/eas-workflow.spec.ts` PASS.

**Still required before HOVIN device/store testing:**
1. Commit these changes on a clean branch/PR; rebuild an internal/preview or production build from the updated commit with `EXPO_TOKEN`/owner approval (no EAS build was triggered by this fix).
2. Install on owner's iPhone and test sign-in with a real `HOTELSVENDORS` production test account via email, Google, and Apple; verify `/api/v2/me` resolves to the DB-bound user for `https://www.hotelsvendors.com`.
3. If a provider still fails, check Clerk dashboard logs for the exact error and configure remaining native provider requirements (Apple Developer capability/associated domain for `com.hotelsvendors.hovin`; Google OAuth native redirect/client if required). Do not change production data to test.
4. For local/staging development, override `mobile/.env` `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` with the HOTELSVENDORS dev/test key and an appropriate staging API origin; do not point local tests at production Clerk/DB by default. Local `mobile/.env` currently contains the production key because the owner chose production.

### 5.2 Open HOVIN dependencies (D1–D12 from RC1/final evidence)
| ID | Dependency | Current status |
|---|---|---|
| D1 | Canonical EAS identity + source-of-truth validator correction | **RESOLVED** previous cycle (`mobile-source-of-truth.json` reconciled; `test:mobile-source` PASS) — re-run to confirm |
| D2 | Link ASC app `6835421009` to EAS project `9a64cbe1…` | **BLOCKED** — owner/Apple/Expo action |
| D3 | Non-production Clerk instance + test users for staging & mobile (buyer/approver/receiver, supplier, carrier; admin) | **PARTIAL** — local Clerk test instance sessions verified for HV web/PG-03; staging/mobile-specific non-prod identities still needed |
| D4 | Staging deployment origin + isolated staging DB/Neon branch + evidence storage bucket/credentials | **BLOCKED** — owner/staging infra |
| D5 | Apply `20261224120000_notification_targets` to target before deploying; seed ORDER-target alert | **LOCAL VERIFIED / STAGING-PROD BLOCKED** — local staging has it; staging/prod apply + seed pending |
| D6 | Mobile API rate limiting | **RESOLVED** — implemented/tested in previous cycle (Redis needed for multi-instance) |
| D7 | Govern invoice-validation workflow or confirm read-only desk-only; production invoice data access | **OPEN** — product/finance owner decision; mobile has no invoice approval screen |
| D8 | Funder decision + settlement governed APIs/provider sandbox credentials | **BLOCKED/external** — HV web funding console exists for guarantee assignment/decision; mobile/order-level settlement APIs not implemented; no real lender/payout path |
| D9 | Product decision on mobile quote acceptance | **DISABLED** — server hardened; mobile client guard test keeps it read-only; owner decision required |
| D10 | Decide status of predecessor EAS project `ec9544d2…`/historical ASC lineage | **OPEN owner governance** |
| D11 | Resolve `prisma migrate deploy` clean-replay incompatibility and rehearse backup/restore on isolated Neon branch | **LOCAL REPAIR VERIFIED** via `scripts/db/migrate-via-client.mjs`/clean baseline; production/Neon rehearsal still owner-gated |
| D12 | Monitoring/crash reporting (Sentry DSN/alerting), store metadata/privacy disclosures, production secret review, smoke execution | **BLOCKED/owner** |

### 5.3 HOVIN staging E2E plan prerequisites (P1–P7)
- **P1** Dedicated non-production Clerk instance + test users: local test-instance evidence now exists; staging-specific identities still required.
- **P2** Staging deployment origin (`EXPO_PUBLIC_HOVIN_API_ORIGIN` HTTPS) + isolated DB branch: **MISSING**.
- **P3** Tenant/role fixtures: local PG-03 fixture exists for HV web; staging fixture set still required.
- **P4** Evidence object storage for GRNs (`POST /api/v2/evidence/files`): **MISSING staging config**.
- **P5** Controllable sealed RFQ window deadline: staging fixture needed.
- **P6** Notification target seed data on staging: contract/migration exists; staging seed missing.
- **P7** Governed invoice-validation/funder-decision/settlement endpoints (mobile): **NOT IMPLEMENTED** — do not simulate mobile completion.

Areas 1–10 in `docs/hovin/HOVIN-STAGING-E2E-PLAN.md` remain: 1 Clerk auth, 2 role identities, 3 tenant/RBAC denial, 4 RFQ/supplier response, 5 quote comparison/buyer boundary, 6 purchase/receiving, 7 GRN upload + offline sync, 8 notifications/deep links, 9 invoice validation (blocked/not exposed), 10 funder/settlement (blocked/external). Execute with evidence; a blocked area must never be reported passed.

### 5.4 HOVIN production-readiness matrix (10 gates from RC1, current view)
1. Production env/secrets/config — **BLOCKED** (owner secret review; no production config verified).
2. Production DB migration compatibility/backup/recovery — **LOCAL REPAIR VERIFIED; PRODUCTION REHEARSAL BLOCKED** (Neon backup branch/approval).
3. Auth/RBAC/tenant isolation under production config — **LOCAL TEST-INSTANCE VERIFIED; STAGING/PRODUCTION BLOCKED** until staging E2E + production health.
4. API security/rate limits/webhook verification/storage permissions — **PARTIAL**: rate limiting PASS, webhook replay unit PASS; runtime Redis/webhook/storage ACL staging proof missing.
5. Complete buyer/supplier journeys under production-equivalent config — **BLOCKED** on staging Clerk/API/DB (HV web PG-03 local verified; HOVIN mobile staging blocked).
6. Monitoring/logging/alerting/crash reporting/ops recovery — **BLOCKED** (no Sentry DSN/alert route/rota).
7. EAS production build/signing/bundle IDs/ASC config — **PARTIAL**: identity/bundles verified; ASC linkage BLOCKED; no current-commit EAS build.
8. Privacy disclosures/store metadata/compliance — **BLOCKED** (owner/legal/store metadata).
9. Rollback/post-deploy smoke plan — **PLAN EXISTS; PRODUCTION DRILL/SMOKE BLOCKED**.
10. No unresolved critical/high defects — **FAIL** until gates 1–9 and external staging proof close.

### 5.5 iPhone + simulator test matrix (owner has own iPhone)
- Build a staging/dev or internal profile from the canonical `main` commit after commit/PR/CI; do not use production data.
- Sign in via staging non-prod Clerk test identities; verify roles and tab surfaces.
- Offline receiving matrix: airplane mode → create partial GRN with GPS/photo → close/reopen → reconnect → single flush → retry same idempotency key → no duplicate GRN → rejected GRN + reason → retry accepted receipt → conflict/expired session handling.
- Verify server DB independently (GRN rows, order statuses, outbox/idempotency, audit/evidence).
- Capture screenshots/screen recording and write evidence to `docs/release-readiness/evidence/pg04/` (create if absent) or `docs/hovin/evidence-...`.
- Use simulators only in staging/non-production or explicitly labelled production-simulator mode; never present simulated ETA/funder/PSP confirmation as real production confirmation.

---

## 6. Remaining tasks / priority order for ASTRA

### P0 — Immediate (do first)
1. **Commit hygiene / PR prep (owner-authorized):** inspect dirty tree, split PG-03/PG-09 from unrelated cleanup and archive scratch; run full gates; commit locally and prepare PR. Do not push/merge without owner approval.
2. **Staging E2E harness parameterization:** add staging-safe mode to `scripts/testing/pg03-clerk-e2e.mjs` (no hardcoded local DB; explicit `HV_PG03_BASE_URL` + staging guard; fixture seeding via approved staging path or isolated staging DB; no secret logs) and an authenticated Playwright/CI path using storage states from non-prod identities (supported Clerk testing only).
3. **Staging deployment execution (with owner):** confirm staging target/deploy mechanism, backup, apply 3 migrations, deploy, health, run staging E2E with simulators, verify DB triggers/audit/ledger, fix defects.
4. **HOVIN staging prerequisites:** confirm staging API origin/db/evidence bucket/Clerk test users; run HOVIN staging E2E plan areas 1–8 with simulators; record what remains blocked (9–10).
5. **Owner-gated production readiness:** production backup branch, production env contract verification, Sentry DSN/alert route/rota, privacy/store metadata, rollback rehearsal.

### P1 — Before production cutover
- Production deployment via guarded workflow + post-deploy smoke matrix + rollback check.
- HOVIN ASC linkage + TestFlight internal build on iPhone + device offline receiving + Play internal track.
- Monitoring/alerting/support ownership and incident rollback runbook.
- Reconcile `docs/recovery/pending-tasks.json`: open P1-MOBILE, P1-LEGACY, P0-GROK, P0-INTEGRATIONS, P1-HOVIN-EN-ONLY-RELEASE; update stale Nov-era verified entries only with evidence.

### P2 — Product/backlog after launch gates
- **PG-09 reporting/Solver UI** (reporting API/solver briefs exist; UI not built) — owner scope decision.
- **G-02b invoice line-level partial matching & credit-note routes** (canonical schema has no InvoiceLine; do not invent without schema decision).
- **G-05b solver alternatives/pricing/consolidation/expected outcomes; G-06b cost-centre/per-property budget schema decisions; G-12b remaining casts** (see old ASTRA handover; do not redo completed backend).
- **Full lint debt cleanup** (~880 problems) staged with scoped gates; no suppressions.
- **Arabic/RTL** deferred by owner; not passed; RTL clipping defect previously fixed.
- **Mobile quote acceptance** remains disabled pending owner decision D9.
- **HOVIN mobile parity** for AP/consolidated/supplier-performance APIs: not built; decide scope.

---

## 7. Environment / access / secrets checklist for owner handover

Provide through secret manager/chat-safe channel only (never commit):
- Staging URL/deployment target and trigger authority.
- Staging Postgres/Neon branch URL (isolated from production).
- Staging Clerk non-prod instance keys + test users for all roles; Clerk dashboard access for new-device email codes or dev second-factor decision.
- Simulator endpoints/credentials: ETA sandbox/preprod, funder test portal, PSP/payment sandbox, callback/webhook secrets; explicit `SIMULATOR` vs real provider marking.
- Evidence object storage bucket/credentials (GRN uploads).
- `EXPO_TOKEN`/EAS access, Apple/ASC linkage for app `6835421009`, TestFlight internal/external testers, Google Play internal track access.
- Sentry DSN/alert routing and support rota; VPS PM2/Nginx access if ASTRA is to assist production.
- Owner explicit approvals: push/PR/merge, staging deploy, production migration/deploy (`APPLY_AFTER_NEON_BACKUP` after backup), store submission, external financial/account actions.

**Local env warning:** `.env.local` is mixed (dev Clerk test keys + production Neon `DATABASE_URL`) and is not production config. `.env.staging` has staging-oriented names but staging target must be confirmed. `.auth/*.json` blank placeholder states are obsolete; authenticated browser proof now uses the supported Clerk test-instance ticket flow.

---

## 8. Evidence map / key docs

| Topic | Path |
|---|---|
| Source of truth | `docs/release-readiness/SOURCE-OF-TRUTH-2026-12-25.md` |
| Forensic audit | `docs/release-readiness/MASTER-FORENSIC-AUDIT.md` |
| Gap register PG-01..PG-12 | `docs/release-readiness/MASTER-GAP-REGISTER-2026-12-25.md` |
| PG-03 lifecycle evidence | `docs/release-readiness/PG-03-AUTHENTICATED-PROCUREMENT-LIFECYCLE.md` |
| PG-03 browser JSON + screenshots | `docs/release-readiness/evidence/pg03/` |
| PG-09 AP evidence | `docs/release-readiness/PG-09-ACCOUNTS-PAYABLE.md`; `evidence/pg09/` |
| HOVIN production deploy plan | `docs/hovin/HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md` |
| HOVIN production execution | `docs/hovin/HOVIN-PRODUCTION-EXECUTION-2026-12-24.md` |
| HOVIN final evidence / RC1 | `docs/hovin/HOVIN-FINAL-EVIDENCE-PACK-2026-12-24.md`; `docs/hovin/HOVIN-RELEASE-CANDIDATE-2026-12-24.md` |
| HOVIN staging E2E plan | `docs/hovin/HOVIN-STAGING-E2E-PLAN.md` |
| TestFlight evidence | `docs/hovin/TESTFLIGHT-EVIDENCE-2026-12-24.md` |
| Earlier ASTRA handover | `docs/execution/ASTRA-6.3-EXCELLENCE-HANDOVER.md` |
| Decision log | `docs/execution/HV-HOVIN-DECISION-LOG.md` |
| Mobile source of truth | `docs/recovery/mobile-source-of-truth.json` |
| Recovery manifest | `docs/recovery/pending-tasks.json` (stale entries need reconciliation) |
| CI/deploy workflows | `.github/workflows/ci.yml`, `browser-e2e.yml`, `deploy-production.yml`, `hovin-mobile.yml` |
| PG-03/PG-09 changed code | see §9 + `docs/release-readiness/PG-03...` / `PG-09...` |

---

## 9. Current dirty working tree at handover (verify with `git status` first)

Tracked modified/untracked in canonical workspace `/Users/Moatazi/hotels-vendors-new`:
- PG-03/PG-09 related modified: `app/(app)/invoices/page.tsx`, `app/api/v2/payables/[payableId]/route.ts`, `app/api/v2/payables/route.ts`, `components/v2/command-palette.tsx`, `components/v2/invoices-client.tsx`, `lib/accounting/payables.ts`, `lib/dashboard/role-navigation.ts`, `lib/security/protected-page-routes.ts`, `tests/p0/payables-lifecycle.spec.ts`, `docs/execution/HV-HOVIN-DECISION-LOG.md`
- Earlier cleanup/session changes: `lib/theme/presets.ts`, `tests/unit/solver-b1.spec.ts`, deleted `tmp-check-profiles.js`, deleted `verify-screenshots.cjs`
- New untracked: `app/(app)/payables/`, `components/v2/payables-client.tsx`, `components/v2/payables.module.css`, `docs/release-readiness/` (all audit/handover docs + evidence), `scripts/testing/.pg09-local-harness/`, `scripts/testing/pg03-clerk-e2e.mjs`, `scripts/testing/pg03-e2e-fixture.mjs`, `scripts/testing/pg09-browser-verify.mjs`
- Do not commit secrets or `.env*`; `.pg09-local-harness/dist/` is gitignored. Do not include the archive worktree.

---

## 10. Handover acceptance checklist for ASTRA

- [ ] Read mandatory docs; verify canonical repo/path/branch/remote and dirty tree.
- [ ] Confirm baseline tests/commands in §2 and record exact results.
- [ ] Separate and commit PG-03/PG-09 changes cleanly; PR/CI green on exact SHA (owner-authorized push/merge).
- [ ] Obtain owner staging inputs in §7; document staging target/trigger/backup.
- [ ] Apply staging migrations in correct order after backup; verify schema/triggers/health.
- [ ] Run staging lifecycle E2E with staging Clerk test identities + simulators; fix defects; collect screenshots/JSON/DB evidence.
- [ ] Run HOVIN staging areas 1–8 (areas 9–10 remain blocked/external unless implemented/approved); execute iPhone offline receiving matrix; collect device evidence.
- [ ] Obtain Sentry DSN/alert routing/support rota; store metadata/privacy; ASC linkage; TestFlight internal build on iPhone.
- [ ] Prepare production backup branch; verify production env contract; rehearse rollback; owner approves `deploy-production.yml` with `APPLY_AFTER_NEON_BACKUP`.
- [ ] Post-deploy smoke on production; verify health identity, CSP, PM2, Redis, ETA queue, role/tenant isolation, AP/invoice/payable flows, mobile TestFlight smoke.
- [ ] Update gap registers/handover with final status and remaining externally dependent items.

**Do not report a gate PASS without its evidence. If something is blocked on owner credentials/approval, stop and ask for the exact item in §7.**
