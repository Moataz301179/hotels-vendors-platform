# PG-03 — Authenticated Procurement Lifecycle (completion evidence)

**Date:** 2026-12-25
**Workspace:** `/Users/Moatazi/hotels-vendors-new`
**Branch/HEAD:** `hovin/recovery-audit-20261222` @ `e43979fb4` + local uncommitted working changes (PG-09 + PG-03). No push, merge, deploy, production migration or production data change was performed.
**Local test database:** `hv_pg03_e2e` on `127.0.0.1:55432` (fresh local Postgres baseline via `scripts/setup-test-db.sh`; never the production Neon URL).

## Classification

| Area | Status |
|---|---|
| Authenticated procurement lifecycle through the real Next.js app (proxy.ts + Clerk middleware + server pages + route handlers) on local Postgres | **VERIFIED** |
| Genuine Clerk test-instance authentication (7 real sessions, role/tenant checks, sign-out, revoked-session-after-expiry) | **VERIFIED** (test instance only, not production/staging identity) |
| Lifecycle functional gaps (supplier invoice UI, shipping-inclusive invoice matching, ON_HOLD discrepancy revalidation, AP row re-selection bug, protected page prefixes) | **IMPLEMENTED + VERIFIED** |
| Unit, integration, full regression, ESLint, Prisma validate, TypeScript, PG-09 browser regression | **VERIFIED** |
| Live staging/production lifecycle with real external ETA clearance, real licensed funder decision, real PSP payment confirmation | **NOT TESTED / EXTERNAL** — local boundary fixtures were used and are labelled below |
| Physical-device offline receiving (airplane-mode GRN/idempotency matrix) | **NOT TESTED / BLOCKED** — requires device/emulator (tracked with PG-04) |

PG-03 acceptance criteria are met for the authenticated application lifecycle in the local verification environment. Staging/production external integrations and real-device offline receiving remain explicitly outside this proof.

## 1. Genuine Clerk authentication path (PG-09 gap closed)

- **What was used:** the Clerk **test instance** already configured in local `.env.local` (`pk_test_…` / `sk_test_…`; frontend host `probable-locust-9748.clerk.accounts.dev`) and existing `+clerk_test` test identities. No production Clerk account or secret was touched; secrets are never printed or written to evidence.
- **Supported mechanism:** `@clerk/testing/playwright` `clerkSetup()` (testing token via Clerk Backend API) + `clerk.signIn({ emailAddress, page })` ticket strategy (`signInTokens.createSignInToken` in the Clerk Backend on the test instance). The harness passes `frontendApiUrl` derived at runtime from the publishable key because the bundled helper's automatic parse produced an invalid URL.
- **No shortcuts:** no authentication cookies were manufactured, `proxy.ts`/Clerk middleware was not bypassed or weakened, and the blank `.auth/*.json` placeholder states were not reused.
- **Real sessions verified:** `__session` cookies were issued by Clerk for the test identities and `/api/v2/me` returned the expected DB-bound identity/role for:
  - HOTEL buyer (`GM`, department-scoped, NOT the designated approver)
  - HOTEL designated approver (`GM`, policy `primaryApproverId`)
  - HOTEL finance controller (`FINANCIAL_CONTROLLER`)
  - HOTEL receiving clerk (`RECEIVING_CLERK`)
  - SUPPLIER clerk (`CLERK`, bound to `supplierId`)
  - FACTORING funder user (`OWNER`, bound to test funder company)
  - other-tenant HOTEL owner (`OWNER`, separate tenant)
- **Unauthenticated / invalid session probes:**
  - no cookies: `GET /api/v2/orders` → `401`; `GET /payables` → redirect `/login?redirect_url=%2Fpayables`.
  - real Clerk `signOut`: `/api/v2/me` before `200`, protected API after `401`, `/payables` → `/login`.
  - real Clerk session revocation via Backend API (`sessions.revokeSession`) then waiting for the short-lived `__session` JWT `exp` (Clerk TTL 60s in this instance): API → `401`, `/orders` → `/login`. Note: immediately after revocation the already-issued JWT remained verifiable until its `exp` (observed Clerk short-lived token behavior, not an application bypass); after expiry the revoked session was refused.

