# HOVIN Engineering Recovery Report

**Date:** 2026-12-24
**Release scope (effective 2026-12-24):** **English-only initial production release.** Arabic translations, RTL layouts and Arabic-specific UI/device testing are deferred until after the initial production release and are **not release blockers**. Translation-ready architecture (`LocaleProvider`, `Direction`, `messages.en` / `messages.ar`, `t()` seam) is preserved without implementing the Arabic experience now.
**Status:** Evidence and approval-gated repair plan. **Not a production-readiness sign-off.**
**Repository:** `/Users/Moataz301179/hotels-vendors-new` (canonical)
**Remote:** `git@github.com:Moataz301179/hotels-vendors-platform.git`
**Branch:** `hovin/recovery-audit-20261222` — HEAD `2dff75eec87c3446d90403d55ef0735327c9fe61` (same as `main` baseline)
**Working tree:** 26 pre-existing changed/untracked items preserved untouched; no commits, no push, no identity/config changes, no EAS build, no distribution, no Clerk dashboard or production data changes. Documentation updates for the English-only scope change add untracked/edited documentation only.

**Evidence labels used throughout:**
- **VERIFIED** — directly observed in this session from local files, local build/test output, or authenticated read-only Expo/EAS CLI/GraphQL queries.
- **FAILED** — executed and returned a non-zero or deny result.
- **UNVERIFIED** — not proven; requires owner decision, non-production test identity, staging access, or a real-device/authenticated session.
- **PROPOSED** — exact patch or procedure drafted for owner approval; **not applied**.

Recoverable baseline of all 26 pre-existing items: `/private/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/opencode/hovin-baseline-20261222/` (`head.txt`, `branch.txt`, `status.txt`, `tracked.diff` 222,775 bytes, `staged.diff` empty, `untracked.txt`, `untracked/`).

---

## 1. Verified Expo / EAS identity findings

### 1.1 Evidence table

| # | Item | Observed value / result | Source | Confidence |
|---|---|---|---|---|
| I1 | Authenticated Expo CLI account | Current account `hotelsvendors-invo`; accessible accounts `hotelsvendors-invo` (Owner), `hotelsvendorsmobileapp` (Owner) | `npx eas-cli whoami` (read-only) | **VERIFIED** |
| I2 | Current `mobile/app.json` identity | `name: HOVIN`, `slug: hotelsvendorsmobileapp`, `owner: hotelsvendorsmobileapp`, `extra.eas.projectId: 9a64cbe1-fa27-4507-bcc1-b9a48d37f506`; iOS `com.hotelsvendors.hovin` build 28, Android `com.hotelsvendors.hovin` versionCode 28 | `mobile/app.json`, `npx eas-cli project:info` | **VERIFIED** |
| I3 | Live EAS project for current config | `fullName @hotelsvendorsmobileapp/hotelsvendorsmobileapp`, `ID 9a64cbe1-fa27-4507-bcc1-b9a48d37f506`, `name HOVIN`, `slug hotelsvendorsmobileapp`, `ownerAccount.name hotelsvendorsmobileapp`, `ownerAccount.id 707a1424-bf11-4894-b4ba-052e11efaeda`; `appCount: 1` in that account | `eas-cli project:info`; Expo GraphQL `account.byName("hotelsvendorsmobileapp")` | **VERIFIED** |
| I4 | Native identifiers bound to live project | `iosAppCredentials.appleAppIdentifier.bundleIdentifier = com.hotelsvendors.hovin`; `androidAppCredentials.applicationIdentifier = com.hotelsvendors.hovin`; account `appleAppIdentifiers` contains only `com.hotelsvendors.hovin` | Read-only Expo GraphQL `app.byId(9a64cbe1…)` and `account.byName` | **VERIFIED** |
| I5 | EAS build history | `npx eas-cli build:list --json --limit=20` → 15 builds, **all** for project `9a64cbe1-fa27-4507-bcc1-b9a48d37f506`; latest iOS production build `8e98bb37-7d46-4ec6-8e40-e88f9265c715`, build 27, `FINISHED`, commit `2dff75eec87c3446d90403d55ef0735327c9fe61` (exact baseline). Android latest finished build 8 (`312f851f…`, commit `f221cace…`). | `/Volumes/HOVINBUILD/tmp/eas-build-list.json`, GraphQL `builds(limit:3)` | **VERIFIED** |
| I6 | Historical project `ec9544d2-fb7d-4806-95b3-dae26d8893e9` | `app.byId(ec9544d2…)` → `Entity Not Authorized … AppEntity[ec9544d2…]` for current session; `app.byFullName("@hotelsvendors.com/hovin")` returned the **same entity ID** with the same READ denial; `account.byName("hotelsvendors.com")` / `account.byId("71fbc07b-…")` also denied | Read-only Expo GraphQL (`eas-cli` GraphQL client) | **VERIFIED (exists, not readable by current session)** |
| I7 | Historical ASC app `6835421009` | `mobile/eas.json` `submit.production.ios.ascAppId = "6835421009"`. HANDOVER records that `@hotelsvendors.com/hovin` (`ec9544d2…`) created ASC app `6835421009` and build 25 was accepted under it. On the **current** project, GraphQL `appStoreConnectApp` is `null`. | `mobile/eas.json`, `HANDOVER.md` lines 37, 400–402; GraphQL `app.byId(9a64cbe1…)` | **UNVERIFIED** for current project association; **VERIFIED** as historical record |
| I8 | Governance source-of-truth slug | `docs/recovery/mobile-source-of-truth.json` `canonical.expoSlug = "hovin-mobile"`; `mobile/package.json` `name = "hovin-mobile"`. Neither matches `mobile/app.json` `slug = "hotelsvendorsmobileapp"`. | Files on disk | **VERIFIED** (conflict) |
| I9 | How the runtime identity changed | Commit `1a88da6e7` ("mobile: point EAS at the hotelsvendorsmobileapp project (#149)", 2026-12-19) changed `slug` `hovin` → `hotelsvendorsmobileapp`, `owner` `hotelsvendors.com` → `hotelsvendorsmobileapp`, `projectId` `ec9544d2…` → `9a64cbe1…` — **one file, three lines**, on `main`. | `git show 1a88da6e7 -- mobile/app.json` | **VERIFIED** |
| I10 | Multiple/obsolete projects | `hotelsvendorsmobileapp` account has exactly 1 app. `hotelsvendors-invo` account has `appCount: 0`. Whether `ec9544d2…` is active, archived, or still used by TestFlight/ASC cannot be read with the current session. | GraphQL `account.byName` for both accounts; I6 | **UNVERIFIED** for obsolete status |
| I11 | EAS config resolves with current identity | `npx expo config --type public` exit 0; `eas-cli config --json -e production -p ios` exit 0 (`slug: hotelsvendorsmobileapp`, `EXPO_PUBLIC_HOVIN_API_ORIGIN: https://www.hotelsvendors.com`, `autoIncrement: true`, `appVersionSource: remote`). | Local commands | **VERIFIED** |

