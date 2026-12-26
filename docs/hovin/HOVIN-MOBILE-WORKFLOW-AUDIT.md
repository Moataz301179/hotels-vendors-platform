# HOVIN Mobile Workflow Audit — 2026-12-24

**Scope:** English-only initial production release. Arabic translations, RTL layouts and Arabic-specific UI/device testing are deferred post-release and are **non-blocking**; the translation-ready `i18n` seam (`LocaleProvider`, `Direction`, `t()`, `messages.en` / `messages.ar`) is preserved.
**Repository:** `/Users/Moatazi/hotels-vendors-new`, branch `hovin/recovery-audit-20261222`, HEAD `2dff75eec87c3446d90403d55ef0735327c9fe61`.
**Audit basis:** direct source inspection of all 24 `mobile/app/**` files (22 screens + 2 layouts), `mobile/src/**`, `app/api/v2/**`, `lib/mobile/**`; local gates from `HOVIN-ENGINEERING-RECOVERY-REPORT.md` §3. **No staging backend, non-production Clerk session, or EAS/TestFlight run was available in this audit.**

## Evidence labels

| Label | Meaning |
|---|---|
| **VERIFIED** | Directly observed in source/root gate output or local Release simulator evidence. |
| **IMPLEMENTED — NOT YET VERIFIED** | Code path exists; no authenticated/staging/device execution proves it. |
| **PARTIAL** | Some steps or fields are implemented; named fields, actions, or continuity are missing. |
| **NOT IMPLEMENTED** | No mobile implementation and no mobile-callable governed backend action. |
| **FAILED** | Executed and returned a deny/non-zero result. |
| **BLOCKED** | Requires an owner decision, staging backend, non-production Clerk identity, or credential before it can be implemented or verified. |

## 1. Selective specialist-skill decision (VERIFIED — docs read, no skills installed)

`https://github.com/expo/skills` and `https://github.com/orbitextechlab/mobile-app-studio` were read-only reviewed against the verified dependency inventory (`Expo ~58.0.25`, `expo-router ~58.0.31`, React `19.3.0`, RN `0.88.1`, TypeScript `~6.0.3`, Vitest `^4.0.16`, `@clerk/expo ^4.15.1`, `expo-sqlite ~58.0.17`; no React Query/SWR/TanStack, no `@expo/ui`).

| Skill | Decision | Evidence / boundary |
|---|---|---|
| `expo-router` | **Use as guidance only** | SDK 56+ conventions (`NativeTabs`, `Stack.Title`, no direct `@react-navigation/*` imports) are largely compatible with Expo 58, but the established `Stack` + `Tabs` + `receivingTabs()` architecture is **VERIFIED** working on local Release simulator. No wholesale replacement without a demonstrated defect. |
| `expo-design-system` | **Use as guidance only** | Rule "detect and extend the existing token system, never introduce a second system" is authoritative. `mobile/src/theme/index.ts` is the single design system; no new colour/typography/theme source. |
| `expo-data-fetching` | **Use as guidance only** | `expo/fetch`, typed errors, four explicit UI states (loading/empty/success/error) align with `src/api/hovin.ts` (`HovinApiError`, fail-closed origin, 20 s abort). No axios, no React Query dependency added without approval. |
| `mobile-app-studio` (`flow-coverage.md`, `device-qa-playbook.md`) | **Use as QA methodology** | Journey coverage matrix and `xcrun simctl` device playbook drive §4 and `HOVIN-PROCUREMENT-JOURNEY-MATRIX.md`. Not installed in OpenCode (Claude Code-oriented). |
| `expo-native-ui` | **Structural checks only** | Recommends `@expo/ui`, `Color` from `expo-router`, `boxShadow`, SF Symbols, kebab-case file renames; `@expo/ui` is not installed and colour/theme changes are prohibited without owner approval. |
| `eas-simulator` | **Not used** | Remote EAS Simulators require a paid EAS plan and paid sessions; local macOS simulator already verified (`iPhone 17 Pro`, `4CBD0195-D1A9-4975-8AA0-68522E086168`). Use `xcrun simctl`. |

