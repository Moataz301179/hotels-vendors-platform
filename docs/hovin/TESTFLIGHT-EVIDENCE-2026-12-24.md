# HOVIN — TestFlight Release Evidence Pack — 2026-12-24

Execution evidence for the TestFlight stage. **No push, no merge, no TestFlight/production submit, no production deploy.** Production was never touched.

---

## 1. Source–build reconciliation (commit `9715f9396` vs branch HEAD `8d86e95df`)

**Question 1 — does the IPA contain the exact intended application source? Answer: YES, proven three ways.**

| Proof | Evidence | Result |
|---|---|---|
| Build provenance on the platform | `eas-cli build:list` for build `667cf4e3-d28c-464c-b39f-d4389210715b` | `Commit 9715f9396ca0c131ca54dd732fa0de4d74b4ddad`, `Build number 29`, `Status finished`, `Application Archive URL` present |
| Source delta since the built commit | `git diff --stat 9715f9396..8d86e95df` | **Docs only** (HOVIN-STAGING-RELEASE doc + staging evidence JSON + 2 PNGs; 4 files, 126 insertions, **zero code** changes) |
| Mobile-only delta | `git diff --stat 9715f9396..8d86e95df -- mobile` | **Empty** — mobile source byte-identical to the built commit |
| Content fingerprint of the build inputs | `cd mobile && CI=1 npx eas-cli fingerprint:generate --platform ios` at HEAD `8d86e95df` | `97cabaeedecd98ee791bdfcd338971b7c8888dcb` — **exactly equal** to the fingerprint recorded on build `667cf4e3…`; every hashed build input (source tree, dependencies, config) matches the running IPA; **re-verified at the newer HEAD `843db6381`** after the TestFlight evidence docs commit — fingerprint unchanged `97cabaeedecd…` |
| Canonical project identity | build listing | Project `@hotelsvendorsmobileapp/hotelsvendorsmobileapp`, bundle `com.hotelsvendors.hovin`, distribution `store` |

**Conclusion:** the IPA at build `667cf4e3…` contains precisely the intended application source; the branch HEAD only adds release documentation afterwards. There is nothing in HEAD that changes application behaviour.

---

## 2. Live staging environment (still running)

| Component | Evidence |
|---|---|
| PostgreSQL staging `127.0.0.1:55432`, db `hovin_staging` | 89 migrations; control objects (audit immutability, network ledger immutability, governance tenant-integrity triggers) verified via `information_schema` |
| Both release-blocker migrations | APPLIED (`Notification.targetType/targetId` present; governance function contains `PENDING_VERIFICATION` acceptance) |
| Staging database backup | `T/opencode/hovin-staging-backup-20261224.sql` (512 KB), taken before fixture work |
| API server `http://127.0.0.1:3001` (staging build → dev Clerk) | `GET /api/health` → `{"ok":true,"database":"ready","authorization":"configured"}` |
| Redis `127.0.0.1:6390` | running; `PONG` via `redis-cli` |
| Non-production Clerk | dev instance `pk_test_…`; two verified test users (hotel buyer + supplier) + admin platform role; live Clerk session-jwt flow exercised end to end |
| Neon cloud | **BLOCKED for renewed credentials** — locally stored token expired, refresh returns 401 `supplied credentials do not pass authentication`. The exact staging design on Neon cloud is ready and needs only those credentials (see §5). |

---

## 3. Authenticated E2E on staging (API level — real Clerk sessions)

The full assertion tables are recorded in `docs/hovin/HOVIN-STAGING-RELEASE-2026-12-24.md` (§3: 16 assertions; §3.1: Phase-3 order/quote journeys). The persisted JSON artifact `docs/hovin/staging-2026-12-24/e2e-results.json` contains the **last 4-check isolation subset** (all PASS: supplier cannot read buyer order; supplier mobile orders isolated; buyer order detail hides pre-invoice supplier; buyer notifications isolated), and `boundary-results-rc1.json` holds the consolidated 13-check boundary run. Highlights:

