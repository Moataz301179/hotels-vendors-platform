# PG-09 — Accounts Payable operator UI (completion evidence)

**Date:** 2026-12-25
**Branch:** `hovin/recovery-audit-20261222` (uncommitted local working changes on top of `e43979fb4`)
**Scope:** Connect existing Accounts Payable backend/DB/domain logic (`lib/accounting/payables.ts`, `app/api/v2/payables*`, `Payable`/`Invoice`/`Payment`/`CreditNote`/`AuditLog` models) to an authorized operator UI. No production access, no push/merge/deploy, no visual palette/theme changes.

## Classification

| Area | Status |
|---|---|
| AP operator UI + API/DB integration (authorized roles, real DB records, filters/search/pagination, detail/relationships, approve/reconcile/create-from-invoice, duplicate prevention, invalid transitions, cross-tenant isolation, audit trail) | **VERIFIED** in local sandbox DB (`hv_credit_sandbox`) with rendered Chromium browser evidence |
| Existing AP unit/route tests + full regression suite + isolated DB integration suite | **VERIFIED** |
| Real Clerk-authenticated HTTP browser path through `proxy.ts` (next dev :3100) | **BLOCKED** — `.auth/*.json` contain blank placeholder cookies; no valid non-production Clerk test session available; fake cookies were not minted and `proxy.ts` auth controls were not suppressed |
| Reporting/Solver UI surfaces mentioned in the original PG-09 gap wording | **NOT TESTED / NOT BUILT** — outside the AP slice completed here |
| External PSP/payment execution and provider confirmation | **NOT APPLICABLE / EXTERNAL** — HV records operational state only; no payment is initiated or marked paid by this module. External confirmed `Payment` rows and issued `CreditNote` rows remain the only settlement evidence |

## What was implemented

- **Route:** `app/(app)/payables/page.tsx` — server-guarded with `requireActorRole(["HOTEL","ADMIN"])`, renders the operator UI inside the existing app shell.
- **UI:** `components/v2/payables-client.tsx` + `components/v2/payables.module.css` — overview/summary metrics (open records, outstanding, overdue, on hold), table list, search/status/due filters, Apply/Clear, pagination (`take`/`skip` supported by API), detail panel (status, validation/discrepancy reason, supplier, property, invoice, order, invoice total, accepted GRN, approved amount, confirmed paid, credit notes, remaining, due date, approver), actions (Approve payable for PENDING_APPROVAL only; Refresh reconciliation), confirmed payments list, credit notes list, reconciliation basis (evidence strings + accepted GRN line items), and audit trail (kind/action, actor role/id, timestamp, entity). Loading/empty/error/notice states and disabled states included.
- **Navigation:** `lib/dashboard/role-navigation.ts` and role-gated command-palette entry in `components/v2/command-palette.tsx` (AP shown for HOTEL/ADMIN only).
- **AP list/create API:** `app/api/v2/payables/route.ts` — tenant/role-scoped list with `status`, `q`, `due` (`overdue`, `due_7d`), `take`, `skip`, plus summary aggregation; POST creates a payable from an invoice idempotently.
- **AP detail/action API:** `app/api/v2/payables/[payableId]/route.ts` — detail payload and `APPROVE` / `RECONCILE` actions; role gates: read roles (`PAYABLE_READ_ROLES`) may read/reconcile/create, approver roles (`PAYABLE_APPROVER_ROLES`) or ADMIN may approve.
- **AP domain:** `lib/accounting/payables.ts` — list/detail enriched; `getPayableDetail` now returns tenant-scoped `receiptLines` derived from accepted/partially accepted GRNs valued at the agreed order-item unit price (`creditPrice ?? unitPrice`), using the same basis as `createPayableForInvoice` validation. No new business rule introduced.
- **Tests:** `tests/p0/payables-lifecycle.spec.ts` + `tests/p0/app-layer-command-surface.spec.ts`; browser verification runner `scripts/testing/pg09-browser-verify.mjs` + local-only harness `scripts/testing/.pg09-local-harness/` (Vite bundle of the real `PayablesClient` calling the real Next.js route handlers against local Postgres via the existing local-only actor seam in `lib/v2-auth.ts`; `dist/` gitignored).

## Implementation decisions (derived from existing domain model)