**No skill installed and no dependency upgraded** in this audit.

## 2. Complete screen inventory (24 files — VERIFIED source)

| Route | Workspace / gate | Data source | Primary action | Status |
|---|---|---|---|---|
| `app/_layout.tsx` | Root | Clerk publishable key, fonts, `LaunchSequence`, `LocaleProvider`, `PhoneProvider` | Launch gate, 8 s auth-stall release | **VERIFIED (code & local cold launch)** |
| `app/index.tsx` | Root gate | `useAuth()` | `isSignedIn` → `/(phone)`, else `/sign-in`; `/review` when visual-review flag | **VERIFIED (code, signed-out) / IMPLEMENTED — NOT YET VERIFIED (signed-in)** |
| `app/sign-in.tsx` | Public | Clerk `AuthView mode="signInOrUp"` | Prebuilt Clerk sign-in/up | **VERIFIED (signed-out OCR)** |
| `app/desk.tsx` | Desk | `PhoneProvider` | Open web desk, sign out, offline/error retry | **VERIFIED (code)** |
| `app/review.tsx` | Gated (`EXPO_PUBLIC_HOVIN_VISUAL_REVIEW=1`) | `src/review/fixtures.ts` | Fixture gallery for visual review | **VERIFIED (code) — fixture only, not live data** |
| `app/(phone)/_layout.tsx` | Authenticated tabs | `/api/v2/mobile/home` via `PhoneProvider` | Role-aware tabs from `receivingTabs()`, header account action, desk redirect | **VERIFIED (code) / IMPLEMENTED — NOT YET VERIFIED (authenticated)** |
| `app/(phone)/index.tsx` | Hotel / supplier / carrier home | `home`, `/api/v2/mobile/reorder`, draft cart | Server proposal + task deep links, reorder RFQ / stage cart | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/(phone)/work.tsx` | All phone workspaces | `home` | `hrefForTask()` deep links + `/catalog`, `/rfqs`, `/quotes`, `/orders`, `/requests` | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/(phone)/orders.tsx` | Hotel / supplier | `/api/v2/mobile/orders` | Open `/order/[id]` | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/(phone)/cart.tsx` | Hotel | SQLite `cart:draft`, `/api/v2/marketplace`, `POST /api/v2/rfq` | Stage lines, send RFQ per line; fresh `idempotencyKey` per attempt (retry gap W3) | **IMPLEMENTED — NOT YET VERIFIED / PARTIAL (retry gap)** |
| `app/(phone)/alerts.tsx` | Capability `notifications` | `/api/v2/notifications`, `POST /api/v2/notifications` | Mark read; **no deep-link routing from notification payload** | **PARTIAL** |
| `app/(phone)/handoff.tsx` | Hotel | `phone.queued` outbox count | AP handoff explanation + desk link; **no live GRN list** | **PARTIAL** |
| `app/(phone)/account.tsx` | Authenticated | `home.account` | Sign out, open desk; language toggle in `AccountSurface` (AR deferred) | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/(phone)/assistant.tsx` | Authenticated (hidden tab destination) | `askAssistant` (`/api/v2/assistant`) | Role-scoped assistant from `src/assistant/AssistantScreen.tsx`; server rejects `scope === 'public-llm'` | **IMPLEMENTED — NOT YET VERIFIED** (no client capability check on entry) |
| `app/(phone)/catalog.tsx` | Capability `catalog` | `/api/v2/marketplace` | Search, item sheet, `POST /api/v2/rfq` → `/rfqs` | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/(phone)/stock.tsx` | Capability `update-stock`, supplier | `POST /api/v2/supplier/stock` | Manual SKU stock update with cash/credit buffer check | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/(phone)/count.tsx` | Capability `receive` | `/api/v2/inventory/counts` | Barcode resolve → `PENDING_REVIEW` physical count | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/(phone)/funding-task.tsx` | Hotel / supplier | `/api/v2/funding/readiness`, SecureStore | Consent → funder handoff → member confirmation | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/quotes.tsx` | Capability `compare-quotes` | `/api/v2/quotes` | Compare anonymous quotes with all mapped `AnonymousQuote` fields and honest `INCOMPLETE` total; **no accept action** (desk boundary) | **IMPLEMENTED — NOT YET VERIFIED / PARTIAL (no accept)** |
| `app/rfqs.tsx` | `order:read` | `/api/v2/rfq` | RFQ list → `/quotes`; English-only `t()` keys (C-NAV-2 applied) | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/requests.tsx` | Capability `supplier-response` | `/api/v2/rfq` | Supplier RFQ inbox → `/respond/[rfqId]` | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/respond/[rfqId].tsx` | Capability `supplier-response` | `/api/v2/rfq`, `POST /api/v2/quotes`, SQLite draft | Draft-preserving quote submit; no `x-idempotency-key` but server conditional `respondedAt` claim returns 409 on duplicate; no queued retry | **PARTIAL** |
| `app/order/[id].tsx` | Carrier / hotel | `/api/v2/mobile/orders/[orderId]`, `POST /api/v2/mobile/delivery-code` | Checkpoint rail + 6-digit delivery code confirm | **IMPLEMENTED — NOT YET VERIFIED** |
| `app/receive/[orderId].tsx` | Capability `receive` | `/api/v2/mobile/receipts/[orderId]`, `/api/v2/evidence/files`, `POST /api/v2/grn` | Line-level receipt, GPS + photo gate, idempotent outbox | **IMPLEMENTED — NOT YET VERIFIED (staging/device)** |