## 2. Lifecycle code changes (safe repairs, no invented shortcuts)

1. **Invoice matching basis consistency — `lib/accounting/payables.ts`**
   - `POST /api/v2/invoices` requires the supplier invoice `subtotal` to equal the locked order merchandise subtotal **plus delivery** (`subtotal + shippingCost`). `createPayableForInvoice` previously compared that subtotal only to accepted GRN merchandise value, so a fully accepted order with delivery cost was wrongly held `ON_HOLD`.
   - `classifyInvoiceMatch` now accepts an explicit `shippingCost`; the billing basis is `acceptedGrnValue + shippingCost`. `Payable.acceptedGrnValue` continues to store the merchandise-only accepted GRN value. Discrepancy text includes “plus delivery X” when delivery > 0; existing no-delivery wording is unchanged.
   - Shared `evaluateInvoiceAgainstReceipts()` now serves creation and revalidation so both paths use the identical rule.
2. **ON_HOLD discrepancy recovery — `revalidatePayable` + `PATCH /api/v2/payables/[payableId]`**
   - Existing UI/API told users to “resolve the discrepancy before approval” but provided no mechanism after receipts changed (partial delivery completing, rejected delivery re-received).
   - Added `REVALIDATE`: re-runs the same invoice-to-receipt match from current accepted GRNs + locked delivery; matched → `PENDING_APPROVAL / MATCHED`; still mismatched → remains `ON_HOLD / DISCREPANCY` with refreshed reason. It never approves the payable, refuses approved/settled payables (`409 PAYABLE_NOT_REVALIDATABLE`), is idempotent when unchanged, and writes audit `PAYABLE_REVALIDATED`. Allowed for `PAYABLE_READ_ROLES` or platform `ADMIN` (same gate as reconciliation).
3. **Supplier invoice submission UI — `components/v2/invoices-client.tsx` + `app/(app)/invoices/page.tsx`**
   - Added a supplier-only “Record an invoice against a confirmed order” form for confirmed/guaranteed orders. Selecting an order pre-fills the locked basis (merchandise + delivery subtotal, VAT, total); all fields remain editable so server-side `INVOICE_BASIS_MISMATCH` rejection can occur and be shown.
   - Successful submission shows invoice ID/status/ETA state; invoice rows now show the invoice ID; HOTEL/ADMIN see a “Create payable” link to `/payables?invoiceId=…`.
4. **AP UI repairs — `components/v2/payables-client.tsx`, `app/(app)/payables/page.tsx`**
   - Added “Revalidate match” action for pre-approval payables; clearer “Payment records” wording (only externally confirmed `PAID` + `paidAt` rows count); prefill of invoice ID from query string.
   - Fixed a real UI bug: clicking the already-selected payable row cleared the detail panel and never re-fetched it; row selection now uses a detail reload nonce.
5. **Edge protection / navigation — `lib/security/protected-page-routes.ts`, `lib/dashboard/role-navigation.ts`**
   - Added `/invoices`, `/payables`, `/po-journey` to protected page prefixes so `proxy.ts` gates them at the edge consistently with server guards (public-route overmatch tests still pass).
   - Added supplier “Invoices” navigation entry beside ETA records.
6. **Tests — `tests/p0/payables-lifecycle.spec.ts`**
   - Added shipping-inclusive match tests (MATCHED and ON_HOLD), revalidation tests (matched transition, still-mismatched hold, approved refusal), and API role test for `REVALIDATE`.

## 3. Local verification fixture and harness

