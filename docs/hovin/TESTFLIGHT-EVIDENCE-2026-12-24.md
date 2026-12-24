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

Result set 1 (16 PASS) in `docs/hovin/staging-2026-12-24/e2e-results.json`; result set 2 (16 additional PASS incl. Phase-3 order/quote journeys) recorded in `docs/hovin/HOVIN-STAGING-RELEASE-2026-12-24.md` §3.1. Highlights:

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

`docs/hovin/staging-2026-12-24/boundary-results.json` — 9/9 boundary checks PASS:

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
- `docs/hovin/staging-2026-12-24/e2e-results.json` — 16 staging E2E assertions (all PASS).
- `docs/hovin/staging-2026-12-24/boundary-results.json` — 9 boundary assertions (all PASS).
- `docs/hovin/staging-2026-12-24/mobile-*.png` — device-level evidence (launch, staging sign-in, Clerk second-factor gate).
- EAS build record (on platform): `667cf4e3-d28c-464c-b39f-d4389210715b` @ commit `9715f9396`, fingerprint `97cabaeedecd…`.
