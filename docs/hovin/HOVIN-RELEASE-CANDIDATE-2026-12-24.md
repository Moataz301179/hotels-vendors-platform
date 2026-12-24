# HOVIN — Release-Candidate & Production-Readiness Report — 2026-12-24

> **Later execution addendum:** see `HOVIN-PRODUCTION-EXECUTION-2026-12-24.md`. The PostgreSQL migration-compatibility blocker (matrix item 2) is now repaired and verified locally (clean baseline + upgrade + backup/restore + rollback on disposable PostgreSQL), the governance onboarding trigger defect is fixed via migration `20261224130000_governance_pending_approver_fix`, and the Arabic/RTL `PO-1042` clipping defect is fixed and verified on the iOS Release simulator. Remaining production gate blockers are owner-controlled staging/EAS/store inputs listed there. This report's tables are the earlier snapshot.

**Repository:** `/Users/Moatazi/hotels-vendors-new`
**Branch:** `hovin/recovery-audit-20261222`
**HEAD:** `2dff75eec87c3446d90403d55ef0735327c9fe61` (no commit, no push)
**Working tree:** preserved; 86 status entries (was 70 at phase start). No reset, clean, overwrite, branch switch, or competing worktree.
**Backup/recovery references captured before edits:**
`/private/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/opencode/hovin-head-before-20261224.txt`,
`hovin-status-before-20261224.txt`, `hovin-worktree-before-20261224.patch` (plus prior `hovin-baseline-20261222/` and `hovin-workflow-snapshot-20261224/`).
**Authorities honoured:** no deploy, no push/commit, no EAS identity change, no Clerk dashboard change, no production DB/data/config change, no store submission, no mobile quote-acceptance enablement, no invented credentials.

---

## 1. Completed actions and evidence

### 1.1 EAS identity / source-of-truth reconciliation — DONE

| Item | Detail |
|---|---|
| Change | `docs/recovery/mobile-source-of-truth.json`: `expoSlug` → `hotelsvendorsmobileapp`, added `easOwner: "hotelsvendorsmobileapp"`, `easProjectId: "9a64cbe1-fa27-4507-bcc1-b9a48d37f506"`, `reconciledAt`. `scripts/recovery/validate-mobile-source-of-truth.mjs`: now verifies slug, owner and projectId against `mobile/app.json`. |
| Command | `npm run test:mobile-source` |
| Result | **PASS, exit 0** — `mobile-source-of-truth: canonical mobile (com.hotelsvendors.hovin / com.hotelsvendors.hovin)` |
| Command | `cd mobile && CI=1 npx eas-cli project:info --non-interactive` |
| Result | **PASS, exit 0** — `fullName @hotelsvendorsmobileapp/hotelsvendorsmobileapp`, `ID 9a64cbe1-fa27-4507-bcc1-b9a48d37f506` |
| Environment | local macOS, Expo CLI session (no credential modified) |
| Limitation | Identity now consistent everywhere; App Store Connect linkage still absent (next). |

### 1.2 App Store Connect linkage — VERIFIED ABSENT (BLOCKED)

Read-only Expo GraphQL query (`https://api.expo.dev/graphql`, header `expo-session` from the local Expo CLI state, no token printed):

```graphql
query { app { byId(appId: "9a64cbe1-fa27-4507-bcc1-b9a48d37f506") { id fullName slug appStoreConnectApp { id } } } }
```

**Result: HTTP 200** — `{"id":"9a64cbe1-…","fullName":"@hotelsvendorsmobileapp/hotelsvendorsmobileapp","slug":"hotelsvendorsmobileapp","appStoreConnectApp":null}`.

**Finding:** ASC app `6835421009` is **not linked** to the canonical EAS project (`appStoreConnectApp: null`). `mobile/eas.json` still carries the historical `ascAppId: "6835421009"` and was **not edited**.

**Exact missing dependency:** owner (or an Expo/Apple account with App Store Connect access) must link app `6835421009` to EAS project `9a64cbe1…` in the Expo dashboard / App Store Connect. No store submission is safe before that.

### 1.3 Non-production Clerk accounts — BLOCKED