1. **No payment is executed by the AP UI.** The UI states explicitly that HV records operational state and does not initiate external payments; settlement reflects only externally confirmed `Payment` rows (`status=PAID` with `paidAt`) and issued `CreditNote` rows. `PATCH` rejects any action other than `APPROVE`/`RECONCILE` with `400 PAYABLE_ACTION_REQUIRED`.
2. **Approve is limited** to `PENDING_APPROVAL` + `MATCHED` payables and authorized finance approver roles (`OWNER`, `REGIONAL_GM`, `FINANCIAL_CONTROLLER`, or platform `ADMIN`). Discrepancy/`ON_HOLD` payables return `409 PAYABLE_NOT_APPROVABLE`.
3. **Read roles can reconcile and create** (`PAYABLE_READ_ROLES`), matching existing backend route behavior; only `APPROVE` requires `PAYABLE_APPROVER_ROLES`. The viewer browser test confirms this split (`APPROVE` 403, reconcile/create 200).
4. **Create from invoice is idempotent** by unique `invoiceId` — duplicates return the existing payable with `idempotent: true`; cross-tenant invoice ids return `404 INVOICE_NOT_FOUND` (no existence leak).
5. **Tenant + property scoping** is enforced in list, detail, actions and create; foreign-tenant payable ids return `404 PAYABLE_NOT_FOUND`.
6. **Reconciliation evidence** includes confirmed payments count/amount, issued credit notes count/amount, and accepted GRN line items; no invoice-line table exists in the canonical Prisma schema, so line visibility uses existing `OrderItem` + `GrnLineItem` structures rather than inventing a new model.
7. **No visual tokens were changed** — `payables.module.css` uses existing CSS variables (`--line`, `--surface-raised`, `--ink`, `--muted`, etc.) and existing status tones.

## Exact commands and actual results (2026-12-25)

| Command | Result |
|---|---|
| `DATABASE_URL=postgresql://postgres@127.0.0.1:55432/hovin_staging npx prisma validate` | PASS — `The schema at prisma/schema.prisma is valid` |
| `npx tsc --noEmit` | PASS (exit 0) |
| `npx vitest run tests/p0/payables-lifecycle.spec.ts tests/p0/app-layer-command-surface.spec.ts` | PASS — 2 files, 31 tests |
| `npx vitest run tests/p0/grn-acceptance.spec.ts tests/p0/invoice-route-boundaries.spec.ts tests/p0/order-lifecycle.spec.ts tests/p0/payment-guarantee-route.spec.ts tests/p0/payables-lifecycle.spec.ts` | PASS — 5 files, 39 tests |
| `npm run test` | PASS — 256 files, 1346 tests |
| `DATABASE_URL=postgresql://postgres@127.0.0.1:55432/hv_audit_scratch_20261225 HV_RUN_DB_INTEGRATION=1 HV_EXPECT_NETWORK_LEDGER_IMMUTABILITY=0 npx vitest run --config vitest.integration.config.ts` | PASS — 9 files, 53 tests |
| `npx eslint 'app/(app)/payables/page.tsx' components/v2/payables-client.tsx components/v2/command-palette.tsx lib/accounting/payables.ts lib/v2-auth.ts lib/dashboard/role-navigation.ts app/api/v2/payables/route.ts 'app/api/v2/payables/[payableId]/route.ts' tests/p0/payables-lifecycle.spec.ts scripts/testing/pg09-browser-verify.mjs` | PASS — 0 errors, 0 warnings after removing unused constants |
| `node scripts/testing/pg09-browser-verify.mjs` (local-only: resets `hv_credit_sandbox` fixture, rebuilds harness, runs Chromium via `channel: 'chrome'`, 4 harness actors) | PASS — 21/21 checks; report `docs/release-readiness/evidence/pg09/browser-verification.json` |

## Browser verification evidence (`docs/release-readiness/evidence/pg09/`)

All checks ran in headless Google Chrome (Playwright `channel: 'chrome'`) against the rendered `PayablesClient` bound to real route handlers and real local Postgres rows.

1. `01-operator-list-detail.png` — authorized `FINANCIAL_CONTROLLER` sees 2 DB payables (`PAY-AP-001` pending 1,500 EGP; `PAY-AP-002` approved 2,500 EGP with 500 EGP confirmed payment `PMT-AP-001` and 200 EGP issued credit note `CN-2026-002`), summary `2` / `3,500.00 EGP` / overdue `1`, supplier `Fresh Farms Egypt`, property `Cairo Nile Hotel`, order `PO-2026-002`, reconciliation basis and confirmed-payment/credit-note lists.
2. `02-operator-after-actions.png` — after status/search/due filter checks, `Refresh reconciliation`, `Approve payable` (with note), create from matched invoice `inv-ap-003` (accepted GRN line `Fresh Produce Box`, 2/2 accepted × 750 = 1,500 EGP), create from discrepancy invoice `inv-ap-004` (held `ON_HOLD`, reason `Invoice subtotal 500.00 differs from accepted GRN value 400.00 by 100.00.`, approve disabled), and duplicate create attempt for `inv-ap-001` (idempotent notice).
3. `03-viewer-readonly.png` — `RECEIVING_CLERK` (`PAYABLE_READ_ROLES`): approve button disabled; API `APPROVE` → `403 PAYABLE_APPROVER_ROLE_REQUIRED`; reconcile/create allowed per existing backend role design.
4. `04-supplier-denied.png` — `SUPPLIER` actor gets friendly role error in UI and API `GET /api/v2/payables` → `403 PAYABLE_ROLE_REQUIRED`.
5. `05-other-tenant.png` — other-tenant actor sees only its own payable `pay-ap-other` / `INV-OTHER-001`; cross-tenant detail/action/create all return `404`.

