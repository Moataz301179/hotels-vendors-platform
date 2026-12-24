# HOVIN Journey Evidence & Implementation Log — 2026-12-24

**Scope:** English-only initial production release. Arabic/RTL deferred and non-blocking; `LocaleProvider` / `Direction` / `t()` / `messages.en` + `messages.ar` seam preserved.
**Repository:** `/Users/Moatazi/hotels-vendors-new`, branch `hovin/recovery-audit-20261222`, HEAD `2dff75eec87c3446d90403d55ef0735327c9fe61` (no commit, push, or branch change).
**Simulator:** local `iPhone 17 Pro`, UDID `4CBD0195-D1A9-4975-8AA0-68522E086168`, `Release` configuration, bundle `com.hotelsvendors.hovin`, `EXPO_PUBLIC_HOVIN_VISUAL_REVIEW=1` build.
**Evidence directory:** `docs/hovin/evidence-2026-12-24/`.

## Evidence labels
**VERIFIED** · **IMPLEMENTED — NOT YET VERIFIED** · **PARTIAL** · **NOT IMPLEMENTED** · **FAILED** · **BLOCKED** (definitions in `HOVIN-MOBILE-WORKFLOW-AUDIT.md`).

> **Honesty boundary:** a rendered screen is not a completed procurement journey. Nothing below claims a buyer→supplier→receiving transaction succeeded against a real backend. Authenticated `/api/v2/*` execution remains **BLOCKED** on a dedicated non-production Clerk session and staging backend.

## 1. TLS incident (diagnosed, not bypassed)