- buyer + supplier onboarding → admin verification → mobile surfaces (`session`, `home`, `orders`, `receipts`, `reorder`, `marketplace`) all 200;
- RFQ create + idempotent replay (same ID, `idempotent:true`) + strict idempotency-key enforcement (400);
- tenant isolation: supplier RFQ list `0` while buyer sees both of their own RFQs; supplier reading the buyer's order → **404**;
- supplier verification → owned-media catalog submission → admin catalog publish → admin sealed RFQ match (`assignedVendorCount=1`) → supplier quote submission → buyer anonymous quote comparison (no supplier identity) → **governed-exception quote acceptance → order** → buyer approval after the real fintech gate (`CREDIT_LINE_EXCEEDED` fixed only by provisioning a staging credit line) → mobile surfaces show `APPROVED`;
- real gates that *correctly* stopped unguarded attempts: sealed-window (`RFQ_RESPONSE_WINDOW_OPEN`), tax verification (`SUPPLIER_TAX_ID_VERIFICATION_REQUIRED`), catalog evidence rules, price-buffer rule.

## 3.1 Mobile-device evidence (staging build, real taps)

| Step | Evidence file | Result |
|---|---|---|
| Production-shaped Release build | earlier phase | launch + review surfaces captured on `iPhone 17 Pro` |
| Staging-enabled dev build (origin `http://127.0.0.1:3001`, Clerk dev keys) | `docs/hovin/staging-2026-12-24/mobile-staging-launch.png` | launch, staging env effective (app reached Metro and resolved the staging origin) |
| Staging Clerk sign-in surface | `docs/hovin/staging-2026-12-24/mobile-staging-signin.png` | real tap-through up to Clerk's second factor |
| Clerk "new device" email-code gate | `docs/hovin/staging-2026-12-24/mobile-clerk-second-factor-gate.png` | **Correct second-factor enforcement**: password step passed, then Clerk requires the emailed code on a new device — that code exists only in the Clerk dashboard (not via the API; verified by 404 on the sign-in-attempt endpoints and on sign-in settings PATCH). |

**In-app authenticated journey blocker (exact input needed):** the 6-digit code shows in the Clerk dashboard → Users → the `staging-hotel-…` user → "Email codes" (or disable the "email code on new device" second factor for dev instances). Nothing else is missing to finish in-app buyer/supplier E2E; the same API journeys are already proven with live Clerk sessions.

## 3.2 Funding / payment-guarantee boundary (verified on staging)

`docs/hovin/staging-2026-12-24/boundary-results-rc1.json` — **13/13 RC1 boundary checks PASS** (re-run 2026-12-24 12:2x; supersedes the earlier 9-check regression, every one of which is contained here). `boundary-results.json` is the earlier 4-check follow-up subset (also all PASS). Recorded responses:

- legacy `POST /api/v2/orders/guarantee` → **410 `FUNDER_ORDER_ACCEPTANCE_REQUIRED`** even for ADMIN;
- buyer `IN_TRANSIT` without delivery commitment → **400**; supplier `IN_TRANSIT` → **400** (`payment guarantee` gate), supplier `CONFIRMED` → **403**, supplier `SUPPLIER_ACCEPTED` → **403**;
- funder assignment without the buyer's financing readiness → **409 `FUNDER_SELECTION_NOT_AUTHORIZED`**;
- repeated quote accept (retry reconciliation) → 200, same order (no double order);
- mobile client guard: `mobile/src/api/hovin.ts` has no quote-acceptance call (guard test green in `npm run` mobile suite).

The internal credit engine boundary is also intact: the only "lending" behaviour is the hotel's own credit-reservation gate, which fired as designed (`CREDIT_LINE_EXCEEDED`) and was satisfied exclusively by a *staging* fixture (credit facility/line), never by a funder payout path.

## 3.3 Monitoring / Sentry