Direct API checks in the operator browser context: invalid approve on discrepancy → `409 PAYABLE_NOT_APPROVABLE`; unsupported action `MARK_PAID` → `400 PAYABLE_ACTION_REQUIRED`; cross-tenant detail/action/create → `404`; pagination `take=2&skip=1` → HTTP 200, 2 rows of total 4; approve and create read-back persisted (`APPROVED`, `PENDING_APPROVAL`/`MATCHED`); zero browser page errors.

## Direct DB persistence/relationship read-back (Prisma, `hv_credit_sandbox`)

After the browser run, Prisma reads confirmed:

- `pay-ap-001` → `APPROVED`, `approvedById=user-ap-pg09`, audit `PAYABLE_APPROVED`; invoice `INV-2026-001`, supplier `Fresh Farms Egypt`, hotel `Cairo Nile Hotel`, order `PO-2026-001`.
- `pay-ap-002` → `PARTIALLY_PAID`, `approvedAmount=2500`, `paidAmount=500`, `creditNoteAmount=200`, audit `PAYABLE_RECONCILED`; linked `Payment PMT-AP-001:PAID:500`, `CreditNote CN-2026-002:ISSUED:200`.
- created `inv-ap-003` payable → `PENDING_APPROVAL/MATCHED`, `acceptedGrnValue=1500`, audit `PAYABLE_CREATED`.
- created `inv-ap-004` payable → `ON_HOLD/DISCREPANCY`, `acceptedGrnValue=400`, discrepancy reason recorded, audit `PAYABLE_CREATED`.
- other tenant retains separate `pay-ap-other` payable.

## Modified/added files

Modified:
- `app/api/v2/payables/route.ts`
- `app/api/v2/payables/[payableId]/route.ts`
- `lib/accounting/payables.ts`
- `components/v2/command-palette.tsx`
- `lib/dashboard/role-navigation.ts`
- `tests/p0/payables-lifecycle.spec.ts`

Added:
- `app/(app)/payables/page.tsx`
- `components/v2/payables-client.tsx`
- `components/v2/payables.module.css`
- `scripts/testing/pg09-browser-verify.mjs`
- `scripts/testing/.pg09-local-harness/` (`index.html`, `main.tsx`, `vite.config.mjs`, `server.ts`, `.gitignore`)
- `docs/release-readiness/PG-09-ACCOUNTS-PAYABLE.md` (this file)
- `docs/release-readiness/evidence/pg09/*.png` + `browser-verification.json`

(Other files listed in `git status` — `lib/theme/presets.ts`, `tests/unit/solver-b1.spec.ts`, deleted tracked scratch JS, `docs/release-readiness/MASTER-*` — are from the broader release-readiness session, not PG-09.)

## Remaining externally dependent work

1. **Owner-provisioned non-production Clerk test identities/sessions** to re-run the browser journey through the real Next.js app (`next dev` :3100) with `proxy.ts` Clerk auth active. Current `.auth/*.json` states contain blank placeholder cookies; this environment cannot create valid Clerk sessions.
2. **Reporting/Solver UI** (if still in owner scope for PG-09): APIs exist (`/api/v2/reports/consolidated`, solver supplier performance); no UI was built here.
3. **External PSP/payment-provider integration and confirmed payment capture**: out of HV scope; any future payment execution/confirmation must be integrated with a real provider and verified against provider confirmation, never simulated as completed.
4. **Production migration/deploy** for `20261224150000_accounts_payable` (applied only to local staging; guarded production workflow + Neon backup pending owner approval).
5. **Real PostgreSQL staging/production verification** of the AP UI with live Clerk sessions and production-like fixture data.

## Addendum (2026-12-25) — Clerk-authenticated browser gap closed under PG-03

The earlier "Clerk-authenticated HTTP browser path BLOCKED" note has been superseded for the local/test-instance environment: PG-03 established genuine Clerk sessions through the supported `@clerk/testing/playwright` ticket mechanism using the existing Clerk **test instance** keys in `.env.local` and `+clerk_test` test identities bound in local Postgres. `node scripts/testing/pg03-clerk-e2e.mjs` drives `/payables` and `/invoices` through the real `next dev` app (`proxy.ts` + Clerk middleware + route handlers) for a real `FINANCIAL_CONTROLLER` session and verified create/revalidate/approve/reconcile plus unauthorized buyer 403 and cross-tenant 404 isolation (43/43 checks). See `docs/release-readiness/PG-03-AUTHENTICATED-PROCUREMENT-LIFECYCLE.md` and `docs/release-readiness/evidence/pg03/`. The blank `.auth/*.json` states were not used. Staging/production Clerk identities and live external ETA/funder/PSP confirmations remain external.