| Item | Verified finding |
|---|---|
| Exact origin | `https://opencode.ai` — OpenCode MCP server `opencode_console` `POST` (connection `a3813b53-d8e9-4786-834e-f2239bf30374`) and the OpenCode session step `POST`; also `models.opencode.ai` / `openrouter.ai` shared-value reads in the same window. |
| Exact error | `TypeError: unable to verify the first certificate` / `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, errno 0, in the OpenCode runtime HTTP client (`/$bunfs/root/chunk-*.js`), not in GitHub, npm, Expo/EAS, or the HOVIN API. |
| Timestamps | `2026-12-24T03:03:17Z`, `03:03:21Z` (MCP connect failed), `03:12:43Z` (`Failed to drain Session`), repeated `models.dev` / `openrouter.ai` transport failures 03:07–03:22. |
| Chain observed now | leaf `CN=opencode.ai` → `C=US/O=Google Trust Services/CN=WE6` → `C=US/O=Google Trust Services LLC/CN=GTS Root R4`; leaf valid `Dec 19 2026` – `Feb 17 2027`. |
| Current trust state | `openssl s_client` → `Verify return code: 0 (ok)`; Node `https.get` → 200; Bun 1.4.4 `fetch` → 200. No missing CA now. The failure was transient during a fresh leaf/CA rollout window, not a persistent untrusted root. |
| Actions taken | Read-only diagnosis only. **No** `NODE_TLS_REJECT_UNAUTHORIZED=0`, **no** `git config http.sslVerify false`, **no** `npm strict-ssl=false`, **no** `curl -k`, **no** certificate replacement, **no** trust-store change. |
| File-change impact | The TLS failure affected OpenCode's own console/relay connection, not repository operations. All prior edits were already on disk; no work was lost. |

**Rule for the remainder of the assignment:** if the same error recurs, stop and re-run this diagnosis rather than weakening TLS.

## 2. Controlled changes applied (uncommitted, reversible)

| ID | File | Change | Why | Label |
|---|---|---|---|---|
| C-NAV-1 | `mobile/app/(phone)/_layout.tsx` | Removed the second explicit `<Tabs.Screen name="cart">`; `receivingTabs()` + `tabs.map` is the only registration. Also surfaces `HTTP <status> <code>` plus "Use a different account" on offline/error boot states. | Duplicate route registration for one tab; stale-session recovery. | **IMPLEMENTED — NOT YET VERIFIED (authenticated tabs)** |
| C-NAV-2 | `mobile/app/rfqs.tsx`, `mobile/src/i18n/messages.ts`, `mobile/src/i18n/index.tsx` | Replaced inline `arabic ? … : …` strings with English `t()` keys; `toLocaleString("en-US")`; `t()` now typed to fall back to English for keys not yet translated. | English-only release must not render hardcoded Arabic. `messages.ar` intentionally kept as the deferred seam. | **IMPLEMENTED — NOT YET VERIFIED (staging)** |
| C-NAV-3 | `mobile/src/intelligence/quotes.ts`, `mobile/src/screens/surfaces.tsx`, `mobile/app/quotes.tsx` | `RecordedQuote` carries `quantity`, `deliveryFee`, `taxAmount`, `leadTimeDays`, `productName`, `totalCost`, `totalCostState`; `recordedTotalCost()` returns a total **only** when `totalCostState === "KNOWN"`; surface renders product, quantity, delivery, tax, lead time, and `quotes.totalIncomplete` otherwise. | Quote comparison hid recorded facts; totals must never be derived client-side. | **IMPLEMENTED — NOT YET VERIFIED (staging)** |
| W3-a | `mobile/src/screens/cart-model.ts`, `mobile/app/(phone)/cart.tsx` | New pure `rfqIdempotencyKey(productId, quantity, attempt)` producing a stable server-accepted key; cart uses the persisted line's `stagedAt` as the attempt token. | A lost `POST /api/v2/rfq` response previously retried with a **new** UUID and could create a second RFQ. | **IMPLEMENTED — NOT YET VERIFIED (staging)** |
| W3-b | `mobile/app/(phone)/catalog.tsx`, `mobile/app/(phone)/index.tsx` | Stable pending key retained across a failed attempt, cleared on success, re-created when product/quantity changes. | Same duplicate-RFQ risk on direct request and reorder paths. | **IMPLEMENTED — NOT YET VERIFIED (staging)** |
| W3-c | `mobile/app/(phone)/count.tsx` | `clientSubmissionId` + `capturedAt` retained across retries for the same product/quantity. | `/api/v2/inventory/counts` dedupes on `clientSubmissionId`; a fresh UUID per attempt defeated it. | **IMPLEMENTED — NOT YET VERIFIED (staging)** |
| E-1 | `mobile/src/review/fixtures.ts`, `mobile/app/review.tsx` | Review quotes fixture now carries full facts with one `KNOWN` total and one `INCOMPLETE`; review route renders them. | Simulator evidence must show the actual quote-comparison behaviour, not a 3-field stub. | **VERIFIED (local Release simulator)** |
| R-1 | `mobile/app/respond/[rfqId].tsx`, `mobile/src/i18n/messages.ts` | Offline/error states now offer retry; HTTP 409 from `POST /api/v2/quotes` shows `quote.conflict` ("already recorded or closed") instead of a raw server sentence; draft is still preserved. | Lost-response retry must read as a recorded response, not a generic failure. | **IMPLEMENTED — NOT YET VERIFIED (staging)** |
| T-1 | `mobile/src/journeys/procurement-journey.spec.ts` | New journey-contract suite composing tabs, deep links, cart key stability, quote honesty, and blocked-stage route absence. | Connect navigation + workflow modules under test without faking a backend. | **VERIFIED (local Vitest)** |
| A-UI | `mobile/src/components/ui.tsx` | `Button tone="chrome"` now uses the existing `colors.inkOnWhite` (#1a1b1c) label on the light `#e8e9ea` fill instead of the light `onBlueType`; blue tone unchanged. | Chrome-tone labels were near-invisible (≈1.1:1). New contrast ≈13.4:1. Only one chrome-tone call site exists (`ReceiveSurface` photo button). | **VERIFIED (simulator before/after)** |
| B-UI | `mobile/src/i18n/messages.ts`, `mobile/src/screens/TabClassificationSurface.tsx`, `mobile/app/(phone)/_layout.tsx` | English `nav.inbound` shortened `Receipt queue` → `Receipts`; review hint and comment aligned. Arabic `قائمة الاستلام` untouched. | Five-tab 58 pt bar wrapped/clipped the two-word label. Tab order, icons, badges, routes, and accessibility label source unchanged. | **VERIFIED (simulator before/after)** |
| C-SPLASH | `mobile/src/i18n/messages.ts`, `mobile/src/components/LaunchSequence.tsx`, `mobile/src/components/BootSplash.tsx` | English `splash.quote` emptied; both surfaces skip the statement element when the value is blank. | Runtime effect confirmed before: the marketing sentence rendered under the wordmark. After: mark only, no empty slot. `messages.ar` untouched. | **VERIFIED (simulator, non-review Release)** |

**Not changed:** `mobile/app.json`, EAS identity, `docs/recovery/mobile-source-of-truth.json`, Clerk dashboard/keys, `mobile/src/theme/index.ts` colours, launch copy (`splash.quote`), any dependency.

