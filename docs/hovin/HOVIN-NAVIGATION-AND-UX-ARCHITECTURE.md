# HOVIN Navigation & UX Architecture — 2026-12-24

**Scope:** English-only initial production release. Arabic translations, RTL layouts and Arabic-specific testing are deferred and **non-blocking**; the `LocaleProvider` / `Direction` / `t()` / `messages.en` + `messages.ar` seam is preserved. **No colour, typography or theme token may be changed without explicit owner approval** (`AGENTS.md`); all design references below use existing `mobile/src/theme/index.ts` tokens only.
**Repository:** `/Users/Moatazi/hotels-vendors-new`, branch `hovin/recovery-audit-20261222`, HEAD `2dff75eec87c3446d90403d55ef0735327c9fe61`.
**Basis:** source inspection of all 24 `mobile/app/**` files, `mobile/src/navigation/*`, `mobile/src/screens/surfaces.tsx`, `mobile/src/session/usePhone.tsx`, `mobile/src/i18n/messages.ts`, `app/api/v2/**`, `lib/mobile/**`, and local Release simulator evidence in `HOVIN-ENGINEERING-RECOVERY-REPORT.md` §3 & §8.

## Evidence labels
**VERIFIED** · **IMPLEMENTED — NOT YET VERIFIED** · **PARTIAL** · **NOT IMPLEMENTED** · **FAILED** · **BLOCKED** (definitions in `HOVIN-MOBILE-WORKFLOW-AUDIT.md`).

## 1. Navigation model (VERIFIED source)

```
app/_layout.tsx (fonts, LaunchSequence, LocaleProvider, PhoneProvider, Clerk)
  ├─ app/index.tsx ── isSignedIn ──► /(phone)  [IMPLEMENTED — NOT YET VERIFIED]
  │                 └─ else ───────► /sign-in  [VERIFIED signed-out OCR]
  ├─ app/sign-in.tsx (Clerk AuthView mode="signInOrUp")          [VERIFIED signed-out]
  ├─ app/desk.tsx (web desk, sign out, offline/error retry)      [VERIFIED code]
  └─ app/review.tsx (EXPO_PUBLIC_HOVIN_VISUAL_REVIEW=1 fixtures)  [VERIFIED code, fixture only]

app/(phone)/_layout.tsx — authenticated Tabs shell, desk redirect,
  BootSplash / offline / error states, header account action
  ├─ receivingTabs(workspace, canAlert, unread)  [single source of truth]
  └─ hidden destinations (href: null) reachable by router.push
```

**Critical route fact (VERIFIED):** every screen under `mobile/app/(phone)/` resolves at a **root path** — `/`, `/work`, `/orders`, `/cart`, `/alerts`, `/handoff`, `/account`, `/assistant`, `/catalog`, `/stock`, `/count`, `/funding-task`. `href: null` hides a tab from the bar; it does **not** disable `router.push(...)`. Capability enforcement therefore must be checked in each destination screen (server capability comes from `home.plan.capabilities`), not by tab visibility alone.

### 1.1 Receiving-state tab classification (`src/navigation/receiving-tabs.ts` — VERIFIED)

| Workspace | Visible tabs (order) | Rationale |
|---|---|---|
| `hotel` | `index` (Receipt queue) · `cart` (Draft cart) · `orders` (Inspect) · `alerts` (Exceptions, when `notifications`) · `handoff` (AP handoff) | Procurement/receiving state, not consumer commerce |
| `supplier` | `work` (Requests) · `orders` (Track) · `alerts` (Updates, when `notifications`) | Operational supplier state |
| `carrier-code` | `orders` (Shipments) · `alerts` (Updates, when `notifications`) | Fulfilment state |
| `desk` | Redirects to `/desk` | Phone does not host desk-only authority |

`Account` is a header action (`/account`), not a tab. The rejected consumer strip (`Home · Catalog · Orders · Alerts · Account`) remains explicitly rejected. Both the authenticated layout and `app/review.tsx` consume `receivingTabs()` so fixtures cannot drift from production.