### 1.2 Recommended canonical identity (for owner decision, not applied)

**Recommendation:** treat **`9a64cbe1-fa27-4507-bcc1-b9a48d37f506` / `@hotelsvendorsmobileapp/hotelsvendorsmobileapp`** as the canonical EAS identity for future HOVIN builds, with `com.hotelsvendors.hovin` on iOS and Android (already bound and used by build 27 from the exact baseline commit), and **reconcile the governance record and validator to that reality** rather than reverting `mobile/app.json`.

Rationale:
- All 15 observed EAS builds, including the latest FINISHED iOS production build 27 from the baseline commit, belong to `9a64cbe1…`; `mobile/app.json` and CI already point to it.
- Reverting to `ec9544d2…` would require owner access to the `hotelsvendors.com` Expo account, re-verification of credentials/signing/ASC linkage, and would abandon the current live build lineage.
- The `appStoreConnectApp: null` field on `9a64cbe1…` means `ascAppId 6835421009` is **not proven** to be linked to this EAS project; EAS Submit configuration must be verified through the owner's Apple/Expo dashboard before any store submission. Do not assume the historical ASC ID applies to the new project.

**Owner decisions required (no values changed):**
1. Approve `9a64cbe1-fa27-4507-bcc1-b9a48d37f506` / `hotelsvendorsmobileapp` as canonical, or explicitly choose to restore `ec9544d2…` / `@hotelsvendors.com/hovin` with a credential/ASC migration plan.
2. Confirm whether `ec9544d2…` and ASC app `6835421009` should remain historical-only, be archived, or be re-linked to the canonical project.
3. Approve updating `docs/recovery/mobile-source-of-truth.json` and `scripts/recovery/validate-mobile-source-of-truth.mjs` (exact patch in §5.1), or direct a different reconciliation.

---

## 2. Implementation status audit