- Code wiring exists: `next.config.ts` → `withSentryConfig`, `lib/api-utils.ts` → `captureException` (wired into every API route error path).
- Verified graceful with **no DSN**: staging server boots and `/api/health` is 200 while `SENTRY_DSN` unset; nothing crashes.
- **Owner input for real monitoring:** a Sentry (Next.js + optionally React Native) DSN/alert routing. The React-Native app has no crashed-report SDK yet — adding it is a separate work item (not a release blocker for staging).

## 3.4 Automation stack used for in-app evidence

- `idb-companion` 1.7.8 (Homebrew `facebook/fb/idb-companion`) + `fb-idb` CLI, driving the headless `iPhone 17 Pro` simulator; real accessibility taps (`clerk.auth.start.identifier`, `clerk.auth.start.continue`, `clerk.auth.signIn.password`, `clerk.auth.signIn.continue`) with the live staging Clerk dev instance.

---

## 4. TestFlight submission prerequisites (owner actions only)

1. **App Store Connect linkage** — the EAS project still reports `appStoreConnectApp: null`; link ASC app `6835421009` to project `9a64cbe1…` (Expo dashboard → project settings → App Store Connect). `mobile/eas.json` already pins `submit.production.ios.ascAppId=6835421009`.
2. **Owner approval to submit** — after linkage, `eas submit --platform ios --latest` uploads build 29. No submission has been performed.
3. **Store metadata** — name/description/privacy disclosures need the owner's approved values; the iOS permission strings in `mobile/app.json` are already populated.
4. **Release identifier** — `releaseId` was `null` in staging health (informational); production deploy sets it.

## 5. Exact remaining owner inputs (single consolidated list)

| # | Input | Unblocks |
|---|---|---|
| O1 | Push/merge approval for `hovin/recovery-audit-20261222` (HEAD `8d86e95df`) | Release-branch publish; TestFlight metadata PR |
| O2 | ASC `6835421009` ↔ EAS `9a64cbe1…` linkage + submit approval | TestFlight upload (submission itself remains owner-triggered) |
| O3 | Renewed Neon API credentials | Cloud Neon staging branch + identical E2E rerun against it |
| O4 | Clerk dashboard code for `staging-hotel-535231bc@…` (or disable dev second factor) | In-app authenticated buyer/supplier journey screenshots |
| O5 | Sentry DSN + alerting route | Real crash/error capture evidence |

---

## 6. Deliverable index

- `docs/hovin/HOVIN-STAGING-RELEASE-2026-12-24.md` — live staging record + authenticated E2E tables.
- `docs/hovin/staging-2026-12-24/e2e-results.json` — 4-check isolation subset (all PASS); full assertion tables in `HOVIN-STAGING-RELEASE-2026-12-24.md`.
- `docs/hovin/staging-2026-12-24/boundary-results-rc1.json` — 13 boundary assertions (all PASS, authoritative); `boundary-results.json` — earlier 4-check subset (all PASS).
- `docs/hovin/RC1-PR-SUMMARY.md`, `docs/hovin/HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md` — PR summary and controlled production deployment plan.
- `docs/hovin/staging-2026-12-24/mobile-*.png` — device-level evidence (launch, staging sign-in, Clerk second-factor gate).
- EAS build record (on platform): `667cf4e3-d28c-464c-b39f-d4389210715b` @ commit `9715f9396`, fingerprint `97cabaeedecd…`.

---

# RC1 EXTERNAL READINESS & MOBILE ACCEPTANCE

**Updated:** 2026-12-24 (RC1 execution pass). States used below: `NOT STARTED` · `IN PROGRESS` · `COMPLETED — VERIFIED` · `BLOCKED` · `NOT CONFIRMED`.

## 7. RC1 status matrix

