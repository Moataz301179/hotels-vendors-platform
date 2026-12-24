# HOVIN Authenticated Staging E2E Plan — 2026-12-24

**Purpose:** reproducible, non-production verification of the buyer → supplier → receiving → finance journey.
**Rules:** no production identities, no real financial transactions, no Clerk dashboard changes, no EAS identity change. Every test result must be recorded as PASS / FAIL / BLOCKED with its artifact — a blocked test is never reported as passed.

## 1. Prerequisites (currently missing)

| # | Dependency | Status | Why it blocks |
|---|---|---|---|
| P1 | Dedicated **non-production Clerk instance** + publishable key + test users (hotel buyer, approver, receiver, supplier, carrier, admin) | **MISSING** | All authenticated screens and `/api/v2/*` calls need a real session; production Clerk must not be used. |
| P2 | Staging deployment of this repository with `EXPO_PUBLIC_HOVIN_API_ORIGIN` (HTTPS) and its own Neon branch/database | **MISSING** | Client `resolveOrigin()` is fail-closed and has no default host. |
| P3 | Tenant/role fixture set: 2 hotel tenants (A/B), 1 supplier tenant, 1 carrier tenant, departments, Authority Matrix policies, verified products with resolved evidence | **MISSING** | RBAC, tenant isolation, approval, and quote acceptance cannot be exercised without governed data. |
| P4 | Object storage path for receiving evidence (`POST /api/v2/evidence/files`) | **MISSING (staging config)** | GRN requires an uploaded photo id. |
| P5 | Sealed RFQ window controllable during the test (deadline in the past for selection; future for the sealed-window test) | **MISSING** | `POST /api/v2/quotes/accept` refuses while the window is open unless a single-supplier exception reason is recorded. |
| P6 | Notification seed data with target type/id | **CONTRACT IMPLEMENTED, DATA MISSING** | `Notification.targetType/targetId` + additive migration and API selection are in source; migration must be applied, then seed one ORDER-target alert. Deep-link tests remain blocked until then. |
| P7 | Governed invoice-validation and funder-decision endpoints | **NOT IMPLEMENTED** | Stages 8–10 cannot be tested; they must remain BLOCKED, not simulated. |

**Harness today:** local `iPhone 17 Pro` simulator (`4CBD0195-D1A9-4975-8AA0-68522E086168`), Release build, `xcrun simctl` screenshots, `npx vitest run` (11 files / 52 tests), `npx tsc --noEmit`, `node scripts/release-readiness.mjs`. Authenticated execution harness is ready; only P1–P3 are needed to start.

## 2. Execution setup (once P1–P3 exist)

```bash
cd mobile
# Staging origin must be injected at build time; never commit it.
EXPO_PUBLIC_HOVIN_API_ORIGIN="https://<staging-host>" \
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_<non-production>" \
npx expo run:ios --configuration Release -d <simulator-udid> --no-bundler
```

Evidence per step: `xcrun simctl io <udid> screenshot <step>.png`, API response captured from the app's error/state surface or staging logs, and the exact request id where available. Never record credentials, tokens, or PII in evidence files.

## 3. Test matrix

| # | Area | Steps | Expected | Artifacts | Status today |
|---|---|---|---|---|---|
| 1 | Clerk authentication | Launch → Sign in → email/OTP or SSO → land on `/(phone)` for the hotel identity; sign out → `/sign-in` | Session resolves; wrong-tenant account lands in its own workspace | screenshots, Clerk session id (non-secret) | **BLOCKED (P1)** |
| 2 | Hotel / supplier / carrier identities | Sign in as each role; record tabs, home card, available actions | Hotel: Receipts · Draft cart · Inspection · Variances · AP handoff. Supplier: RFQs · Fulfilment · Activity. Carrier: Shipments · Activity. No consumer strip. | 3 home screenshots | **BLOCKED (P1, P3)** |
| 3 | Tenant isolation + RBAC denial | Hotel A user calls an order belonging to Hotel B; supplier opens a hotel-only route; user without `order:create` opens catalog request | 403/404 with no cross-tenant data; no supplier identity leak | response codes + screenshots | **BLOCKED (P1–P3)** |
| 4 | RFQ creation + supplier response | Hotel stages 2 lines → Send RFQ; retry after airplane-mode interruption; supplier opens `/requests` → `/respond/[rfqId]` → submit quote; retry submit | One RFQ per intent (same key, `idempotent: true`); one supplier response (409 on duplicate); draft preserved offline | request ids, `idempotent` flag, 409 body | **BLOCKED (P2, P3)** |
| 5 | Quote comparison + buyer authorization boundary | Hotel opens `/quotes` for the RFQ; verifies product, quantity, delivery, tax, lead time, total state; attempts to find an accept action | Facts match the stored quote; `INCOMPLETE` shows no total; no mobile accept action (desk boundary) | screenshot + stored quote comparison | **BLOCKED (P2, P3)** |
| 6 | Purchase + receiving workflow | Desk converts a quote to an order → hotel phone shows it in Receipts/Inspection → `/receive/[orderId]` line entry | Order status and remaining quantity match server; no fabricated completion | order id, status rail screenshot | **BLOCKED (P2–P4)** |
| 7 | GRN upload + offline sync | Capture GPS + photo, submit offline, reconnect, force-refresh | One GRN queued, flushed once, duplicate retry deduped server-side; queued count returns to 0 | outbox counts before/after, GRN id, screenshot | **BLOCKED (P2–P4)** |
| 8 | Notification delivery + deep links | Trigger order transition; open Alerts; tap item | Unread badge clears; tap opens the related order/receipt | notification JSON + screenshot | **BLOCKED (P6 contract)** |
| 9 | Invoice validation | Open invoice status; attempt approval | Current endpoint is read-only; approval must report **NOT IMPLEMENTED**, never simulated | endpoint response + screenshot | **BLOCKED (P7)** |
| 10 | Funder decision + settlement | Open `/funding-task`; complete consent/handoff; check for order-level decision and settlement history | Onboarding referral only; no order-level funder decision or settlement screen exists | screenshots + handoff state | **BLOCKED (P7)** |

## 4. Pass criteria

- Every mutation is server-backed and auditable; no client-invented totals, suppliers, stock, or settlement.
- Idempotency proven by retrying a mutation after a lost response and observing no duplicate record.
- Denials produce no cross-tenant or pre-invoice supplier disclosure.
- Evidence file per step; a step without evidence is FAILED or BLOCKED, not PASS.
- No production data, credentials, or financial transactions used anywhere.

## 5. What can already run without staging

- `npx tsc --noEmit`, `npx vitest run`, `node scripts/release-readiness.mjs`.
- Signed-out Clerk surface and launch sequence on simulator.
- Visual-review fixtures for state/layout checks (clearly labelled as fixture data).
- `src/journeys/procurement-journey.spec.ts` contract checks for tab classification, deep links, RFQ key stability, quote honesty, and absence of unbuilt stages.