| Area | Status | Evidence / finding |
|---|---|---|
| **Launch timeline** | **VERIFIED** | `mobile/src/launch/timeline.ts` defines a single 1.53 s pass: strokeLeft 40+280, strokeRight 250+420, letters 380+420, lockSettle 380+840, statement 940+300, hold 90, handover 180; `timeline.spec.ts` passes. |
| **Launch component & motion** | **VERIFIED** | `mobile/src/components/LaunchSequence.tsx` draws the V tick from `hovin-wordmark.png` through clip corridors, settles `HO`/`IN`, fades the statement slot, hides native splash on first layout, dissolves on `ready || timeout`. Reduce Motion renders the finished lockup immediately (`useReduceMotionPreference` with 350 ms fallback) and holds 420 ms. Colors limited to `colors.paper` / `colors.muted`; no colour tokens changed. |
| **Cold-launch proof (local Release simulator)** | **VERIFIED** | Release build `BUILD SUCCEEDED` on `iPhone 17 Pro` `4CBD0195-D1A9-4975-8AA0-68522E086168`; recording `docs/hovin/evidence-2026-12-22/hovin-premium-cold.mov`, mid frame `hovin-premium-frame-13.png`, landing `hovin-premium-landing.png`. OCR of landing: `Continue to HOTELSVENDORS / Welcome! Sign in to continue / Enter your email or username / Continue / or / Continue with Apple / Continue with Google / Secured by Clerk`; process alive (`PID 64786`); no `*HOVIN*` crash report. **Local simulator only — not EAS/TestFlight/real-device proof.** |
| **Launch statement slot (English)** | **VERIFIED — conflicts with current instruction** | `LaunchSequence.tsx` line 314 renders `t("splash.quote")`; `mobile/src/i18n/messages.ts` line 101 (EN) = `"Where technology is reimagined for hotel procurement."` This is **pre-existing on baseline commit `2dff75ee`**, unchanged by the working tree, and is **not owner-approved** under the current "leave launch statement empty" instruction. Exact EN empty-statement patch in §5.2. The AR string at line 329 is deferred with Arabic support and is not rendered in the English-only release. |
| **Clerk signed-out surface** | **VERIFIED** | `mobile/app/sign-in.tsx` renders only Clerk's prebuilt `AuthView mode="signInOrUp" isDismissible={false}` on a `colors.paper` container; no custom card, heading, paragraph, fields, or errors. `mobile/app/_layout.tsx` wraps `ClerkProvider` with `tokenCache`; missing publishable key renders `ConfigSurface`; 8 s auth stall releases `LaunchGate`. |
| **Signed-in skip-to-home path** | **UNVERIFIED** | Code path exists: `app/index.tsx` redirects `isSignedIn` → `/(phone)` and `app/sign-in.tsx` redirects signed-in → `/(phone)`; `PhoneProvider` loads `/api/v2/mobile/home` and `(phone)/_layout.tsx` routes `workspace === "desk"` → `/desk`. **No real authenticated non-production Clerk session has been run**; cannot mark VERIFIED. Procedure in §6. |
| **English-only launch experience (Arabic/RTL deferred)** | **VERIFIED (code) / UNVERIFIED (runtime EN)** | `LocaleProvider` defaults to `initial = "en"` so the English-only release renders LTR English. Translation-ready seam preserved at minimal effort: `LocaleProvider`, `Direction` (`isRtl ? "rtl" : "ltr"`), `t()` and the existing `en`/`ar` message tables remain untouched. **Arabic translations, RTL layouts and Arabic-specific UI/device testing are out of the initial release scope and non-blocking.** EN statement copy must stay empty per owner instruction (§5.2). |
| **Skip-to-home / session stall / error states** | **VERIFIED (code) / UNVERIFIED (runtime)** | `app/index.tsx` has 8 s `authStalled` recovery via `__internal_reloadInitialResources` then `/sign-in`; `(phone)/_layout.tsx` offline/error surfaces show server reason, **Try again**, **Use a different account** (sign-out then `/sign-in` even if sign-out fails); `mobile/app/desk.tsx` desk error branch fixed. Runtime proof blocked by absence of a failing test identity. |
| **Account / phone / role screens** | **VERIFIED (code) / UNVERIFIED (runtime)** | `(phone)/account.tsx` → `AccountSurface` with sign out and open desk; `(phone)/_layout.tsx` builds tabs from `src/navigation/receiving-tabs.ts` and keeps Account as a 44×44 header action; `src/session/usePhone.tsx` scopes outbox and draft state by `accountId` via `clearAccountFieldState`. No client-side role/tenant switcher (`role-context.tsx` not present in `mobile/`). |
| **Navigation / layouts / Reduce Motion / responsive UI** | **VERIFIED (code) / PARTIALLY VERIFIED (runtime)** | Root `Stack` uses `animation: reduceMotion ? "fade" : "slide_from_right"`; `src/motion/useReduceMotion.ts` respects `AccessibilityInfo.isReduceMotionEnabled()` and `reduceMotionChanged`; `src/motion/README.md` codifies motion rules; `BootSplash` uses a continuous pulse (non-launch loading state only — note conflict with README "no continuous decorative loops", PROPOSED review). English responsive layout not measured on device; **RTL layout verification removed from initial release scope**. |
| **API v2 client** | **VERIFIED (code)** | `src/api/hovin.ts` resolves `EXPO_PUBLIC_HOVIN_API_ORIGIN` fail-closed (no default host, HTTPS only except private HTTP under `__DEV__`), attaches Clerk bearer token via `getToken`, 12 s abort timeout, idempotency key + `x-hovin-client: mobile` on GRN. Calls `/api/v2/me`, `/api/v2/mobile/session`, `/api/v2/mobile/home`, `/api/v2/mobile/receipts`, `/api/v2/grn`, `/api/v2/inventory/counts`, `/api/v2/funding/readiness`, assistant endpoint. |
| **Server-side auth, RBAC, tenant isolation** | **VERIFIED (code) / UNVERIFIED (runtime)** | `app/api/v2/mobile/home/route.ts` and `session/route.ts` call `getActor()` (401 otherwise) and derive scope from `actor.tenantId`; `app/api/v2/grn/route.ts` requires receiving role + `requirePermission(..., "order:update")`, scopes evidence files and GRN inserts by `tenantId`, validates idempotency key and header evidence, and appends audit entries. Prior audit recorded only 38/126 `route.ts` files calling `requirePermission`; rest use `getActor` with inline checks. Cross-tenant denial tests require non-production identities and staging. |
| **Backend error handling** | **VERIFIED (code) / UNVERIFIED (runtime)** | Routes return explicit 401/403/400 error codes; `parseResponse` surfaces `body.error` into `HovinApiError`; `usePhone.tsx` distinguishes `HovinApiError` vs status 0 retryable failures and queues GRN in `expo-sqlite` outbox. No live backend failure-mode run performed. |
| **Offline outbox & drafts** | **VERIFIED (unit) / UNVERIFIED (device)** | `src/sync/offlineQueue.ts` uses `hovin_outbox`, `hovin_device_state`, `hovin_draft` with idempotency-key dedupe; `clearAccountFieldState` prevents cross-account draft bleed. Device flush against real API not verified. |
| **Android readiness** | **VERIFIED (code) / UNVERIFIED (runtime)** | `app.json` Android package `com.hotelsvendors.hovin`, versionCode 28; EAS Android build 8 finished historically (`f221cace…`), no Android build on baseline commit `2dff75ee`; no Android device/Play acceptance. |
| **iOS / EAS readiness** | **VERIFIED (local & config) / UNVERIFIED (distribution)** | `mobile/scripts/release-readiness.mjs` PASS with 5 warnings (see §3); `eas-cli config` resolves; EAS iOS build 27 FINISHED from baseline commit; local Release simulator cold launch verified. ASC/TestFlight build 27 clean-install on real iPhone remains open; `appStoreConnectApp` null on current EAS project; `EXPO_TOKEN` not set locally. |
| **Unrelated / dead UI** | **VERIFIED (code)** | `src/screens/ScannerScreen.tsx` and `src/market/commodities.ts` (12 hardcoded ticker prices without source/date) are not imported by `app/` production routes; `app/review.tsx` uses `src/review/fixtures.ts` only when `EXPO_PUBLIC_HOVIN_VISUAL_REVIEW=1`. Not release evidence. |
| **External integrations (ETA, Paymob/OLIV/Fawry, ERP, carrier, funder)** | **UNVERIFIED** | From `docs/hovin/release-validation-2026-12-22.md`: adapters/stubs exist, signer refuses placeholder eSeal, no live credentials verified, no carrier or funder API. No integration owner/credentials provided in this mission. |
| **Authority Matrix / permission matrix doc** | **PROPOSED / UNVERIFIED** | `docs/hovin/B-boundary-and-permission-matrix.md` remains **proposed** until owner review; 5 roles / one-email-per-role limitation and partial `requirePermission` coverage remain open. |