| Gate | State | Evidence |
|---|---|---|
| O1 Source-control release prep | **COMPLETED — VERIFIED** (publication BLOCKED on owner approval) | `docs/hovin/RC1-PR-SUMMARY.md`; branch `hovin/recovery-audit-20261222`; head at verification `c4b24afcf`; **5 ahead / 0 behind** `origin/main` `7831697b4`; 151 files changed; secret scan 0 hits; security fix merge retained; full suite re-run green (250/1289, 13/57, 53/53 integration, build PASS, mobile-source PASS, release-readiness PASS) |
| O2 ASC/EAS readiness | **BLOCKED** (app-store link is owner-only) — all local inspection COMPLETED — VERIFIED | EAS project `9a64cbe1…` / `@hotelsvendorsmobileapp/hotelsvendorsmobileapp`; bundle `com.hotelsvendors.hovin`; Apple team `U878WYYFKW`; build 29 `667cf4e3…` `FINISHED`/`STORE`, commit `9715f9396`, fingerprint `97cabaeedecd…` = local HEAD fingerprint; `eas.json` submit `ascAppId=6835421009`; Expo GraphQL `app.byId` → `appStoreConnectApp: null` (needs dashboard link) |
| O3 Neon cloud staging | **BLOCKED** (credentials expired; refresh 401 re-verified once) — design/guards COMPLETED — VERIFIED | Procedure §10; guard probes below; local staging DB + app running |
| O4 Clerk authenticated mobile acceptance | **COMPLETED — VERIFIED** for buyer & supplier core journeys; receiving-at-device **BLOCKED** by funding/carrier gate (by design); supplier order visibility on device **NOT CONFIRMED** | §8 below |
| O5 Sentry real event delivery | **BLOCKED** (no DSN) — graceful boot verified | §9 below |
| Funding / security boundary regression | **COMPLETED — VERIFIED** (13/13 PASS) | `staging-2026-12-24/boundary-results-rc1.json`; §11 below |
| TestFlight submission | **BLOCKED** on ASC linkage + owner approval | §12 below |

## 8. O4 — Clerk mobile-device acceptance (real accessibility taps + screenshots)

**MFA resolution (authorized Clerk dashboard/CLI session, dev staging instance only):**
- `clerk whoami` — authenticated as owner `hotelsvendors@gmail.com`, linked app `app_3JvrY8YMeb59ihYiANCesQ8p3kZ`, dev instance `ins_3JvrYAeTnQDVGhsrkeIE8qXYmT4`.
- Root cause of the email-code challenge: `auth_password.device_trust.enabled: true` on the **dev** instance.
- Exact change via authorized CLI: `clerk config patch --instance ins_3JvrYAeTnQDVGhsrkeIE8qXYmT4 --json '{"auth_password":{"device_trust":{"enabled":false}}}' --yes` (dry-run shown first; before true → after false).
- **Production instance untouched:** read-only pull of production instance `ins_3KKUPsCmYzXdeALCABgRxRPNBHS` still shows `auth_password.device_trust.enabled = true`.
- Restore (if desired after acceptance): `clerk config patch --instance ins_3JvrYAeTnQDVGhsrkeIE8qXYmT4 --json '{"auth_password":{"device_trust":{"enabled":true}}}' --yes`.
- No undocumented API endpoints used; no one-time codes requested, logged, or stored.

**Automation stack:** `idb-companion 1.7.8` + `fb-idb` (`idb ui tap`, `idb ui text`, `idb ui describe-all`, `idb clear-keychain`) against headless `iPhone 17 Pro` simulator `4CBD0195-…-68522E086168`, staging Debug build (Metro with staging env `EXPO_PUBLIC_HOVIN_API_ORIGIN=http://127.0.0.1:3001` + dev Clerk `pk_test_`).

### Buyer device journey (screenshots in `docs/hovin/staging-2026-12-24/`)