- `mobile/scripts/release-readiness.mjs` run from `mobile/`: `warn EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY not set` in this shell.
- `.env.local` contains only one set of keys (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`) alongside the production Neon database; there is no isolated staging Clerk instance or test-user set in the repository.
- **Exact missing dependency:** owner-provisioned non-production Clerk application (publishable + secret keys) and isolated test users for buyer/supplier/carrier roles. Credentials must not be fabricated.

### 1.4 Non-production backend, database and evidence storage — BLOCKED

- `.env.local` `DATABASE_URL` host is `ep-rough-sea-b5bluya4.c-7.us-east-2.aws.neon.tech` (production); no `STAGING_*` variables, no staging API origin, no evidence bucket/storage credential (`BLOB_READ_WRITE_TOKEN` unset in shell).
- No staging deployment was created or modified.
- **Exact missing dependency:** owner-approved staging deployment origin, isolated Neon branch/database URL, and evidence-storage bucket/credential.
- Note: a **disposable local PostgreSQL 16.16 scratch cluster** was used for integration testing (§1.7) — non-production, localhost-only, removed afterwards.

### 1.5 Notification migration `20261224120000_notification_targets` — VERIFIED LOCALLY, STAGING APPLY BLOCKED

On the disposable local scratch PostgreSQL, the two target columns were dropped and the migration SQL was applied standalone:

```
ALTER TABLE "Notification" DROP COLUMN IF EXISTS "targetType", DROP COLUMN IF EXISTS "targetId";
psql -f prisma/migrations/20261224120000_notification_targets/migration.sql
```

Result: `ALTER TABLE`, then `information_schema.columns` returned:

| column_name | data_type | is_nullable |
|---|---|---|
| targetId | text | YES |
| targetType | text | YES |

Migration SQL is valid and idempotent (`ADD COLUMN IF NOT EXISTS`). **Not applied to staging/production**; staging database does not exist. The migration must still run on the target database before this code deploys.

**Additional finding (production-readiness risk):** `prisma migrate deploy` against a blank PostgreSQL fails on the legacy SQLite-era initial migration:

```
Applying migration `20260501082822_init`
ERROR: type "datetime" does not exist (SQLSTATE 42704)
```

The repository harness therefore uses `prisma db push` plus reviewed SQL-only trigger controls (the integration test itself documents this). A clean-replay migration path needs owner/release-engineer review (D11).

### 1.6 Mobile API rate limiting — DONE

| Item | Detail |
|---|---|
| New module | `lib/mobile/rate-limit.ts` — `mobileRateLimit(request, tier = "api")`, logs via `logRateLimit` on 429 |
| Limiter typing | `lib/security/rate-limiter.ts` widened `checkRateLimit`/`rateLimitResponse` from `NextRequest` to `Request` (behavior unchanged) |
| Routes guarded (all 10) | `context`, `delivery-code` (GET `api`, POST `financial`), `home`, `invoice-status`, `orders`, `orders/[orderId]`, `receipts`, `receipts/[orderId]`, `reorder`, `session` — guard runs before `getActor()`/DB |
| Tests | `tests/p0/mobile-rate-limit.spec.ts` — static guard check on all 10 routes; real 429 + `Retry-After` after 10 strict-tier calls; limited delivery-code POST returns 429 without calling `getActor` |
| Command | `npx vitest run tests/p0/mobile-rate-limit.spec.ts` → **12 passed / 12** |
| Limitation | Limiter is in-memory when `REDIS_URL` is absent (shared across instances only when Redis is configured and running). IP-keyed. |

### 1.7 Database integration + concurrency tests — PASS on disposable local PostgreSQL

| Item | Detail |
|---|---|
| Environment | macOS, PostgreSQL 16.16 (`/opt/homebrew/opt/postgresql@16`), disposable cluster on `127.0.0.1:55432`, DB `hovin_scratch`; no global service changes; cluster stopped and data directory removed after run |
| Schema setup | `HV_TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/hovin_scratch bash scripts/setup-test-db.sh` → `prisma db push` in sync (434 ms) |
| SQL-only controls applied to scratch DB | `20261121020000_audit_log_immutability/migration.sql` (AuditLog append-only trigger) and the `hv_network_transaction_event_immutable` trigger from `20261020050000_add_network_transaction_ledger/migration.sql` |
| Command | `DATABASE_URL=…scratch DIRECT_URL=…scratch HV_RUN_DB_INTEGRATION=1 npx vitest run --config vitest.integration.config.ts` |
| Result | **PASS — 9 test files / 53 tests**, exit 0 |
| Coverage includes | Full procurement lifecycle (RFQ → quote → order → payment gate → approval → dispatch → GRN → invoice), RFQ sealed-cycle and cross-tenant isolation, supplier private stock + concurrent uploads (`Promise.all`, same SKU exactly-once), credit reservation serialization (`Promise.allSettled` against one facility), credit schedule, ERP export tenant isolation, funder provisioning/auth boundary, onboarding approval |
| Limitation | Redis was not running (connection-refused warnings; in-memory fallback used). The scratch projection needs `db push` + manual trigger SQL because `migrate deploy` cannot replay from the SQLite-era baseline. This proves logic against real PostgreSQL, not against staging. |

### 1.8 Security verification — partially proven

| Control | Evidence | Status |
|---|---|---|
| Mobile rate limiting | `tests/p0/mobile-rate-limit.spec.ts` (12 tests) + full root suite | **PASS** (unit/route-level) |
| Tenant isolation | Root suite (`tests/p0/tenant-isolation.spec.ts`, `orders-tenant-scope.spec.ts`, `hovin-property-isolation.spec.ts`, etc.) + integration cross-tenant RFQ/stock/ERP tests | **PASS** (code + scratch DB) |
| Authorization boundaries | Root suite RBAC/financial-access/portal-boundary tests; integration funder-auth-boundary + role gates | **PASS** (code + scratch DB, simulated Clerk identity) |
| Webhook replay protection | `tests/p0/eta-callback-route.spec.ts` — valid credential, invalid credential 401, replay acknowledged without reprocessing | **PASS** (unit, mocked idempotency store) |
| Storage permissions | Evidence upload code/tenant scope exists; no storage service configured | **BLOCKED** (no staging/evidence storage) |
| Production Clerk runtime auth | No non-production Clerk instance | **BLOCKED** |

### 1.9 Authenticated E2E journeys — BLOCKED

No non-production Clerk instance, staging backend, staging database or seeded tenant/role fixtures exist, so no authenticated buyer/supplier/carrier journey was executed. Simulator evidence remains limited to signed-out Clerk and fixture-driven surfaces (`docs/hovin/evidence-2026-12-24/`). No journey is claimed as passed.

### 1.10 Mobile quote-acceptance authorization — REMAINS DISABLED (owner governance)

- Server endpoint hardened in the prior phase (`app/api/v2/quotes/accept/route.ts`, `lib/procurement/quote-acceptance.ts`; 7 p0 tests).
- Mobile guard test `mobile/src/api/quote-acceptance-disabled.spec.ts` passes and keeps the client read-only.
- No product-governance authorization to enable mobile acceptance exists. Not bypassed; owner decision required (D9).

### 1.11 Invoice validation, funding, settlement — remain outside mobile

No governed invoice-approval workflow, funder-decision API or settlement API exists for the phone; nothing was invented. These stay desk-only/external-provider orchestration.

### 1.12 Arabic/RTL — recorded as deferred, not passed

RTL seam renders mirrored layout; `docs/hovin/evidence-2026-12-24/review-arabic-home-deferred.png` shows a long order number (`PO-1042`) clipped in the RTL card. Arabic is deferred by release-scope decision and is **not** classified as passed.

---

## 2. Full verification battery (after all changes in this phase)

| Check | Command | Result | Exit |
|---|---|---|---|
| Root TypeScript | `npx tsc --noEmit -p tsconfig.json` | clean | 0 |
| Root tests | `npm test` | **250 files / 1284 tests passed** | 0 |
| Mobile TypeScript | `cd mobile && npx tsc --noEmit` | clean | 0 |
| Mobile tests | `cd mobile && npx vitest run` | **13 files / 57 tests passed** | 0 |
| Mobile release readiness | `cd mobile && node scripts/release-readiness.mjs` | PASS with 5 environment warnings (`EXPO_TOKEN`, Clerk key, API origin, iOS/Android store URLs unset in shell) | 0 |
| Source-of-truth validator | `npm run test:mobile-source` | PASS — canonical mobile (`com.hotelsvendors.hovin`) | 0 |
| Next production build | `SESSION_SECRET="$(openssl rand -hex 32)" npm run build` | PASS; palette guard PASS (1980 rules, 22 CSS files, build `D8K8mwQMeVcI-M0PuyXk9`); ephemeral secret not stored | 0 |
| DB integration/concurrency | `HV_RUN_DB_INTEGRATION=1 npx vitest run --config vitest.integration.config.ts` (scratch PG) | **9 files / 53 tests passed** | 0 |

Prior-phase evidence still valid: iOS Release simulator build + launch on `iPhone 17 Pro` (`4CBD0195-D1A9-4975-8AA0-68522E086168`) — mobile binary unchanged by this phase (backend/docs/test-only changes).

---

## 3. Staging E2E results by role and workflow

| Area | Role | Result | Blocking dependency |
|---|---|---|---|
| A. Auth, onboarding, role home | all | **BLOCKED** | D3 non-prod Clerk + test users; D4 staging API |
| B. Buyer catalog / verified catalog discovery | buyer | **BLOCKED** | D3, D4 |
| C. RFQ creation / supplier response / quote comparison | buyer, supplier | **BLOCKED** | D3, D4 |
| D. Order, approval visibility, delivery tracking | buyer, carrier | **BLOCKED** | D3, D4 |
| E. Receiving / GRN / offline outbox retry | receiving clerk | **BLOCKED** | D3, D4, D5 (storage + migration) |
| F. Notifications + deep links | all | **BLOCKED** | D3, D4, D5 (migration applied + seeded target alert) |
| G. Supplier stock update + concurrent upload | supplier | **BLOCKED** (local scratch-DB concurrency PASS, staging not) | D3, D4 |
| H. Exceptions: expired session, conflict, denied permission | all | **BLOCKED** (local route/unit evidence only) | D3, D4 |
| I. Invoice status / funding / settlement | finance / funder | **BLOCKED / NOT EXPOSED** | D7, D8 governed APIs + lender sandbox |
| J. Arabic/RTL | all | **DEFERRED** (not passed) | owner release-scope decision already recorded |

---

## 4. Remaining blockers (named dependencies)

| # | Dependency | Required from | Unblocks |
|---|---|---|---|
| D1 | ~~Canonical EAS identity + source-of-truth/validator correction~~ | — | **RESOLVED** (record reconciled, validator PASS) |
| D2 | Link App Store Connect app `6835421009` to EAS project `9a64cbe1…` (`appStoreConnectApp` is currently `null`) | Owner / Expo + Apple account | TestFlight/store submission |
| D3 | Non-production Clerk instance (keys) + isolated test users for buyer, receiving clerk, supplier owner, carrier | Owner | Authenticated E2E, staging RBAC proof |
| D4 | Staging deployment origin + isolated staging database branch + evidence storage bucket/credential | Owner | Journeys A–H, storage ACL/runtime |
| D5 | Apply `20261224120000_notification_targets` to staging before deploying this code; seed an ORDER-target alert | Owner/Release engineer (needs D4) | Notification deep-link proof, safe alerts deploy |
| D6 | ~~Mobile API rate limiting~~ | — | **RESOLVED** (implemented + tested; Redis required for multi-instance) |
| D7 | Govern invoice-validation workflow or confirm read-only desk-only; production invoice data access | Owner/Finance | Stage 10 |
| D8 | Funder decision + settlement governed APIs and lender sandbox credentials | Owner / external funder | Stages 11–12 |
| D9 | Product-governance decision on whether mobile quote acceptance is ever enabled (confirmation UX + idempotency rollout) | Owner | Commercial acceptance boundary |
| D10 | Decide status of predecessor EAS project `ec9544d2…` and historical ASC lineage | Owner | Governance clean-up |
| D11 | Resolve `prisma migrate deploy` clean-replay failure (`type "datetime" does not exist` in `20260501082822_init`) and rehearse backup/restore on an isolated Neon branch | Owner/Release engineer | Production migration safety, rollback/recovery rehearsal |
| D12 | Monitoring/crash-reporting configuration (e.g. Sentry DSN/alerting), store metadata/privacy disclosures, production secret review, smoke-test execution | Owner | Production-readiness gates 1, 6, 8, 9 |

---

## 5. Repository, commit and EAS status

- **Commit:** none. HEAD remains `2dff75eec87c3446d90403d55ef0735327c9fe61`.
- **Remote branch:** `origin` = `git@github.com:Moataz301179/hotels-vendors-platform.git`; `git ls-remote --heads origin hovin/recovery-audit-20261222` returned **no ref** (branch not pushed). `origin/main` is at the same SHA as local HEAD (`git rev-list --left-right --count origin/main...HEAD` → `0 0`).
- **EAS build:** not triggered — staging gates did not pass, so the release-candidate build step was not reached. **No EAS build identifier.**
- **EAS identity:** verified canonical `9a64cbe1-fa27-4507-bcc1-b9a48d37f506` / `@hotelsvendorsmobileapp/hotelsvendorsmobileapp` (`project:info` exit 0). Not changed.
- Working tree preserved including all prior modified/untracked work; new files this phase: `lib/mobile/rate-limit.ts`, `tests/p0/mobile-rate-limit.spec.ts`, this report.

---

## 6. Final production-readiness gate (section 7 items)

| # | Requirement | Classification | Evidence |
|---|---|---|---|
| 1 | Production environment variables, secrets and configuration | **BLOCKED** | Release-readiness PASS with 5 warnings; production `.env.local` present but no owner-approved secret review/rotation evidence; `EXPO_TOKEN`, Clerk/key/API/store URL vars unset in shell. No production secret change made. |
| 2 | Production database migration compatibility, backup and recovery procedure | **FAIL** | Clean `prisma migrate deploy` fails at `20260501082822_init` (`type "datetime" does not exist`); new migration SQL verified on scratch PG only; backup/restore on isolated Neon branch not rehearsed (D11). |
| 3 | Authentication, RBAC and multi-tenant isolation under production configuration | **BLOCKED** | Unit + scratch-DB integration tests pass (tenant-scoped queries, role gates, cross-tenant RFQ/stock/ERP). No non-production Clerk or production-equivalent runtime test (D3, D4). |
| 4 | API security, rate limits, webhook verification and storage permissions | **BLOCKED** | Rate limiting PASS (implemented, 12 tests); webhook replay unit PASS (ETA callback). Redis-backed runtime replay and evidence-storage permissions unverified (no storage/Redis staging config, D4). |
| 5 | Complete buyer and supplier procurement journeys using production-equivalent configuration | **BLOCKED** | No staging Clerk/API/DB; no authenticated journey executed (D3, D4). Integration lifecycle passes on local scratch PG only. |
| 6 | Monitoring, logging, alerting, crash reporting and operational recovery | **BLOCKED** | `captureException` hooks exist in code, but no monitoring DSN/alert configuration or recovery drill evidence (D12). |
| 7 | EAS production build, signing credentials, bundle identifiers and App Store Connect configuration | **BLOCKED** | Canonical identity + bundle IDs verified (`com.hotelsvendors.hovin`) and production profile exists; `appStoreConnectApp: null` (ASC unlinked, D2); sign-in credentials/signing not verified; no EAS production build run. |
| 8 | Privacy disclosures, permissions, store metadata and release compliance | **BLOCKED** | iOS `Info.plist`/`app.json` permission strings exist; no App Store privacy disclosures, metadata or release-compliance record available for verification (D12). |
| 9 | Rollback procedure and post-deployment smoke-test plan | **BLOCKED** | Procedure docs exist (`docs/recovery/neon-acceptance.md`, checklists); no rehearsed rollback or executed smoke plan (D11, D12). |
| 10 | No unresolved critical or high-severity defects | **FAIL** | Open critical/high gaps: ASC linkage absent; notification migration unapplied to any target; clean-replay migration incompatibility; no authenticated/staging verification of journeys or storage/webhook runtime. |

---

## 7. Verdict

- **Staging verdict:** **`BLOCKED`** — all locally executable staging prerequisites are complete (EAS record reconciled, validator PASS, rate limiting implemented, migration SQL verified on disposable PG, DB integration/concurrency suite PASS 53/53 on local scratch PostgreSQL), but authenticated staging validation is blocked on D2–D5 (owner-provided ASC linkage, non-production Clerk, staging backend/DB/evidence storage, migration application order).
- **Release-candidate build:** not reached (no commit, push, or EAS build; no store submission).
- **Production-readiness verdict:** **`NOT PRODUCTION READY — BLOCKERS REMAIN`** — matrix items 1–9 are BLOCKED and items 2 and 10 are FAIL; no production infrastructure/data/config was modified without owner approval.