### 2.1 Essential competitive HOVIN feature set vs FutureLog — initial release priority

Ordered by initial-release criticality. **No core feature may be marked complete without both implementation evidence and successful tests (unit + staging/authenticated/device where applicable). A passing unit test alone never closes a core feature.** Arabic/RTL work is excluded from this table and from initial-release acceptance.

| Priority | Core capability | Status now | Implementation evidence | Test / acceptance evidence required to mark complete |
|---|---|---|---|---|
| C1 | **Authentication (Clerk native)** | **VERIFIED (code, signed-out cold launch) / UNVERIFIED (signed-in)** | `mobile/app/_layout.tsx`, `mobile/app/sign-in.tsx` (`AuthView`), `mobile/app/index.tsx`, `tokenCache`, 8 s stall recovery | §6 non-production Clerk session: signed-in skip-to-home, expired/revoked session, account switch, no client role state. |
| C2 | **Tenant isolation** | **VERIFIED (code) / UNVERIFIED (runtime)** | `lib/v2-auth.ts` `getActor()`; `actor.tenantId` on `/api/v2/mobile/home`, `/session`, `/grn` | Headless/authenticated staging probes: tenant B against tenant A order/receipt/draft/outbox → 403/404; outbox cleared on account switch. |
| C3 | **Permissions / Authority Matrix** | **VERIFIED (code partial) / PROPOSED / UNVERIFIED (runtime)** | `requirePermission(..., "order:update")` on `/api/v2/grn`; `lib/auth/authority-matrix.ts`; `docs/hovin/B-boundary-and-permission-matrix.md` (proposed) | Authority-rule denial test (409/403), missing-permission denial, dual-admin override check, audit `beforeState`/`afterState` entries. |
| C4 | **Procurement (supplier-neutral catalog, RFQ)** | **VERIFIED (code) / UNVERIFIED (runtime)** | `mobile/app/(phone)/catalog.tsx`, `cart.tsx`, `rfqs.tsx`, `src/screens/surfaces.tsx` (`CatalogSurface`), buyer-safe image proxy; no vendor identity/source/stock/offer before authorized stage | Authenticated hotel journey against staging: catalog filter, RFQ create, confidentiality boundary DTO check, durable draft labelled "not sent". |
| C5 | **Ordering / approval / tracking** | **VERIFIED (code) / UNVERIFIED (runtime)** | `mobile/app/(phone)/orders.tsx`, `order/[id].tsx`, `tracking.tsx`, `/api/v2/mobile/orders`, `/api/v2/mobile/delivery-code`, `/api/v2/mobile/invoice-status` | Authenticated hotel + supplier journey: quote acceptance → `PENDING_APPROVAL` → payment-guarantee gate → dispatch → status tracking, stale-state 409. |
| C6 | **Receiving / GRN (controlled receipt)** | **VERIFIED (code & unit) / UNVERIFIED (device & staging)** | `mobile/app/(phone)/index.tsx`, `handoff.tsx`, `receive/[orderId].tsx`, `/api/v2/mobile/receipts`, `/api/v2/grn` (idempotency key, evidence URL/file checks, tenant-scoped insert, audit) | Real-device authorized-PO receipt: item-level received/missing/damaged, partial delivery, discrepancy blocks finance release, idempotent retry after lost response, evidence attached to correct GRN. |
| C7 | **Supplier workflows (quotes, counts, funding readiness)** | **VERIFIED (code) / UNVERIFIED (runtime)** | `mobile/app/respond/[rfqId].tsx`, `count.tsx`, `funding-task.tsx`, `src/assistant/model.ts`, `/api/v2/inventory/counts`, `/api/v2/funding/readiness` | Staging supplier test identity: RFQ inbox → quote submit → physical count `PENDING_REVIEW` → funding handoff boundary; no supplier identity leak to buyer. |
| C8 | **API v2 integration & error handling** | **VERIFIED (code) / UNVERIFIED (runtime)** | `src/api/hovin.ts` fail-closed origin, Clerk bearer, abort timeout, typed error codes; `/api/v2/me`, `/session`, `/home`, `/receipts`, `/grn`, `/inventory/counts`, `/funding/readiness` | Live staging contract check for every endpoint used by the release build; explicit 401/403/400/409/timeout handling on device; no production origin in test config. |
| C9 | **Offline synchronization (durable outbox & drafts)** | **VERIFIED (unit) / UNVERIFIED (device & reconnect)** | `src/sync/offlineQueue.ts` SQLite `hovin_outbox`, `hovin_device_state`, `hovin_draft`, idempotency dedupe, `clearAccountFieldState` | Device offline → queue → restart → reconnect flush exactly once against staging; server dedupe after committed response lost; no false "sent/received" state offline. |
| C10 | **English-only launch, session recovery & basic device UX** | **VERIFIED (code, local Release simulator) / UNVERIFIED (authenticated & real iPhone)** | `LaunchSequence.tsx`, `timeline.ts`, `useReduceMotion.ts`, `mobile/app.json`, `docs/hovin/evidence-2026-12-22/` | English-only real-device cold launch, Reduce Motion, Reduce Motion handover, empty statement slot, error/offline recovery screens, iOS/Android install & smoke. |