- **`scripts/testing/pg03-e2e-fixture.mjs`** (local-only, `hv_pg03_e2e` only):
  - tenants: platform, Red Sea Grand hotel group, Nile supplier, Delta funder, carrier, other-tenant hotel;
  - roles/permissions incl. `order:create/read/approve/confirm/update`, `quote:submit`, `finance:read/manage`;
  - hotel property, procurement department + category access, **ACTIVE credit facility + credit line** (required by the APPROVED gate), approval policy designating the approver (not the buyer), authority rule, funder readiness record;
  - verified supplier + active product with resolved source evidence + publishable media, verified product evidence record;
  - factoring company with verified FRA network-licence evidence;
  - Clerk-bound users with exact test-instance `clerkUserId`/email mappings.
- **`scripts/testing/pg03-clerk-e2e.mjs`** (local-only, self-contained):
  - drops/creates `hv_pg03_e2e` (local host guard), runs `scripts/setup-test-db.sh`, seeds fixture, spawns real `next dev -p 3103` with local `DATABASE_URL`, signs in real Clerk test sessions, drives the rendered UI with Playwright Chrome, verifies DB independently via `pg`, writes screenshots + JSON report to `docs/release-readiness/evidence/pg03/`, then terminates the server.
  - Re-run: `node scripts/testing/pg03-clerk-e2e.mjs` (approx. 2 min including the 60s session-token expiry check).

## 4. Exact commands and actual results (2026-12-25)

| Command | Result |
|---|---|
| `DATABASE_URL=postgresql://postgres@127.0.0.1:55432/hovin_staging npx prisma validate` | PASS — schema valid |
| `npx tsc --noEmit` | PASS (exit 0) |
| `npm run test:unit` | PASS — 10 files / 73 tests |
| `npm run test:solver` | PASS — 9 files / 71 tests |
| `npm run test` | PASS — 256 files / 1353 tests (includes AP, procurement, order, GRN, invoice, funding suites) |
| `DATABASE_URL=postgresql://postgres@127.0.0.1:55432/hv_audit_scratch_20261225 HV_RUN_DB_INTEGRATION=1 HV_EXPECT_NETWORK_LEDGER_IMMUTABILITY=0 npx vitest run --config vitest.integration.config.ts` | PASS — 9 files / 53 tests (includes `procurement-lifecycle.spec.ts`, RFQ cycle, GRN, ledger, ERP export, funder boundaries) |
| `npx eslint 'app/(app)/invoices/page.tsx' 'app/(app)/payables/page.tsx' 'app/api/v2/payables/[payableId]/route.ts' app/api/v2/payables/route.ts components/v2/command-palette.tsx components/v2/invoices-client.tsx components/v2/payables-client.tsx lib/accounting/payables.ts lib/dashboard/role-navigation.ts lib/security/protected-page-routes.ts lib/v2-auth.ts tests/p0/payables-lifecycle.spec.ts scripts/testing/pg03-clerk-e2e.mjs scripts/testing/pg03-e2e-fixture.mjs scripts/testing/pg09-browser-verify.mjs` | PASS — 0 errors, 0 warnings |
| `node scripts/testing/pg09-browser-verify.mjs` | PASS — 21/21 (PG-09 regression after UI changes) |
| `node scripts/testing/pg03-clerk-e2e.mjs` | PASS — 43/43 (report `docs/release-readiness/evidence/pg03/browser-verification.json`) |

## 5. Browser verification coverage (43 checks, all passed)

All checks ran in headless Google Chrome against the real rendered Next.js application (`http://127.0.0.1:3103`), real Clerk sessions, real route handlers and real local Postgres rows.