Supporting non-route modules: `src/api/hovin.ts` (fail-closed origin, Clerk bearer, `HovinApiError`, 20 s abort), `src/session/usePhone.tsx` (`PhoneProvider`, account-scoped state, `flushGrns`), `src/sync/offlineQueue.ts` (SQLite outbox/drafts), `src/navigation/{openWork,receiving-tabs}.ts`, `src/screens/surfaces.tsx`, `src/components/ui.tsx`, `src/theme/index.ts`, `src/i18n/messages.ts`, `src/assistant/AssistantScreen.tsx` (routed at `app/(phone)/assistant.tsx`, hidden tab destination — **IMPLEMENTED — NOT YET VERIFIED**).

## 3. API boundary inventory (VERIFIED source)

Client methods in `mobile/src/api/hovin.ts` and their backend routes:

| Client method | Endpoint | Gate / note | Status |
|---|---|---|---|
| `identity`, `session`, `home`, `orders`, `order`, `deliveryCode`, `confirmDeliveryCode`, `reorder`, `catalog`, `createRfq`, `buyerRequests`, `quotes`, `supplierRequests`, `submitQuote`, `updateSupplierStock`, `notifications`, `markNotification`, `askAssistant` | `/api/v2/*` | `getActor()` / role / capability checks server-side; `createRfq`, `submitReceipt` send `x-idempotency-key`; `askAssistant` rejects `scope === 'public-llm'` | **IMPLEMENTED — NOT YET VERIFIED (staging)** |
| `receiptContext`, `submitReceipt`, `uploadReceiptPhoto`, `resolveBarcode`, `submitPhysicalCount`, `fundingTask`, `fundingConsent`, `fundingHandoff`, `fundingMemberConfirmed` | `/api/v2/mobile/receipts/*`, `/api/v2/grn`, `/api/v2/evidence/files`, `/api/v2/inventory/counts`, `/api/v2/funding/readiness` | GRN requires receiving role + `order:update`, GPS/photo gate, tenant-scoped evidence, idempotency dedupe, audit entries | **IMPLEMENTED — NOT YET VERIFIED (staging/device)** |
| **Not exposed on mobile** | `POST /api/v2/quotes/accept` | Exists server-side (`HOTEL`/`ADMIN`, `order:create`, `requireFinancialAccess`, sealed-response window, cost completeness, approval policy, atomic order create + audit + ledger) | **BLOCKED (mobile boundary decision)** — see §4 |
| **Not exposed on mobile** | `GET/POST /api/v2/po-journey/[correlationId]` | Exists server-side (role-pillar boundary, transition record) | **NOT IMPLEMENTED on mobile** — exact dependency identified |
| **Read-only, no client method** | `GET /api/v2/mobile/invoice-status?invoiceId=` | Explicit comment: *"There is no approval action here — invoice approval is not a governed workflow in this repository"*; requires `invoice:read`, `order:read`, hotel finance roles | **BLOCKED (backend governed action missing)** |
| **No mobile endpoint found** | External funder decision, settlement / audit history | Only `/api/v2/funding/readiness` onboarding handoff and read-only `auditTrail` inside `invoice-status` | **NOT IMPLEMENTED / BLOCKED** |