**Removed from core acceptance:** Arabic translations, RTL mirroring, Arabic text/RTL screenshots, Arabic-specific UI/device testing (deferred to post-initial-release backlog; translation-ready `i18n` seam stays intact).

---

## 3. Local tests executed (2026-12-24)

| Command | Result | Exact evidence |
|---|---|---|
| `npm run test:mobile-source` | **FAILED** (exit 1) | `mobile-source-of-truth: Expo slug does not match the source-of-truth record.` (`mobile/app.json` `hotelsvendorsmobileapp` vs `docs/recovery/mobile-source-of-truth.json` `hovin-mobile`). See §5.1. |
| `cd mobile && npx tsc --noEmit` | **VERIFIED PASS** (exit 0) | No diagnostics. |
| `cd mobile && npx vitest run` | **VERIFIED PASS** | `Test Files 10 passed (10)`, `Tests 41 passed (41)`, duration ~916 ms. |
| `cd mobile && node scripts/release-readiness.mjs` | **VERIFIED PASS (warn-only)** | `PASS: repository gates for an EAS production build profile are present.` Warnings: `EXPO_TOKEN not set`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY not set`, `EXPO_PUBLIC_HOVIN_API_ORIGIN not set`, `NEXT_PUBLIC_IOS_DOWNLOAD_URL unset`, `NEXT_PUBLIC_ANDROID_DOWNLOAD_URL unset`. Script explicitly states it does **not** mean store publication succeeded. |
| `cd mobile && npx expo config --type public` | **VERIFIED PASS** (exit 0) | Loads `.env` (`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_HOVIN_API_ORIGIN`), Clerk iOS/Android plugins loaded, `slug: hotelsvendorsmobileapp`. |
| `cd mobile && CI=1 npx eas-cli config --json -e production -p ios` | **VERIFIED PASS** (exit 0) | `buildProfile.autoIncrement: true`, `env.EXPO_PUBLIC_HOVIN_API_ORIGIN: https://www.hotelsvendors.com`, `appConfig.slug: hotelsvendorsmobileapp`. |