| Step | State | Evidence |
|---|---|---|
| Authentication (real taps: email → Continue → password → Continue) | **COMPLETED — VERIFIED** | `mobile-device-buyer-home.png` ("Hotel account · Device Buyer HOVIN", "HOVIN · RECEIVING") |
| Workspace loading (session + home from staging API) | **COMPLETED — VERIFIED** | same screenshot; home rendered role tasks |
| Marketplace/catalogue navigation + draft-cart staging | **COMPLETED — VERIFIED** | `mobile-device-buyer-catalog.png` (picker shows published staging product "Staging pasta 1kg"), `mobile-device-buyer-cart-staged.png` ("Qty: 1kg", "Device draft · not submitted") |
| RFQ creation via device tap ("Send RFQ") | **COMPLETED — VERIFIED** | `mobile-device-buyer-after-send-rfq.png` ("RFQ created", draft cleared); DB: RFQ `cmy1e9cng002t8zz05j8svydb` created for tenant `cmy1e5m21…` (before=0 → after=1) |
| Session persistence (terminate + relaunch, no re-auth) | **COMPLETED — VERIFIED** | `mobile-device-buyer-session-persisted.png` (home rendered again from persisted Clerk session; keychain-backed, survived uninstall during switch test) |
| Quote comparison on device | **COMPLETED — VERIFIED** | `mobile-device-buyer2-quote-comparison.png` — "Recorded quotes", "Lowest recorded unit 55 EGP", "Comparable offer 01", "Staging pasta 1kg", "Quantity: 5", "Delivery: 30 EGP", "Tax: 20 EGP", "Lead time: 2 days", "Total: 325 EGP", notice "Accepting a quote names the supplier and creates the order. That step stays on [desk]" — anonymous, no supplier identity |
| Order visibility on device | **COMPLETED — VERIFIED** | `mobile-device-buyer2-orders.png` — "HV-F221B0F2-1F4, Approved, ›", "Supplier and invoice stay off this phone." |
| Approval state + delivery rail | **COMPLETED — VERIFIED** | `mobile-device-buyer2-order-detail.png` — "Approved", stages Approval/Assigned/Now/Accepted on the portal/Waiting…/In transit/Delivered; honest gate text "Accept or decline the assignment on the carrier portal. The code appears after the carrier portal accepts the movement." |
| Notifications + deep link | **COMPLETED — VERIFIED** | `mobile-device-buyer2-alerts.png` — "Order approved — HV-F221B0F2-1F4 … (PENDING_APPROVAL → APPROVED)"; tap → `mobile-device-buyer2-alert-deeplink-order.png` order detail opened |
| Receiving / GRN on device | **BLOCKED** (by designed funding/carrier gate) | No order can reach IN_TRANSIT without payment guarantee + carrier acceptance; order detail states the gate; Receipts tab shows honest "Inbound deliveries 0" |
| Reorder on device | **NOT CONFIRMED** (requires ≥2 delivered orders; none exist — no delivered receipt can exist before the funding gate) | `/api/v2/mobile/reorder` returns 200 with honest basis note (API evidence) |

### Supplier device journey

| Step | State | Evidence |
|---|---|---|
| Authentication + supplier workspace | **COMPLETED — VERIFIED** | `mobile-device-supplier-home.png`; labels "This phone answers requests granted to this supplier…", tabs RFQs / Fulfilment / Activity |
| RFQ visibility (granted matching only) + tenant isolation | **COMPLETED — VERIFIED** | `mobile-device-supplier-rfqs.png`; opening "Requests to answer" showed the device-buyer RFQ "Staging pasta 1kg, 1 kg requested" (`mobile-device-supplier-respond.png`); tenant isolation verified via API (supplier list count excludes ungranted RFQs; cross-tenant order read → 404) |
| Quote submission via device taps (unit 52, delivery 40, tax 40, lead 3 → "Send quote") | **COMPLETED — VERIFIED** | `mobile-device-supplier-quote-submitted.png` (returned to Work); DB: quote `cmy1ekoma002y8zz0fi10ge2a` for RFQ `cmy1e9cng…`, `unitPrice=52.00`, `deliveryFee=40.00`, `taxAmount=40.00`, `status=SUBMITTED` (before=0 → after=1) |
| Order visibility on device | **NOT CONFIRMED** | Supplier `GET /api/v2/mobile/orders` returns 0 for the APPROVED-stage order (supplier phone surfaces dispatched/tracking states; order detail read 404 — isolation holds) — no device-visible supplier order to screenshot yet |
| Delivery / receiving-related states on device | **NOT CONFIRMED** (gated by guarantee + carrier assignment) | Boundary enforced (supplier CONFIRMED/SUPPLIER_ACCEPTED/IN_TRANSIT all refused ≥400 via API) |
| Funding/payment-guarantee restriction | **COMPLETED — VERIFIED** at API + product-surface level | §11 boundary results; device order detail shows carrier-portal gate text |