- **Case A — full lifecycle (A1–A22):** buyer RFQ from catalogue → supplier quote → buyer early-selection exception → unauthorized buyer approval rejected (`APPROVAL_DELEGATE_REQUIRED`, order remains `PENDING_APPROVAL`) → designated approver approves → supplier accepts (`SUPPLIER_ACCEPTED`) → hotel selects verified funder → funder declines (`SUPPLIER_ACCEPTED`, unguaranteed) → retry selection + funder accepts (`CONFIRMED`, guarantee reference) → supplier records invoice via new UI (`DRAFT / ETA PENDING`) → duplicate invoice rejected 409 (one row) → dispatch blocked `ETA_CLEARANCE_REQUIRED` → external ETA fixture applied → dispatch retry `IN_TRANSIT` → partial receipt 2/4 (`PARTIALLY_DELIVERED`) → AP create from invoice held `ON_HOLD` (`420.00` invoice vs `200.00` accepted + `20.00` delivery) → final receipt 2/4 (`DELIVERED`, supplier fee document) → Revalidate match → `PENDING_APPROVAL / MATCHED` → unauthorized buyer AP approve 403 → finance controller approves (`APPROVED`, 476) → unconfirmed `UNPAID`/`PENDING` payment rows shown but excluded from reconciliation → externally confirmed payment 200 → `PARTIALLY_PAID`, remaining 276 → externally confirmed payment 276 → `PAID`, remaining 0 → duplicate create-from-invoice idempotent (one payable).
- **Case B — rejected GRN + retry (B1–B5):** second order confirmed/guaranteed/invoiced/dispatched → receipt with 2 received, 0 accepted, reason → GRN `REJECTED`, order `PARTIALLY_DELIVERED` → payable created from rejected-only receipt held `ON_HOLD` (“No accepted goods receipt…”) → retry receipt 2/2 accepted → order `DELIVERED` → Revalidate → `PENDING_APPROVAL / MATCHED` (`240 + 15 = 255`).
- **Case C — price/quantity discrepancy (C1–C4):** supplier edits invoice subtotal +10 → server rejects `409 INVOICE_BASIS_MISMATCH`; corrected submission persists once → receipt 4 received / 3 accepted / 1 rejected → payable `ON_HOLD` discrepancy 80 (`330` vs `240 + 10`) → approve returns `409 PAYABLE_NOT_APPROVABLE` and button disabled → Revalidate keeps `ON_HOLD / DISCREPANCY`.
- **Authorization/tenant/session (AUTH1–AUTH5):** other-tenant orders list empty, order detail/patch 404, payable detail/create 404, payable list empty; supplier AP API 403 and `/payables` redirects `/dashboard?access=denied`; unauthenticated API 401 + `/payables` → `/login`; Clerk sign-out ends session (401 + login redirect); revoked session after token expiry 401 + `/orders` → `/login`.
- **Independent DB verification (DB1–DB5):** Order A `DELIVERED`, guaranteed, 2 accepted GRNs, fee document `feeBase 400.00 / rate 1.00 / fee 4.00`; payable A `PAID` with approved/paid 476 and audit kinds `PAYABLE_CREATED`, `PAYABLE_REVALIDATED`, `PAYABLE_APPROVED`, `PAYABLE_RECONCILED`; Order B `DELIVERED` with GRNs `[REJECTED, ACCEPTED]`; Order C `PARTIALLY_DELIVERED` with payable `ON_HOLD / DISCREPANCY`; network transaction ledger `eventCount = 13` for order A.

### Screenshots and machine-readable evidence (`docs/release-readiness/evidence/pg03/`)

- `01-rfq-quote-selected.png` — buyer sourcing workspace after RFQ/quote/selection
- `01b-unauthorized-approval.png` — buyer order approval rejection alert
- `02a-supplier-invoice-recorded.png` — supplier invoice form with recorded invoice
- `02-ap-reconciled-paid.png` — finance controller AP detail: `PAID`, payment records (UNPAID/PENDING excluded), reconciliation basis/GRN lines, audit trail
- `03a-partial-receipt.png` — receiving clerk partial receipt view
- `03-discrepancy-held.png` — quantity-discrepancy payable held `ON_HOLD`, approve disabled
- `04a-payable-approved.png` — approved payable detail
- `04-buyer-marketplace.png`, `05-funding-workflow.png`, `06-supplier-invoices.png`, `07-receiver-orders.png` — role workspaces
- `05a-rejected-grn.png` — rejected GRN order view
- `browser-verification.json` — 43-result machine-readable report with transport and external-boundary notes