## 4. Lifecycle workflow map (Demand → Settlement/Audit)

| Stage | Mobile implementation | API dependency | Gap / label |
|---|---|---|---|
| 1. Demand / Product Discovery | Catalog search + category filter + anonymous item sheet; `home` reorder suggestions; device draft cart | `GET /api/v2/marketplace`, `GET /api/v2/mobile/reorder` | **IMPLEMENTED — NOT YET VERIFIED**. Cart is explicitly device-only and not submitted until user converts it. |
| 2. Supplier Selection | Supplier-neutral catalog; sealed anonymous quotes with quantity, delivery fee, tax, lead time, product name and server-known total only; `quotes.desk` states accept stays on desk | `GET /api/v2/quotes` | **IMPLEMENTED — NOT YET VERIFIED (staging)** — C-NAV-3 applied; supplier identity still sealed until desk acceptance; no mobile accept action (Stage 4). |
| 3. RFQ / Quotation | `POST /api/v2/rfq`, `/rfqs` (English-only), `/requests`, `/respond/[rfqId]` with SQLite draft | `/api/v2/rfq`, `POST /api/v2/quotes` | **PARTIAL** — C-NAV-2 applied; `POST /api/v2/quotes` server prevents duplicate responses via conditional `respondedAt` claim (409); stable `createRfq` / `clientSubmissionId` retry keys and quote-submit queued retry remain open (W3). |
| 4. Purchase Order | **No mobile accept action**; orders appear read-only after desk conversion | `POST /api/v2/quotes/accept` (server exists), `GET /api/v2/mobile/orders` | **BLOCKED / PARTIAL** — server intentionally seals supplier identity until invoice; whether mobile may call quote-accept is a product-boundary decision, not a missing HTTP route. `hotelAcceptedOrder` DTO would need boundary review. |
| 5. Order Confirmation | `GET /api/v2/mobile/orders/[id]` stage rail and checkpoints; delivery-code confirm for carrier | `/api/v2/mobile/delivery-code`, `POST /api/v2/mobile/delivery-code` | **IMPLEMENTED — NOT YET VERIFIED**. Carrier accept/decline stays on carrier portal by design. |
| 6. Delivery Tracking | `OrdersSurface`, `TrackingSurface`, `ProcurementStageRail`, `CheckpointRail`, notifications | `/api/v2/mobile/orders`, `/api/v2/mobile/orders/[id]`, `/api/v2/notifications` | **PARTIAL** — notification list has no payload-backed deep link into `/order/[id]` or `/receive/[orderId]`. |
| 7. GRN | `/receive/[orderId]` line-level received/accepted/reason/notes/batch/expiry/temperature, GPS + photo gate, upload, stable idempotency key, SQLite outbox flush | `/api/v2/mobile/receipts/[orderId]`, `/api/v2/evidence/files`, `POST /api/v2/grn` | **IMPLEMENTED — NOT YET VERIFIED (staging/device)**. `handoff.tsx` shows queued count and explanatory state only, not live GRN history. |
| 8. Invoice Validation | **No mobile screen or client method** | `GET /api/v2/mobile/invoice-status` (facts only; no governed approval endpoint) | **NOT IMPLEMENTED / BLOCKED** — exact dependency: a governed invoice-validation action endpoint with RBAC + Authority Matrix + audit snapshot. Do not simulate approval. |
| 9. Funding Options / External Funder Decision | `/funding-task` onboarding handoff to external partner app; `/api/v2/funding/readiness` | `/api/v2/funding/readiness` | **PARTIAL** — onboarding referral only, not order-level funding decision or factor rate/offer; no mobile call to `/api/v2/funding/check` or `/api/v2/funding/apply`. |
| 10. Settlement / Audit History | `invoice-status` returns bounded read-only `auditTrail` projection; no mobile consumer | `GET /api/v2/mobile/invoice-status`, `/api/v2/audit` | **NOT IMPLEMENTED** — no settlement status screen or tenant-scoped audit history screen on mobile. |