### 1.2 Structural defect N1 — duplicate `cart` registration (RESOLVED IN SOURCE)

Baseline `app/(phone)/_layout.tsx` rendered `tabs.map(...)` including `name="cart"` (from `receivingTabs()`, `visible: isHotel`) **and** a second explicit `<Tabs.Screen name="cart" ...>` at lines 124–131. Duplicate screen names in one `Tabs` navigator create conflicting options/visibility registrations for the same route.

**Applied minimal fix (C-NAV-1):** deleted the explicit `cart` `<Tabs.Screen>` block; `tabs.map` supplies title, icons, and `href` (`undefined` when visible, `null` otherwise), with `receivingTabs()` as the single source of truth. Label: **IMPLEMENTED — NOT YET VERIFIED (authenticated tabs)**.

## 2. Destination & deep-link graph

| From | To | Trigger | Contract | Label |
|---|---|---|---|---|
| `app/index.tsx` | `/(phone)` or `/sign-in` | `useAuth().isSignedIn` | Clerk session | **IMPLEMENTED — NOT YET VERIFIED (signed-in)** |
| `/(phone)` header | `/account` | Header icon 44×44 | `home.account` | **IMPLEMENTED — NOT YET VERIFIED** |
| `/(phone)/index.tsx` | `/receive/[id]`, `/order/[id]`, `/respond/[id]`, `/quotes`, `/catalog`, `/desk` | `hrefForProposal(phone.home.proposal)` | `src/navigation/openWork.ts` | **IMPLEMENTED — NOT YET VERIFIED** |
| `/(phone)/work.tsx` | `/receive/[id]`, `/quotes`, `/respond/[id]`, `/order/[id]` | `hrefForTask(task)` | `src/navigation/openWork.ts` | **IMPLEMENTED — NOT YET VERIFIED** |
| `/(phone)/work.tsx` | `/catalog`, `/rfqs`, `/quotes`, `/orders`, `/requests` | Explicit links | Static paths | **IMPLEMENTED — NOT YET VERIFIED** |
| `/(phone)/catalog.tsx` | `/rfqs` (after `POST /api/v2/rfq`) | Request action | `createRfq` sends `x-idempotency-key` (fresh UUID per attempt; W3 retry gap) | **IMPLEMENTED — NOT YET VERIFIED / PARTIAL (retry gap)** |
| `/(phone)/cart.tsx` | `/rfqs?highlight=<id>` | Send RFQ per staged line | `createRfq` sends `x-idempotency-key` (fresh UUID per attempt; W3 retry gap) | **IMPLEMENTED — NOT YET VERIFIED / PARTIAL (retry gap)** |
| `/rfqs` | `/quotes?rfqId=<id>&name=<name>` | Row press | `quotes()` | **IMPLEMENTED — NOT YET VERIFIED** |
| `/requests` | `/respond/[rfqId]` | Row press | `supplierRequests()` | **IMPLEMENTED — NOT YET VERIFIED** |
| `/orders` | `/order/[id]` | Row press | `order(id)` | **IMPLEMENTED — NOT YET VERIFIED** |
| `/(phone)/handoff.tsx` | `/desk` | Desk link | `phone.queued` count | **PARTIAL** (no live GRN list) |
| `/(phone)/alerts.tsx` | **No destination** | `markNotification` only | No target type/id in `PhoneNotification` | **PARTIAL** (deep-link blocked on payload contract) |
| `HomeSurface` `onOpenAssistant` | `/assistant` | Home action | `app/(phone)/assistant.tsx` → `AssistantScreen`; server rejects `public-llm`; no client capability check on entry | **IMPLEMENTED — NOT YET VERIFIED** |

### 2.1 Proposal/task mapping gap (VERIFIED)
`hrefForProposal()` handles `receive`, `confirm-code`, `track`, `respond`, `compare`, `request`, `desk`; `hrefForTask()` handles `receive`, `quotes`, `respond`, `tracking`, `code`, `fulfill`. `ProposalAction` also includes `"wait"` (returns `null`, correct). No route exists for invoice validation, funder decision or settlement/audit history.