## 6. External boundaries explicitly labelled in this proof

1. **Clerk:** test instance `probable-locust-9748.clerk.accounts.dev` with existing `+clerk_test` identities and supported ticket sign-in. Not a production or staging identity proof; no real user data.
2. **Funder decision:** exercised through the test-instance funder account and the real funding UI/route; this is a local test-instance action, **not** a real licensed lender approval or funding commitment.
3. **ETA clearance:** the local runner first proved dispatch is rejected with `ETA_CLEARANCE_REQUIRED`. It then applied a direct local DB fixture (`etaStatus=ACCEPTED`, fixture UUID/signature) solely to unlock downstream delivery/GRN/AP testing. This is **not** a real ETA submission or clearance.
4. **Payments:** HV exposes no payment execution route. `UNPAID`/`PENDING`/`PAID` `Payment` rows were inserted directly into local Postgres as external-provider confirmation fixtures; only `PAID` with `paidAt` counted in reconciliation. No real PSP was called and no payment was executed by HV.
5. **Carrier/logistics:** browser journey covered supplier dispatch with committed delivery time and receiving-clerk GRN acceptance; carrier assignment/shipment route transitions are covered by the existing integration suite (`procurement-lifecycle.spec.ts`) rather than re-driven in browser.

## 7. Changed/added file inventory for PG-03 (on top of preserved PG-09 changes)

Modified:
- `lib/accounting/payables.ts` — shipping-inclusive match basis, shared `evaluateInvoiceAgainstReceipts`, `revalidatePayable`
- `app/api/v2/payables/[payableId]/route.ts` — `REVALIDATE` action + role gate
- `components/v2/payables-client.tsx` — Revalidate action, row re-selection detail fix, payment-record wording, prefill prop
- `app/(app)/payables/page.tsx` — searchParams `invoiceId` prefill
- `components/v2/invoices-client.tsx` — supplier invoice submission form, invoice ID display, Create-payable link, role prop
- `app/(app)/invoices/page.tsx` — pass authenticated actor role
- `lib/security/protected-page-routes.ts` — protect `/invoices`, `/payables`, `/po-journey`
- `lib/dashboard/role-navigation.ts` — supplier Invoices entry
- `tests/p0/payables-lifecycle.spec.ts` — shipping match + revalidation + role tests (23 tests total)

Added:
- `scripts/testing/pg03-clerk-e2e.mjs`
- `scripts/testing/pg03-e2e-fixture.mjs`
- `docs/release-readiness/PG-03-AUTHENTICATED-PROCUREMENT-LIFECYCLE.md`
- `docs/release-readiness/evidence/pg03/*.png` + `browser-verification.json`

Existing PG-09 files remain intact (see `PG-09-ACCOUNTS-PAYABLE.md`).

## 8. Remaining external dependencies (not closed by this proof)

1. **Live staging/production E2E** with real external ETA submission/clearance, real licensed funder decision, real PSP payment confirmation and production/staging Clerk identities. Requires owner/authorized staging access, ETA credentials, funder/PSP sandbox credentials, and deploy/migration approval.
2. **Physical-device offline receiving** (airplane-mode GRN creation/retry/idempotency) — tracked under PG-04; requires Android device/emulator or EAS build access.
3. **Production migration `20261224150000_accounts_payable` + deploy** — local staging only; guarded production workflow + Neon backup pending owner.
4. **Carrier/shipment real-provider integration** — existing local route/integration coverage only; real carrier confirmation remains external.