## 3. Contract verification against real server code (source-verified)

| Mobile expectation | Server source of truth | Result |
|---|---|---|
| `/api/v2/quotes` returns `quantity`, `unitPrice`, `currency`, `deliveryFee`, `taxAmount`, `leadTimeDays`, `rfq.product`, `cost.totalCost/totalCostState` | `lib/procurement/anonymous-commercial-disclosure.ts` `toAnonymousQuoteComparison()` + `lib/procurement/pre-spend.ts` `costBreakdown()` | **VERIFIED (exact field match)** |
| `/api/v2/rfq` list fields `itemName`, `productName`, `unitOfMeasure`, `requestedQty`, `status`, `matchingStatus`, `createdAt` | `lib/procurement/anonymous-commercial-disclosure.ts` `toBuyerSafeRfqRequest()` | **VERIFIED (exact field match)** |
| `POST /api/v2/rfq` requires `x-idempotency-key` matching `^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$`, dedupes on `(tenantId, buyerId, idempotencyKey)` and returns `{ rfq, idempotent: true }` | `app/api/v2/rfq/route.ts:17,48-51,68` | **VERIFIED**; `rfqIdempotencyKey()` matches the pattern and length bound |
| `POST /api/v2/quotes` has no idempotency header; duplicate response is prevented by a conditional `rfqSupplierAccess.respondedAt` claim returning `409 RFQ_RESPONSE_ALREADY_SUBMITTED` | `app/api/v2/quotes/route.ts` transaction | **VERIFIED**; adding an ignored header would be misleading, so none was added |
| `/api/v2/inventory/counts` dedupes on `clientSubmissionId` under an advisory lock | `app/api/v2/inventory/counts/route.ts:39-47` | **VERIFIED**; client now reuses the id across retries |

## 4. Local gates (re-run after the edits)

| Gate | Command | Result |
|---|---|---|
| TypeScript | `cd mobile && npx tsc --noEmit` | **PASS**, exit 0 |
| Unit + journey tests | `cd mobile && npx vitest run` | **PASS**, 11 files / 52 tests |
| Release readiness | `cd mobile && node scripts/release-readiness.mjs` | **PASS** with 5 environment warnings (`EXPO_TOKEN`, Clerk key, API origin, store URLs unset in this shell) |
| Mobile source-of-truth | `npm run test:mobile-source` | **FAILED** — unchanged identity-record mismatch, owner decision pending (`HOVIN-ENGINEERING-RECOVERY-REPORT.md` §1.2/§5.1) |

## 5. Simulator evidence (local Release, English only)

Captured with `xcrun simctl io … screenshot` after a clean launch; each route opened through `hovin://review?screen=<name>`.

| File | Surface | What it proves | Label |
|---|---|---|---|
| `journey-A-01-launch.png` | Launch/sign-in review surface | Wordmark settles, English-only, no statement text invented | **VERIFIED (visual)** |
| `journey-C-02-quotes.png` | `/quotes` surface | Product name, quantity 40, delivery 25 EGP, tax 14 EGP, lead time 3 days, `Total: 3479 EGP` for the KNOWN offer and `Total: Total not available` for the INCOMPLETE offer; desk boundary copy present | **VERIFIED (visual, fixture data)** |
| `review-hotel-home.png` | Hotel home | Receipt queue, open actions, `PO-1042` continue action, English only | **VERIFIED (visual, fixture data)** |
| `review-work.png` | Work hub | RFQs / quotes / orders destinations from one workspace | **VERIFIED (visual, fixture data)** |
| `review-catalog.png` | Catalogue | Anonymous product card, no supplier named, quantity field, request action | **VERIFIED (visual, fixture data)** |
| `review-alerts.png` | Alerts | Unread dot + mark-read control; **no notification deep link** | **PARTIAL (as designed/documented)** |
| `review-receive.png` | GRN | Line received/accepted, batch/expiry/reason/condition fields, photo + record actions | **VERIFIED (visual, fixture data)** |
| `review-tracking.png`, `review-carrier-code.png` | Tracking / delivery code | Checkpoint rail and code entry; carrier confirmation gated | **VERIFIED (visual, fixture data)** |
| `review-tabs.png` | Tab classification | Hotel = Receipt queue · Draft cart · Inspection · Variances · AP handoff (one cart entry); supplier = RFQs · Fulfilment · Activity; carrier = Shipments · Activity | **VERIFIED (visual)** |
| `review-offline.png`, `review-error.png`, `review-empty.png` | State surfaces | Honest offline/error/empty states with retry | **VERIFIED (visual)** |
| `review-handoff.png`, `review-desk.png`, `review-account.png`, `review-supplier-home.png`, `review-carrier-home.png`, `review-orders.png` | Role surfaces | Role-aware home/destinations without consumer strip | **VERIFIED (visual)** |
| `journey-A-02-splash-empty-statement.png` | Real launch sequence (non-review Release build) | Settled wordmark with **no statement text**, confirming the empty `splash.quote` runtime effect | **VERIFIED** |
| `journey-A-03-clerk-signed-out.png` | Clerk `AuthView` | `Continue to HOTELSVENDORS`, email/Apple/Google, `Secured by Clerk` — signed-out gate reachable after launch | **VERIFIED** |
| `before-A-chrome-button.png` → `after-A-chrome-button.png` | Receipt photo button | Chrome-tone label legibility fixed | **VERIFIED (before/after)** |
| `before-B-hotel-tab-label.png` → `after-B-hotel-tab-label.png` | Hotel tab strip | “Receipts” fits one line; order and badges unchanged | **VERIFIED (before/after)** |