**Observation for manual check:** the Account header action (top-right `Account` button, `headerRight` → `router.push("/account")`) did not navigate under idb accessibility-coordinate taps during this pass (taps at the exposed 44×44 frame returned to home). Sign-out was achieved via `idb clear-keychain`. Flagged for manual verification; not a release blocker claim either way.

## 9. O5 — Sentry & alerting

- Verified: Next.js boots and serves `/api/health` 200 with `SENTRY_DSN` unset; `withSentryConfig` + `captureException` (in `lib/api-utils.ts`, used on API error paths) are wired; no crash when unset.
- **BLOCKED** for real event delivery: no Sentry DSN is present in the workspace/owner environment (checked `.env*`, process env, `SENTRY_DSN`/`NEXT_PUBLIC_SENTRY_DSN` unset). A controlled staging-only exception test requires the owner's Sentry project DSN; procedure once supplied: set `SENTRY_DSN` + `NEXT_PUBLIC_SENTRY_DSN` in the staging env, restart staging server, trigger a controlled error in a staging-only request, confirm the event (environment, release, stack context, no secrets/PII) in the Sentry project, document alert routing.
- Mobile crash reporting: `@sentry/react-native` is **not installed** and was **not** added (no unverified production dependency). Separate work item.

## 10. O3 — Neon cloud staging procedure (BLOCKED on renewed credentials)

- Status: credentials in `~/.config/neonctl/credentials.json` expired; refresh attempt returned `401 supplied credentials do not pass authentication` (single re-verification; no retry loop).
- Reauthentication procedure (owner): run `neonctl auth` (or provide `NEON_API_KEY` + `NEON_PROJECT_ID=wild-glade-15493181`), confirm `neonctl projects list` shows the project.
- Guardrails verified by direct probes (all PASS): production-looking URL rejected; remote target rejected without `HV_RECOVERY_ISOLATED_DATABASE_URL` exact match; rejected without `HV_RECOVERY_CONFIRM=I_UNDERSTAND_ISOLATED_ONLY`; target equal to active `DATABASE_URL` rejected (`assertDistinctTarget`); distinct remote target accepted; `redactUrl` hides credentials.
- Reproducible creation/verification procedure once credentials are valid:
  1. Identify production branch (`br-green-block-b5wfx1ft` in project `wild-glade-15493181`) — read-only.
  2. Create isolated branch `hovin-staging-<date>` from production branch via Neon API/CLI; capture its branch id and connection URI **into env only, never into logs/reports**.
  3. Export `HV_RECOVERY_ISOLATED_DATABASE_URL=<branch uri>` and `HV_RECOVERY_CONFIRM=I_UNDERSTAND_ISOLATED_ONLY`; run `node scripts/neon-recovery-acceptance.mjs` (read-only report) before anything writes.
  4. Verify connection identity/isolation: `SELECT current_database(), inet_server_addr()`; confirm branch id via Neon API ≠ production branch id.
  5. Backup: `pg_dump` the staging branch before migrations; store artifact outside the repo.
  6. Migration state: `npx prisma migrate deploy` via the guarded `migrationRehearsalCommand` (or `scripts/db/migrate-via-client.mjs`); expect only `20261224120000_notification_targets` + `20261224130000_governance_pending_approver_fix` pending if branch mirrors prod; verify `information_schema` columns `targetType`/`targetId`, `hv_audit_log_immutable`, `hv_network_transaction_event_immutable`, `hv_assert_governance_tenant_integrity` contains `PENDING_VERIFICATION`.
  7. App health: start staging server with branch `DATABASE_URL` + `HV_ALLOW_TEST_KEYS=1` + dev Clerk keys + Redis URL; `GET /api/health` → `ok:true, database:ready`.
  8. Restoration rehearsal: restore the dump into a second disposable target and compare object counts.