**Interpretation:** repository-level TypeScript, unit tests, and local Expo/EAS config are clean; the one failing gate is the **identity governance mismatch**, not a code defect. None of these prove production, staging, authenticated-session, or store behaviour. **No Arabic/RTL test gate is included in the English-only initial release**; the translation-ready `i18n` seam remains intact and untested as a future feature.

---

## 4. Blockers and owner decisions

### 4.1 Removed / deferred blockers (effective 2026-12-24, not release-blocking)

| Item | Prior status | Revised status |
|---|---|---|
| Arabic translations (`messages.ar`, Arabic launch statement copy) | EN/AR scope, unapproved copy | **DEFERRED — post-initial-release backlog.** Existing strings preserved unchanged as translation-ready architecture; no Arabic experience implemented or tested now. |
| RTL layouts (`Direction` RTL path, mirrored layouts) | Required EN/AR RTL acceptance (criterion 11 in `D-release-scope-and-acceptance.md`), RTL layout not measured on device | **DEFERRED — removed from release acceptance.** LTR English is the only required layout. |
| Arabic-specific UI/device testing (Arabic screenshots, RTL mirroring on iOS/Android) | Required device evidence | **DEFERRED — non-blocking.** Device acceptance covers English only. |
| EN/AR bilingual launch statement wording | Blocked on final EN + AR copy | **English only:** keep EN `splash.quote` empty (§5.2). Arabic wording deferred with Arabic support. |

### 4.2 Remaining core release blockers

1. **Canonical Expo/EAS identity** (§1.2): approve `9a64cbe1…` / `hotelsvendorsmobileapp` or direct restoration of `ec9544d2…`; decide status of ASC app `6835421009` and historical TestFlight build lineage. **No identity fields changed.**
2. **Source-of-truth reconciliation**: approve §5.1 patch (`mobile-source-of-truth.json` + validator) or another reconciliation. Current `npm run test:mobile-source` fails.
3. **English launch statement**: current EN `splash.quote` is non-empty from baseline. Approve §5.2 patch to keep the EN statement slot empty, or explicitly supply/approve final English wording. **No copy invented, substituted, or published.** Arabic statement deferred.
4. **Non-production Clerk test account/session**: required for C1/C2 signed-in skip-to-home, `PhoneProvider` home load, offline/error states, and cross-tenant checks. No production identity or credentials used.
5. **Staging backend + test identities/tenants**: required for C3–C9 `/api/v2/*` runtime, RBAC/authority/tenant isolation, GRN idempotency, offline reconnect flush, and error-handling acceptance.
6. **Clerk dashboard decisions/access**: hosted sign-in methods, branding, sign-up policy, org assignments unchanged pending approval.
7. **ASC / TestFlight build 27 real-iPhone acceptance**: prior `release-validation-2026-12-22.md` lists this as the remaining crash follow-up gate; EAS `appStoreConnectApp` is null on the current project.
8. **Prior outstanding questions still unanswered**: exact mobile text field that failed to scroll/show the end icon; integration ownership and credentials for ETA eSeal, Paymob, OLIV, ERP, carrier, funder; solver minimum inputs/defaults and decision output; catalogue taxonomy source of truth.
9. **Explicit approval required before**: any commit, push, EAS build, TestFlight/Play distribution, App Store submission, Clerk dashboard change, or production config/data/migration change.