**Review-rendering caveats (not production defects yet):** `/review` renders surfaces outside the stack header, so the status bar overlaps the route title in captures (real routes `quotes`, `receive/[orderId]`, `catalog` have `Stack` headers). Re-check on an authenticated build before recording a defect.

## 6. UI corrections applied (owner-authorized 2026-12-24)

| ID | Correction | Evidence before → after |
|---|---|---|
| U1 | `Button tone="chrome"` label switched from light `onBlueType` to the existing dark `colors.inkOnWhite`, giving ≈13.4:1 contrast on the `#e8e9ea` fill. Blue and quiet tones unchanged. | `evidence-2026-12-24/before-A-chrome-button.png` → `after-A-chrome-button.png` (“Take a receipt photo” becomes readable). |
| U2 | English hotel tab label shortened to “Receipts” (Arabic unchanged). Tab count, order, icons, badges, and routes unchanged. | `before-B-hotel-tab-label.png` → `after-B-hotel-tab-label.png` (“Receipts” on one line, no clipping). |
| U3 | English `splash.quote` set to empty; launch and boot surfaces skip the statement element when blank. Arabic key untouched. | Before: sentence rendered under the wordmark (source + `evidence-2026-12-22/mobile-launch-run1-mid.png`). After: `journey-A-02-splash-empty-statement.png` (mark only). |

## 7. What is still blocked (exact dependency, not simulated)

| Blocked item | Exact dependency |
|---|---|
| Signed-in skip-to-home, all authenticated `/api/v2/*` reads/writes | Dedicated **non-production** Clerk instance/session + staging backend with test tenant/roles |
| RBAC / capability denial, tenant isolation, Authority Matrix decisions | Staging identities across hotel/supplier/carrier/admin and a pending-approval order |
| Real GRN upload + offline flush + server dedupe | Staging `POST /api/v2/evidence/files`, `POST /api/v2/grn`, `GET /api/v2/mobile/receipts/[orderId]` |
| Notification deep links | `/api/v2/notifications` must return target type + id; `openWork.ts` mapping |
| Live AP handoff / variance list | Tenant-scoped GRN read endpoint |
| Mobile quote acceptance | Product-boundary decision on calling `POST /api/v2/quotes/accept`; `hotelAcceptedOrder` DTO + financial-access review |
| Invoice validation | Governed invoice-validation action endpoint (RBAC + Authority Matrix + audit snapshot); current `invoice-status` is explicitly read-only |
| External funder decision, settlement, audit history | Order-level funding decision + tenant-scoped settlement/audit read APIs |
| Canonical EAS identity | Owner decision between `9a64cbe1…` and `ec9544d2…`, then record/validator reconciliation |
| Empty English launch statement | Owner approval for `HOVIN-ENGINEERING-RECOVERY-REPORT.md` §5.2 patch |

## 8. Non-claims

- No production readiness, staging readiness, EAS/TestFlight, or store-submission claim.
- No commit, push, EAS build, distribution, Clerk dashboard change, environment/credential change, dependency upgrade, or migration.
- Simulator captures use the gated visual-review fixtures; they prove rendering and state honesty, not backend contracts.