## 5. Risk, boundary and state findings

| ID | Finding | Label | Exact dependency / next step |
|---|---|---|---|
| W1 | (Resolved in source) `app/rfqs.tsx` inline Arabic ternaries replaced with English `t()` keys (C-NAV-2); `messages.ar` seam preserved. | **IMPLEMENTED — NOT YET VERIFIED (staging)** | Verify English-only strings on authenticated simulator with staging data; no further source change needed unless staging exposes a missing key. |
| W2 | (Resolved in source) `app/quotes.tsx` now passes mapped `AnonymousQuote` fields to `QuotesSurface`; `recordedTotalCost()` shows `cost.totalCost` only when `totalCostState === "KNOWN"`, otherwise `quotes.totalIncomplete`. | **IMPLEMENTED — NOT YET VERIFIED (staging)** | Verify against real `/api/v2/quotes` response; server acceptance remains desk-only (Stage 4). |
| W3 | Quote submission sends no `x-idempotency-key`, unlike `createRfq` and `submitReceipt`. **However** `POST /api/v2/quotes` already claims `rfqSupplierAccess.respondedAt` conditionally inside a transaction and returns `409` (`RFQ_RESPONSE_ALREADY_SUBMITTED`) on retry, so duplicate supplier quotes are already prevented server-side. Separate real gap (baseline): `createRfq` callers generated a fresh `Crypto.randomUUID()` per attempt and `submitPhysicalCount` a fresh `clientSubmissionId`. | **PARTIAL → retry keys fixed in source** | No ignored `x-idempotency-key` added to `submitQuote`. Instead: `rfqIdempotencyKey()` in `src/screens/cart-model.ts` drives cart lines (token = persisted `stagedAt`), direct catalog/reorder attempts reuse a pending key until success, and physical count reuses `clientSubmissionId`/`capturedAt`; server dedupe verified in `app/api/v2/rfq/route.ts:48-51,68` and `app/api/v2/inventory/counts/route.ts:39-47`. Quote-submit queued retry remains open. |
| W4 | (Implemented in source) Notifications now persist `targetType`/`targetId` (additive nullable columns + migration `20261224120000_notification_targets`), the API selects them, and the phone maps ORDER/RFQ targets to `/order/[id]`, `/quotes?rfqId=`, or `/respond/[id]` with a tested pure helper. | **IMPLEMENTED — NOT YET VERIFIED (staging)** | Migration must be applied to the target database **before** this code is deployed, or the notification query will fail. Then seed an ORDER-target notification and verify tap-through + read state on a non-production Clerk session. |
| W5 | `HandoffSurface` uses static explanatory copy plus queued outbox count; no confirmed-GRN list or variance display. | **PARTIAL** | Requires tenant-scoped GRN/variance read endpoint for mobile. |
| W6 | `AssistantScreen.tsx` is routed at `app/(phone)/assistant.tsx` (hidden tab destination reached from `HomeSurface.onOpenAssistant`). No client capability check on entry; server `/api/v2/assistant` rejects `public-llm` with `ASSISTANT_ACCOUNT_NOT_RESOLVED`. | **IMPLEMENTED — NOT YET VERIFIED** (minor client gate gap) | Optional capability gating on entry; verify role-scoped assistant with staging + non-production Clerk. Do not expose an ungrounded public-LLM assistant. |
| W7 | Signed-in path, `/api/v2/*` runtime, RBAC/Authority Matrix denials, GRN device flush, offline reconnect dedupe. | **BLOCKED** | Dedicated non-production Clerk test instance/session + staging backend + test tenants/roles. |
| W8 | Canonical EAS identity mismatch and failing `npm run test:mobile-source`. | **FAILED / BLOCKED** | Owner decision on §5.1 of `HOVIN-ENGINEERING-RECOVERY-REPORT.md`; `mobile/app.json` and `mobile-source-of-truth.json` untouched pending approval. |
| W9 | (Resolved) English `splash.quote` was non-empty on baseline and rendered under the wordmark. | **IMPLEMENTED — VERIFIED (non-review Release launch)** | Empty value applied; `LaunchSequence`/`BootSplash` skip the statement when blank; `messages.ar` untouched. Evidence `evidence-2026-12-24/journey-A-02-splash-empty-statement.png`. |
| W10 | Invoice approval, external funder decision, settlement/audit history have no governed mobile backend contract. | **NOT IMPLEMENTED / BLOCKED** | Backend spec + governed endpoints with Zod, RBAC, tenant scope, audit snapshots. Never simulate success. |
| W11 | `store` / catalogue taxonomy source of truth, solver minimum inputs/defaults, ETA eSeal, Paymob/OLIV/Fawry, ERP, carrier and funder integration owners/credentials remain unanswered. | **BLOCKED** | Owner/integration-owner decision; see `docs/hovin/release-validation-2026-12-22.md`. |
| W12 | (Resolved) `Button tone="chrome"` now uses the existing dark `colors.inkOnWhite` label on the light fill (≈13.4:1); blue/quiet tones unchanged. | **IMPLEMENTED — VERIFIED (simulator before/after)** | No further action; evidence in `HOVIN-JOURNEY-EVIDENCE-2026-12-24.md` §6 and `evidence-2026-12-24/before-A-*`/`after-A-*`. |
| W13 | (Resolved) English hotel tab label shortened to “Receipts”; Arabic label untouched; tab count/order/icons/badges unchanged. | **IMPLEMENTED — VERIFIED (simulator before/after)** | No further action; evidence `before-B-*`/`after-B-*`. |

## 6. What is demonstrable now vs what stays blocked

- **Demonstrable on local simulator (English-only, fixture or signed-out surfaces):** cold launch, Clerk signed-out surface, launch statement slot, visual-review journey screens (including full quote comparison fields and English-only RFQ strings), loading/empty/error/offline/denied state surfaces, Reduce Motion, role-tab classification, cart staging, deep-link mapping, offline draft/outbox unit behaviour. Captures: `docs/hovin/evidence-2026-12-24/` with the log in `HOVIN-JOURNEY-EVIDENCE-2026-12-24.md` §5. Local gates: 11 test files / 52 tests; `tsc --noEmit` clean.
- **Not demonstrable without staging/non-production Clerk:** any authenticated `/api/v2/*` data mutation, tenant-isolation denial, Authority Matrix decision, real GRN upload/flush, notification deep link against real payloads, invoice validation, funder decision, settlement/audit history.
- **No production-readiness claim** is made by this audit. The local TypeScript/Vitest/release-readiness gates do not prove staging, authenticated session, EAS/TestFlight, or store behaviour.