---

## 5. Exact proposed patches (NOT applied)

### 5.1 Reconcile source-of-truth record and validator to live EAS identity

`docs/recovery/mobile-source-of-truth.json` — replace canonical identity block:

```diff
   "canonical": {
     "repository": "Moataz301179/hotels-vendors-platform",
     "branch": "main",
     "path": "mobile",
     "applicationName": "HOVIN",
-    "expoSlug": "hovin-mobile",
+    "expoSlug": "hotelsvendorsmobileapp",
+    "expoOwner": "hotelsvendorsmobileapp",
+    "easProjectId": "9a64cbe1-fa27-4507-bcc1-b9a48d37f506",
     "iosBundleIdentifier": "com.hotelsvendors.hovin",
     "androidPackage": "com.hotelsvendors.hovin",
     "apiContract": "/api/v2"
   },
```

`scripts/recovery/validate-mobile-source-of-truth.mjs` — enforce owner and project ID as well as slug:

```diff
 if (expo.slug !== canonical.expoSlug) errors.push("Expo slug does not match the source-of-truth record.");
+if (expo.owner !== canonical.expoOwner) errors.push("Expo owner does not match the source-of-truth record.");
+if (expo.extra?.eas?.projectId !== canonical.easProjectId) errors.push("Expo EAS project ID does not match the source-of-truth record.");
 if (expo.ios?.bundleIdentifier !== canonical.iosBundleIdentifier) errors.push("iOS bundle identity drifted from the source-of-truth record.");
```

Note: `mobile/package.json` `name: "hovin-mobile"` is a package name, not the Expo slug, and stays unchanged. This patch keeps `mobile/app.json` byte-for-byte identical and makes `npm run test:mobile-source` pass once approved.

### 5.2 Leave the English launch statement empty (no English copy)

`mobile/src/i18n/messages.ts` — one exact line edit, EN line 101:

```diff
-    "splash.quote": "Where technology is reimagined for hotel procurement.",
+    "splash.quote": "",
```

The AR entry at line 329 is **left untouched** (deferred with Arabic support; not rendered in the English-only release), preserving the translation-ready message-table seam. `mobile/src/components/LaunchSequence.tsx` continues to animate the statement slot with an empty string (no visible copy, no layout shift from text). If the owner prefers no animated slot at all, the alternative is to remove the `statement` animated value and its `Animated.View` block; that would also require updating `mobile/src/launch/timeline.ts` and `timeline.spec.ts`. **Not applied; awaiting owner choice.**

### 5.3 Approval-gated identity migration (only if owner chooses to revert to `ec9544d2…`)

Do **not** apply without owner credential/account verification. If reversion is directed, the exact inverse of commit `1a88da6e7` on `mobile/app.json` is:

```diff
-    "slug": "hotelsvendorsmobileapp",
+    "slug": "hovin",
@@
-        "projectId": "9a64cbe1-fa27-4507-bcc1-b9a48d37f506"
+        "projectId": "ec9544d2-fb7d-4806-95b3-dae26d8893e9"
@@
-    "owner": "hotelsvendorsmobileapp"
+    "owner": "hotelsvendors.com"
```

Prerequisites before that patch: sign in to the `hotelsvendors.com` Expo account, verify EAS credentials/signing and ASC app `6835421009` linkage, and decide how to reconcile existing build 27 lineage. Not recommended under §1.2.

---

## 6. Non-production Clerk test procedure (to VERIFY signed-in path)

Goal: prove signed-in launch skip-to-home without touching production identities or credentials.