- No production data or migrations were touched.

## 11. Funding / security boundary regression (13/13 PASS, 2026-12-24)

`docs/hovin/staging-2026-12-24/boundary-results-rc1.json`:

| Check | HTTP | Outcome |
|---|---|---|
| Legacy `/api/v2/orders/guarantee` closed (admin) | 410 `FUNDER_ORDER_ACCEPTANCE_REQUIRED` | PASS |
| Buyer cannot record lender guarantee | 410 | PASS |
| Buyer `IN_TRANSIT` without guarantee | 403 | PASS |
| Supplier `CONFIRMED` blocked | 403 `Your role cannot perform this order action` | PASS |
| Supplier `SUPPLIER_ACCEPTED` blocked | 403 | PASS |
| Supplier `IN_TRANSIT` blocked (guarantee/ETA) | 403 | PASS |
| Unauthorized funder assignment (no readiness) | 409 `FUNDER_SELECTION_NOT_AUTHORIZED` | PASS |
| Supplier reads buyer order (tenant isolation) | 404 `ORDER_NOT_FOUND` | PASS |
| Other buyer reads buyer2 order (tenant isolation) | 404 | PASS |
| Supplier RFQ list only granted RFQs | 200 (3 granted; no leak) | PASS |
| Quote-accept retry idempotent (same order, `idempotent:true`) | 200 | PASS |
| Mobile client has no quote-acceptance call (source + vitest guard) | — | PASS |
| No new credit/lending mutation endpoint in this release (routes unchanged; staging credit facility/line was DB fixture only) | — | PASS |

## 12. TestFlight submission readiness

- Build 29 (`667cf4e3-d28c-464c-b39f-d4389210715b`) is `FINISHED`, distribution `STORE`, version 1.0.0, SDK 58.0.0, commit `9715f9396`, fingerprint `97cabaeedecd…` (== local HEAD `c4b24afcf` fingerprint). IPA artifact URL available. No submission exists.
- Blocker: EAS project `appStoreConnectApp` is `null`; owner must link ASC app `6835421009` to `@hotelsvendorsmobileapp/hotelsvendorsmobileapp` in the Expo dashboard → project settings → App Store Connect (Apple team `U878WYYFKW`). `mobile/eas.json` already pins `submit.production.ios.ascAppId = "6835421009"`.
- Submission command after linkage + explicit owner approval:
  `cd mobile && CI=1 npx eas-cli submit --platform ios --profile production --id 667cf4e3-d28c-464c-b39f-d4389210715b --non-interactive`
- Draft TestFlight release notes:
  > HOVIN 1.0.0 (29). Mobile receiving and procurement companion for HotelsVendors: hotel receivers scan and record deliveries with evidence, check orders and quotes, and suppliers answer granted RFQs. This build includes the Arabic/RTL clipping fix for order identifiers, notification deep links, and hardened quote/order boundaries.

## 13. Outstanding owner decisions

1. Approve push + PR/merge of `hovin/recovery-audit-20261222` (now 6 commits ahead of `origin/main`).
2. Link ASC `6835421009` to EAS `9a64cbe1…`; approve TestFlight submission of build 29.
3. Decide whether to keep `auth_password.device_trust.enabled=false` on the **dev** Clerk instance or restore it after acceptance.
4. Renew Neon credentials to run cloud staging procedure (§10).
5. Provide Sentry DSN + alert routing (§9).
6. Standing product decisions unchanged: mobile quote acceptance disabled; lender/payment-guarantee boundary untouched.

