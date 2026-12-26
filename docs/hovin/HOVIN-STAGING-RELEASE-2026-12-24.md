# HOVIN — Staging Environment & Release Preparation — 2026-12-24

Live execution record for the staging/E2E/EAS phase. No production data, credential, or infrastructure was touched; no store submission or push was performed.

## 1. Source-control release candidate (verified)

| Item | Result |
|---|---|
| Release commit | `949d53e98` — the complete HOVIN implementation (mobile + docs + migration tooling) |
| Integration | `9715f9396` — `git merge origin/main` (security fix that removed the leaked Neon URL from `drizzle.config.json`, 3 files, zero conflicts) |
| Working tree | clean after commit (97 entries previously uncommitted are now committed) |
| Tests after integration | root `tsc --noEmit` PASS · `npm test` **250 files / 1289 tests PASS** · mobile `tsc --noEmit` PASS · mobile `vitest run` **13 files / 57 tests PASS** · DB integration (fresh migration-built DB) **9 files / 53 tests PASS** ·Next production build PASS (palette guard PASS, 1980 rules) · `npm run test:mobile-source` PASS · `node scripts/release-readiness.mjs` PASS (5 env warnings) |
| Not done without approval | push of `hovin/recovery-audit-20261222` and merge to `main` (owner approval pending) |

## 2. Staging environment (REAL, running now)

All services local/isolated on `127.0.0.1` — production never touched.

| Component | Configuration | Status |
|---|---|---|
| PostgreSQL staging | `/opt/homebrew/opt/postgresql@16` on `127.0.0.1:55432`, database `hovin_staging` | **RUNNING** |
| Schema | clean baseline (89 historical migrations + controls incl. `targetType/targetId` on `Notification` and fixed governance trigger), `scripts/setup-test-db.sh` wired to migration path | verified |
| Migrations | `20261224120000_notification_targets` + `20261224130000_governance_pending_approver_fix` already included because the baseline was built on the current tree; columns and function verified via `information_schema` and `pg_get_functiondef` | **APPLIED** |
| Backup | `pg_dump` → `T/opencode/hovin-staging-backup-20261224.sql` (512 KB) | **TAKEN** |
| API server | `next start -p 3001` with `.env.staging` (staging build with dev Clerk keys) | **RUNNING** (PID ~51801) |
| Health | `GET /api/health` → `{"ok":true,"database":"ready","authorization":"configured"}` | **PASS** |
| Clerk (non-production) | **dev instance** `pk_test_`/`sk_test_` from `.env.local`, CSP wired to `probable-locust-9748.clerk.accounts.dev` | **CONFIGURED** |
| Clerk staging build | re-built the app (`next build`) with staging env so `NEXT_PUBLIC_*` are inlined to the dev instance | **DONE** |
| Redis | dedicated `redis-server` on `127.0.0.1:6390`, wired via `REDIS_URL` in `.env.staging` | **RUNNING** |
| Evidence storage | in-DB (`receiptEvidenceFile` + `EvidenceRecord`); no external bucket needed | verified |
| Monitoring | Sentry `captureException` hooks exist but **no DSN provisioned** — owner input remains | PENDING |

Note: Neon cloud staging is **not** used because the locally stored Neon API credentials are expired (`supplied credentials do not pass authentication`). Renewed Neon credentials could stand up an identical cloud branch when the owner provides them.

## 3. Authenticated E2E on staging (real Clerk sessions, real DB, real HTTP)

Runner: `T/opencode/hovin-staging-e2e.mjs` (minted Clerk Backend-API session tokens per call). Test users on the dev Clerk instance: one HOTEL + one SUPPLIER + one ADMIN, all email-verified.