1. Owner provisions a **dedicated non-production Clerk test instance** (separate publishable key) and one test user with an isolated tenant/role; no production emails, tenants, or keys.
2. Set local `mobile/.env` (untracked, never committed) to the test `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` and a **staging/test** `EXPO_PUBLIC_HOVIN_API_ORIGIN` (HTTPS, fail-closed client rejects anything else).
3. Run clean local Release simulator build on `iPhone 17 Pro` `4CBD0195-D1A9-4975-8AA0-68522E086168` (uninstall first); confirm `BUILD SUCCEEDED`.
4. Cold launch and record: expect launch sequence → Clerk `AuthView`.
5. Authenticate the dedicated test account through Clerk's prebuilt surface (real email-code or OAuth as enabled for that test instance). Capture the code from the test mailbox; do not use production accounts.
6. Observe and record: launch surface dissolves → `/sign-in` signed-in redirect (if entered) → `/(phone)` home or `/desk` per `/api/v2/mobile/home` plan. Capture screenshot + process-alive check + console log.
7. Repeat with `AccessibilityInfo` Reduce Motion enabled to verify end-state launch and handover (English only).
8. Repeat with the test API origin intentionally failing to verify offline/error surface, **Try again**, **Use a different account**, and that switching accounts clears `hovin_draft`/`hovin_outbox` state for the prior account.
9. Against staging test tenants only, exercise `/api/v2/me`, `/api/v2/mobile/session`, `/api/v2/mobile/home`, `/api/v2/mobile/receipts`, and one idempotent `/api/v2/grn` submission with `tenantId` mismatch and missing `order:update` denials; verify offline queue → restart → reconnect exactly-once flush (C2, C3, C6, C8, C9).
10. Mark signed-in skip-to-home **VERIFIED** only after step 6 produces real authenticated evidence; otherwise keep **UNVERIFIED**. Arabic/RTL runs are excluded from this procedure.

---

## 7. Recommended next execution sequence (approval-gated)

| Gate | Action | Status |
|---|---|---|
| G0 | Owner reviews this report and decides identity (§1.2), launch statement (§5.2), and source-of-truth reconciliation (§5.1). | **AWAITING OWNER** |
| G1 | Apply only owner-approved patches from §5; re-run `npm run test:mobile-source`, `cd mobile && npx tsc --noEmit`, `cd mobile && npx vitest run`, `cd mobile && node scripts/release-readiness.mjs`. | PROPOSED |
| G2 | Owner verifies ASC/TestFlight app `6835421009` ↔ EAS project association and clean-install build 27 on real iPhone. | UNVERIFIED |
| G3 | Owner provisions dedicated non-production Clerk test instance + staging backend identities; execute §6 and record evidence. | UNVERIFIED |
| G4 | Run English-only C1–C10 acceptance: RBAC/authority/tenant isolation, offline outbox reconnect, error-state, Reduce Motion, receiving/GRN, supplier workflows, API v2 integration on staging/test device. **Arabic/RTL excluded.** | UNVERIFIED |
| G5 | Only after G1–G4 pass: owner approves commit/push, EAS build, and any distribution/store submission. | BLOCKED |

No step beyond G0 has been executed in this mission. Arabic/RTL implementation and acceptance are explicitly deferred to a post-initial-release backlog item and do not gate G0–G5.

---

## 8. Evidence inventory

- `docs/hovin/release-validation-2026-12-22.md` — prior notice table A–I, launch proof, and build-25 crash follow-up.
- `docs/hovin/launch-surface.md` — implemented launch surface contract.
- `docs/hovin/evidence-2026-12-22/` — `hovin-premium-cold.mov`, `hovin-premium-frame-13.png`, `hovin-premium-landing.png`, plus earlier launch screenshots and logs.
- `/Volumes/HOVINBUILD/tmp/eas-build-list.json` — read-only EAS build list (15 builds).
- `/Volumes/HOVINBUILD/tmp/eas-config.json` — read-only `eas-cli config --json -e production -p ios`.
- `/Volumes/HOVINBUILD/tmp/expo-readonly*.js` — read-only Expo GraphQL probes (scripts only; no mutations).
- `/private/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/opencode/hovin-baseline-20261222/` — recoverable baseline of all 26 pre-existing local items.

---

## 9. Scope change log — 2026-12-24 (English-only initial release)

- **Changed:** `docs/hovin/HOVIN-ENGINEERING-RECOVERY-REPORT.md`, `docs/recovery/pending-tasks.json`, `docs/recovery/mobile-production-ios-android-checklist.md`, `docs/hovin/D-release-scope-and-acceptance.md` (documentation only).
- **Removed as blockers:** Arabic translations, RTL layouts, Arabic-specific UI/device testing, Arabic statement wording, and EN/AR bilingual acceptance criterion.
- **Preserved:** translation-ready architecture (`LocaleProvider`, `Direction`, `t()`, `messages.en` / `messages.ar`), all 26 pre-existing local items, no source/config/identity/production changes.
- **Prioritized:** C1–C10 essential competitive feature set vs FutureLog (§2.1), with implementation evidence and successful tests required before any core feature is marked complete.