## 3. Shared UX state contract (four explicit states — VERIFIED pattern)

Every data screen uses the same state machine: `loading` → `ready` (including honest empty state) → `offline` (retry) → `error` (retry). Offline/error classification uses `isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0)` with `HovinApiError` carrying HTTP status + code and a 20 s abort in `src/api/hovin.ts`.

| Surface | Loading | Empty | Offline | Error | Denied | Label |
|---|---|---|---|---|---|---|
| `/(phone)/_layout.tsx` | `BootSplash` | n/a | `ScreenState` + `HTTP <status> <code>` + retry / switch account | same | desk redirect (`workspace === "desk"`) | **VERIFIED code** |
| `/(phone)/index.tsx` | `BootSplash` via layout | server-provided empty | layout / inline | layout / inline | capability-gated actions | **IMPLEMENTED — NOT YET VERIFIED** |
| `/(phone)/catalog.tsx`, `/rfqs`, `/quotes`, `/requests`, `/orders` | `ScreenState` loading | `Notice` empty | `ScreenState` offline + retry | `ScreenState` error + retry | permission/capability `ScreenState` | **IMPLEMENTED — NOT YET VERIFIED** |
| `/respond/[rfqId]` | loading | empty | offline | error | capability gate; SQLite draft preserved; server 409 duplicate guard | **PARTIAL** (no queued retry; no stable client key) |
| `/receive/[orderId]` | loading | empty | offline + outbox | error + outbox | receiving role + `order:update` server gate | **IMPLEMENTED — NOT YET VERIFIED** |
| `/order/[id]` | loading | empty | offline + retry | error + retry | carrier scope from server | **IMPLEMENTED — NOT YET VERIFIED** |
| `/alerts` | loading | empty | offline | error | capability `notifications` | **PARTIAL** |

**No success is simulated.** Where backend facts are absent (`quotes.desk`, `orders.sealed`, `handoff`, `funding-task`), the UI states the boundary explicitly rather than fabricating completion.

## 4. Shared components & information architecture

| Module | Role | Status |
|---|---|---|
| `src/components/ui.tsx` (`Page`, `T`, `Button`, `Notice`, `Row`, `Group`, `Status`, `ScreenState`, `Wordmark`) | Primitives and state screens; no business logic | **VERIFIED code** |
| `src/screens/surfaces.tsx` (`HomeSurface`, `CartSurface`, `RfqSurface`, `QuotesSurface`, `OrdersSurface`, `TrackingSurface`, `ReceiveSurface`, `SupplierSurface`, `FundingSurface`, `AlertsSurface`, `HandoffSurface`, `AccountSurface`, `CatalogSurface`) | Shared role-aware surfaces consumed by routes and visual-review fixtures | **VERIFIED code**, field-completeness gaps noted below |
| `src/navigation/receiving-tabs.ts`, `openWork.ts` | Single-source tab classification + deep-link map | **VERIFIED code** |
| `src/sync/offlineQueue.ts` | SQLite outbox for GRNs, drafts for cart / physical count / quote | **VERIFIED unit tests** |
| `src/theme/index.ts`, `src/i18n/messages.ts` | Single token system and translation-ready seam | **VERIFIED**; no colour changes |
| `src/assistant/AssistantScreen.tsx` | Role-scoped assistant screen at hidden destination `/assistant` | **IMPLEMENTED — NOT YET VERIFIED** |