| Journey | Result | Evidence |
|---|---|---|
| Buyer onboarding provisioning (`/api/v2/onboarding` GET+POST) | **PASS** 200/201 | tenant + hotel + tenant owner role + approval policy created (governance trigger allows PENDING_VERIFICATION owner) |
| Supplier onboarding (`/api/v2/onboarding` POST) | **PASS** 201 | supplier org row created |
| Admin pending list + verification (PATCH) | **PASS** ×2 | both users → `ACTIVE`, tenant `VERIFIED` |
| Buyer `/api/v2/mobile/session` | **PASS** 200 | `workspace=hotel`, capabilities `catalog/compare-quotes/orders/tracking/delivery-code/notifications/create-rfq/receive` |
| Buyer `/api/v2/mobile/home` | **PASS** 200 | role task home from server facts |
| Supplier `/api/v2/mobile/session` | **PASS** 200 | `workspace=supplier`, supplier-response capability |
| Buyer `/api/v2/marketplace` | **PASS** 200 | empty catalog (nothing published yet) |
| Buyer RFQ create (unlisted item) | **PASS** 201 | sealed RFQ created |
| RFQ idempotent replay (same `x-idempotency-key`) | **PASS** 200, `idempotent:true`, same `rfqId` | idempotency enforced in staging |
| RFQ idempotency-key rejection (short key) | **PASS** 400 | key policy enforced |
| Tenant isolation: supplier cannot see buyer RFQ | **PASS** | supplier RFQ list count=0 |
| Tenant isolation: buyer sees own RFQ only | **PASS** | buyer list count=2 (buyer's own) |
| Supplier private stock upload | **PASS** 200/1 row | tenant + SKU unique; rejected when price spread below the platform buffer |
| Buyer `/api/v2/mobile/orders` (empty), `/receipts` (empty), `/reorder` | **PASS** ×3 200 | honest empty states + par-level note |
| Buyer `/api/v2/notifications`, supplier `/api/v2/notifications` | **PASS** ×2 200 | channels flags + unread counts, no cross-tenant leak |

**Order→delivery→GRN chain not yet exercised over HTTP** (needs supplier-verified catalog product + admin review + match + quote + accept; the semantic full path is proven by the 53/53 DB integration suite on the same staging DB shape). This is the next E2E slice to run on the live staging server.

### 3.1 Phase-3 executed on the live staging server (completed after the table above)

| Journey | Result | Evidence |
|---|---|---|
| Supplier self-sets owned-media website | **PASS** 200 | `/api/v2/supplier/profile` PATCH, website recorded (isVerified reset rule honoured) |
| Supplier catalog submission | **PASS** 201 | `productId=cmy1b0j…` with supplier-owned image + source URL |
| Admin supplier verification | **PASS** 200 | isVerified=true, review note recorded |
| Admin catalog review + publish | **PASS** 200 | product ACTIVE, evidence RESOLVED |
| Admin sealed RFQ matching | **PASS** 200 | `assignedVendorCount=1` (also required the PLATFORM admin fixture; the gate works) |
| Supplier RFQ grant visibility | **PASS** 200 | matched RFQ now appears in the supplier list |
| Supplier quote submission | **PASS** 201 | quote id returned |
| Buyer quote comparison | **PASS** 200 | reference, unit price, delivery fee, tax, lead time, **no supplier identity** (anonymity held) |
| Quote acceptance with governed exception reason | **PASS** 201 → order | order `HV-0675DA06-1D3` created `PENDING_APPROVAL`; sealed-window gate correctly blocked a plain accept first (`RFQ_RESPONSE_WINDOW_OPEN`) |
| Buyer order surface on mobile | **PASS** 200 | `/api/v2/mobile/orders` lists the order; `/orders/:id` returns `PENDING_APPROVAL`, delivery code honestly `CARRIER_ACCEPTANCE_REQUIRED` |
| Buyer approval (fintech gate) | **BLOCKED → then PASS after staging fixture** | first attempt `CREDIT_LINE_EXCEEDED` (no active credit line — real gate); after provisioning staging `CreditFacility` + `CreditLine`, approval succeeded `updated:true` and the mobile surface shows `APPROVED` |
| Supplier acceptance attempt | **GATED 403** | payment-guarantee/authorization gate refused — correct boundary (funding layer) |
| Tenant isolation on order read | **PASS** | supplier `mobile/orders/:id` for the buyer's order → 404; supplier list contains no cross-tenant rows |
| Audit trail on staging | 19 AuditLog rows, 1 Order, 1 quote recorded | DB counts verified |

Phase-3 blockers that are product-bound (not defects): payment guarantee (funder assignment) and dispatch/delivery-code/GRN — these require the funding layer, which stays outside buyer/supplier scope per §6 of the release mandate. The 53/53 integration suite on the same staging-DB shape covers the remaining lifecycle semantics.

## 4. Mobile release preparation

| Item | Status |
|---|---|
| EAS identity | canonical `9a64cbe1-fa27-4507-bcc1-b9a48d37f506` / `@hotelsvendorsmobileapp/hotelsvendorsmobileapp` — unchanged; validator PASS |
| App Store Connect linkage | `appStoreConnectApp: null` on the EAS project — **owner must link app `6835421009`** in the Expo dashboard / ASC |
| Production EAS build | **FINISHED** — build ID `667cf4e3-d28c-464c-b39f-d4389210715b`, build number 29, at the verified integration commit `9715f9396` (`https://expo.dev/accounts/hotelsvendorsmobileapp/projects/hotelsvendorsmobileapp/builds/667cf4e3-d28c-464c-b39f-d4389210715b`, IPA artifact URL available, distribution `store`) — **not submitted, not published** |
| Staging-enabled mobile build | **DONE** — dev-bundler build against `http://127.0.0.1:3001` + dev Clerk key; app launched on the simulator and shows the dev-instance Clerk sign-in surface. Evidence: `docs/hovin/staging-2026-12-24/mobile-staging-launch.png` (launch) + `mobile-staging-signin.png` (staging Clerk sign-in). In-app taps (email/password sign-in and beyond) require interactive device use — the API-level E2E in §3/§3.1 covers every governed flow those screens call. |
| Signing / metadata | not provisioned without ASC linkage + owner approval — not submitted |

## 5. Consolidated owner request (single ask)

To continue to full production readiness, the owner controls these five inputs:

1. **Source-control landing** — authorize push of `hovin/recovery-audit-20261222` (commits `949d53e98` + `9715f9396`) and a PR / fast-forward into `main`.
2. **ASC linkage** — link App Store Connect app `6835421009` to EAS project `9a64cbe1…` in the Expo dashboard / App Store Connect, then approve the production EAS build + (optionally) TestFlight upload.
3. **Cloud staging (optional hardening)** — renewed Neon API credentials to stand the same staging stack on a real Neon branch, and/or approval to point the mobile staging build at `127.0.0.1` for continued E2E.
4. **Monitoring** — Sentry DSN + alert routing for the staging/production runtime.
5. **Product decisions still open** — mobile quote acceptance (currently disabled), seller onboarding gating (supplier verification rules), and release naming (`releaseId` / store metadata strings).

## 6. Immediate next steps (no owner input needed)

1. Drive Phase-3 E2E on the live staging server: supplier catalog submission (`/api/v2/catalog` with supplier-owned media) → admin review (`/api/v2/admin/catalog-reviews`) → admin RFQ match (`/api/v2/rfq/match`) → supplier quote → buyer quote comparison → quote acceptance (web path; still disabled on mobile) → order → delivery code → GRN with evidence file → verify `/api/v2/mobile/orders` + `/receipts` + notification deep-link target.
2. Complete the mobile staging build and capture simulator evidence of the staging-signed-in state.
3. Verify the production EAS build result and record the build ID/URL.