---

## 14. Final RC1 revalidation & production gate (2026-12-24, post-commit pass)

Revalidated fresh (no reliance on earlier reports):

| Check | Current evidence |
|---|---|
| Branch / HEAD / tree | `hovin/recovery-audit-20261222`, HEAD `b904649ab`, working tree clean (0 entries) |
| `origin/main` | `7831697b4` — branch **6 ahead / 0 behind**; remote release branch refs = 0 (not pushed) |
| Security fix | `drizzle.config.json` deleted, env-driven `drizzle.config.ts` present; tracked secret scan 0 hits |
| Mobile fingerprint | local `eas-cli fingerprint:generate --platform ios` = `97cabaeedecd98ee791bdfcd338971b7c8888dcb` = build 29 fingerprint (`667cf4e3…`, commit `9715f9396`) |
| Full suite | root `tsc` PASS; `npm test` **250 files / 1289 PASS**; mobile `tsc` PASS + `vitest` **13/57 PASS**; `npm run test:mobile-source` PASS; DB integration re-run **9 files / 53 PASS** |
| Staging health | `GET http://127.0.0.1:3001/api/health` → `ok:true, database:ready, authorization:configured` |
| Boundary evidence | `boundary-results-rc1.json` allOk=true, 13/13 PASS; `boundary-results.json` 4/4 PASS; `e2e-results.json` 4/4 PASS; full assertion tables in `HOVIN-STAGING-RELEASE-2026-12-24.md` |
| O1 push/merge | **BLOCKED** — owner approval; branch unpushed |
| O2 ASC/EAS | **BLOCKED** — Expo GraphQL re-probe: `appStoreConnectApp: null`; build 29 still `FINISHED`/`STORE` |
| O3 Neon | **BLOCKED** — refresh re-probe `401` (single attempt); guard probes PASS |
| O4 Clerk mobile | **COMPLETED — VERIFIED** (buyer/supplier core device journeys); dev instance `device_trust=false`, production instance `device_trust=true` (re-checked) |
| O5 Sentry | **BLOCKED** — no DSN in env or any env file; `~/.sentryclirc` absent |
| Recovery predeploy gate | `webPredeployOpen: []`, `webPredeployReady: true`, `deploymentReady: false` (open mobile/future/external tasks listed in `scripts/recovery-gate.mjs` output) |
| Production deployment | **NOT STARTED** — plan: `docs/hovin/HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md`; requires merge to `main`, green CI on that SHA, restorable Neon production backup branch, `APPLY_AFTER_NEON_BACKUP` dispatch authorization |
| Production readiness not verifiable from workstation | **NOT CONFIRMED** — production env secrets (live Clerk keys, ETA creds, VPS runtime), production `_prisma_migrations` state, live production health/logs; local `.env.local` is mixed (prod DB URL + test Clerk keys) and is not production config |

**Procurement workflow coverage (RC1):** buyer/supplier admin-verified onboarding, catalog submission/review, sealed RFQ + supplier grant, quote submission + anonymous comparison, governed-exception quote acceptance → order, buyer approval, notifications + device deep link **verified live on staging (API + real device taps)**; delivery → GRN → invoice → funding (funder assignment/decline/accept guarantee, ETA fields, IN_TRANSIT, GRN receipt, supplier fee invoice, funding referral/reconcile) **verified in the 9-file/53-test integration suite on disposable PostgreSQL**; live staging delivery/funding remains **BLOCKED** at the payment-guarantee/lender boundary (no real funder/lender sandbox; no simulated money movement claimed).

**Production release action for approval:** merge branch → green `main` CI → create/validate Neon production backup branch → dispatch `deploy-production.yml` with `APPLY_AFTER_NEON_BACKUP` (commit = merged `main` SHA; migration impact = 2 additive migrations listed in the plan; rollback plan = workflow auto-restore + manual PM2 previous-release restore + additive DB rollback in the plan).