### 4.1 Component-level gaps to close (controlled, reversible)
1. **C-NAV-1 — Duplicate `cart` `<Tabs.Screen>` (applied):** removed the second explicit registration in `app/(phone)/_layout.tsx`; `tabs.map` + `receivingTabs()` remain the single source of truth. **IMPLEMENTED — NOT YET VERIFIED (authenticated tabs)**.
2. **C-NAV-2 — English-only cleanup of `app/rfqs.tsx` (applied):** inline `arabic ? ... : ...` ternaries replaced with `t()` keys added to `messages.en`; `messages.ar` seam untouched, `t()` falls back to English for untranslated keys. **IMPLEMENTED — NOT YET VERIFIED (staging)**.
3. **C-NAV-3 — Richer quote comparison (applied):** `RecordedQuote` / `QuotesSurface` now display the already-typed `AnonymousQuote` fields (`quantity`, `deliveryFee`, `taxAmount`, `leadTimeDays`, `rfq.product.name`, `cost.totalCost` only when `totalCostState === "KNOWN"`, otherwise `quotes.totalIncomplete`); `app/quotes.tsx` passes them; `recordedTotalCost()` unit-tested. **IMPLEMENTED — NOT YET VERIFIED (staging)**.
4. **C-NAV-4 — `/assistant` entry gate (optional, not applied):** `app/(phone)/assistant.tsx` exists and `askAssistant` already rejects `scope === 'public-llm'` with `ASSISTANT_ACCOUNT_NOT_RESOLVED`; `home.plan.capabilities` has no assistant capability to test against, so a speculative client gate would risk false denials. Left to server enforcement. **NOT APPLIED (rationale recorded)**.
   **R-1 (applied):** `/respond/[rfqId]` offline/error states now retry, and a 409 from `POST /api/v2/quotes` renders the `quote.conflict` message with the draft preserved. **IMPLEMENTED — NOT YET VERIFIED (staging)**.
5. **C-NAV-5 — Notification deep links (implemented):** `Notification` gains nullable `targetType`/`targetId` (migration `20261224120000_notification_targets`), the service persists the entity target and the API selects it; `src/navigation/notificationLinks.ts` maps ORDER/RFQ targets by workspace and `AlertsSurface` opens them. **IMPLEMENTED — NOT YET VERIFIED (staging; migration must run before deploy)**.
6. **C-NAV-6 — GRN / AP handoff live history:** requires tenant-scoped GRN/variance read endpoint. **BLOCKED (backend endpoint)**.

## 5. UX refinement principles (no colour changes)
- **Honest boundary copy:** cart = device draft, not submitted; quotes = anonymous recorded responses, acceptance stays on desk; funding-task = external funder handoff, not an order-level funding decision.
- **One system:** reuse `src/theme/index.ts` and `src/components/ui.tsx`; no new colour tokens, no gradient backgrounds, no theme overrides.
- **Receiving-density hierarchy:** status labels and exceptions precede marketing copy; data tables/rows and checkpoints are primary; `Page` equal edges and medium-high density.
- **Reduce Motion:** `LaunchSequence` terminates in the settled wordmark state; no animation is required to reach any action.
- **English-only release:** no inline Arabic strings in rendered screens; `messages.ar` remains as a deferred seam only.

## 6. Verification status of this architecture
- **VERIFIED:** route inventory, tab classification, deep-link map, shared state pattern, cold-launch signed-out surface, English-only RFQ/quotes surfaces and role-tab strip on local Release simulator (`docs/hovin/evidence-2026-12-24/`, log in `HOVIN-JOURNEY-EVIDENCE-2026-12-24.md` §5), local TypeScript/Vitest (11 files / 52 tests, including `src/journeys/procurement-journey.spec.ts`)/release-readiness gates.
- **IMPLEMENTED — NOT YET VERIFIED:** every authenticated tab and destination against staging `/api/v2/*` data and a non-production Clerk session.
- **BLOCKED:** signed-in skip-to-home, staging RBAC/tenant isolation, real GRN flush, notification deep-link payload, invoice validation, external funder decision, settlement/audit history, canonical EAS identity reconciliation.
- **No production-readiness claim** is made. See `HOVIN-PROCUREMENT-JOURNEY-MATRIX.md` for journey-level evidence and `HOVIN-MOBILE-WORKFLOW-AUDIT.md` §5 for W1–W11 risk register.
