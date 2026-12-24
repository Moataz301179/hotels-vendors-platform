# HV + HOVIN — Master Execution Backlog

**Baseline inspected:** branch `hovin/recovery-audit-20261222` @ `5febe0b45` (working tree clean before this cycle) · repository `/Users/Moatazi/hotels-vendors-new`
**Status labels:** `NOT STARTED` · `IN PROGRESS` · `COMPLETED — VERIFIED` · `BLOCKED` · `NOT CONFIRMED`
**Capability classes:** `IMPLEMENTED AND VERIFIED` · `IMPLEMENTED BUT NOT VERIFIED` · `PARTIAL` · `STUB / SIMULATED` · `MISSING` · `EXTERNAL DEPENDENCY` · `COMMERCIAL VALIDATION REQUIRED`

## 1. Evidence-linked capability baseline

| Capability | Class | Evidence (paths / tests) |
|---|---|---|
| Unified tenant / identity / permissions | **IMPLEMENTED AND VERIFIED** | Single Prisma schema (190 models); `lib/v2-auth.ts` + `lib/auth/rbac.ts` + `lib/tenant/scope.ts`; root suite 250 files/1289+ tests; staging API + device sign-in (Clerk dev); boundary 13/13 |
| Unified transaction DB across web & HOVIN | **IMPLEMENTED AND VERIFIED** | `mobile/src/api/hovin.ts` calls same `/api/v2/*` routes; device-tap RFQ/quote/order state verified in staging PostgreSQL (`hovin_staging`) |
| Catalogue / supplier submission / admin review | **IMPLEMENTED AND VERIFIED** | `app/api/v2/catalog`, `/admin/catalog-reviews`, media ownership gate; staging Phase-3 (submission 201 → review 200); p0 catalogue tests |
| RFQ creation + sealed matching + supplier grants | **IMPLEMENTED AND VERIFIED** | `app/api/v2/rfq`, `/rfq/match`, `RfqSupplierAccess`; staging device RFQ `cmy1e9cng002t8zz05j8svydb`; idempotent replay tested |
| Quotations + anonymity + comparison | **IMPLEMENTED AND VERIFIED** | `app/api/v2/quotes`, `anonymous-commercial-disclosure`; staging quote `cmy1ekoma002y8zz0fi10ge2a` created via device taps; device comparison screen (anonymous) |
| Quote acceptance + order creation | **IMPLEMENTED AND VERIFIED** (server/web); mobile intentionally disabled | `app/api/v2/quotes/accept` + `lib/procurement/quote-acceptance.ts`; guards tests; staging governed-exception accept → order `HV-F221B0F2-1F4`; mobile guard test `quote-acceptance-disabled.spec.ts` |
| Order approval + authority matrix + tenant isolation | **IMPLEMENTED AND VERIFIED** | `app/api/v2/orders`, `lib/auth/authority-matrix`; staging buyer approval 200; cross-tenant read 404; boundary 13/13 |
| Delivery / dispatch / delivery code / GRN / partial receiving / variance / evidence | **IMPLEMENTED AND VERIFIED** (integration suite); live staging **BLOCKED** at payment-guarantee/funder boundary | `app/api/v2/grn`, `grn/[grnId]/variance`, `mobile/receipts`, `delivery-code`; integration `procurement-lifecycle.spec.ts` (IN_TRANSIT → GRN → fee invoice); `tests/p0/three-way-match.spec.ts`, `grn` tests; device order detail shows carrier-portal gate |
| Mobile offline outbox + idempotent retry + tenant isolation | **IMPLEMENTED BUT NOT VERIFIED** (unit only, mocked SQLite) | `mobile/src/sync/offlineQueue.ts` + spec (7 tests: init, dedupe, cross-tenant refusal, flush, failure reset, crash idempotency, tenant isolation); no real-device airplane-mode run yet |
| Mobile device acceptance (buyer/supplier) | **COMPLETED — VERIFIED** (core journeys, staging) | §8 `docs/hovin/TESTFLIGHT-EVIDENCE-2026-12-24.md`; screenshots `docs/hovin/staging-2026-12-24/mobile-device-*.png`; receiving-at-device & supplier order-visibility device **NOT CONFIRMED/BLOCKED** |
| Journal posting — GRN receipt & invoice | **IMPLEMENTED AND VERIFIED** | `lib/accounting/posting.ts` (`postReceiptJournal` called in `app/api/v2/grn/route.ts:335`; `postInvoiceJournal` in `app/api/v2/invoices/route.ts:141`); `tests/p0/accounting-posting.spec.ts`; integration lifecycle |
| Chart of accounts + ledger summary | **IMPLEMENTED AND VERIFIED** | `lib/accounting/chart-of-accounts.ts`, `lib/accounting/ledger-summary.ts`, `app/api/v2/finance/ledger/route.ts`; tests |
| Three-way match (PO/GRN/invoice, tolerances) | **IMPLEMENTED AND VERIFIED** | `lib/accounting/matching.ts`; `tests/p0/three-way-match.spec.ts` |
| Invoice lifecycle + ETA status | **IMPLEMENTED AND VERIFIED** (internal); external ETA submission = **EXTERNAL DEPENDENCY** | `app/api/v2/invoices` (order must be CONFIRMED+guaranteed; journal post; DRAFT); ETA bridge tests (`eta-*`) with no live ETA credential |
| AP / payables workflow | **PARTIAL** | No dedicated AccountsPayable model/approval queue; AP represented via `Invoice` + `PaymentAllocation`/`Payment` + journal account `2100`; no payable-approval route found |
| Property / department / cost-centre attribution | **PARTIAL** | `Order.departmentId`, `ChartOfAccount.hotelId`, `DepartmentBudget` per department; `JournalLine` lacks cost-centre dimension; single `costCenter` field at schema line 779; no cost-centre model |
| Financial integrity of commitments / credit | **IMPLEMENTED AND VERIFIED** | `lib/accounting/credit-line.ts` reservation/release; `tests/integration/credit-reservation-ledger.spec.ts` (serialised capacity, idempotency); boundary tests; no internal lender engine (`lib/fintech/external-only.ts`) |
| External accounting/ERP connectors | **PARTIAL / STUB** | Registered real adapters: only `FILE_DROP` + `WEBHOOK` (`lib/integration/connectors/index.ts`); `OPERA`/`GENERIC_REST` explicitly unavailable; SAP/OracleOpera/CSVPortal files exist but unregistered; CSV/XLSX order export real (`lib/erp/order-export*.ts`, `tests/p0/erp-order-export-file.spec.ts`) |
| Solver — order/funder/wastage briefs + verified supplier rank | **IMPLEMENTED AND VERIFIED** | `lib/procurement/solver-surface.ts`, `solver/verified-priority.ts`, `app/api/v2/intelligence/solver/route.ts`; `tests/p0/solver-surface.spec.ts`, `tests/unit/solver-*.spec.ts` |
| Solver — budget / open commitments / approval-threshold briefs | **COMPLETED — VERIFIED** (added this cycle) | `lib/procurement/solver/budget-brief.ts`, `app/api/v2/intelligence/solver/budget/route.ts`, `tests/p0/solver-budget-brief.spec.ts` (9/9 pass); explains NO_BUDGET / WITHIN / NEAR_LIMIT / OVER + dual-approval policy from real records |
| Solver — supplier performance, alternatives, consolidation, expected outcome | **PARTIAL** | Scorecard logic exists but has no route/UI consumer; demand aggregation + volume-deal signal exists (`lib/demand/aggregation.ts`, `/api/v2/demand`); no price/alternative solver input wiring found |
| Supplier performance scorecard | **PARTIAL** (`IMPLEMENTED BUT NOT VERIFIED` as user-facing) | `lib/intelligence/supplier-scorecard.ts` pure function; grep usage = definition only (no API/UI) |
| Demand aggregation / volume deals | **PARTIAL** | `lib/demand/aggregation.ts` used by `app/api/v2/demand/route.ts` (volumeDealSignal); no deal workflow/contracts found |
| Multi-property visibility | **PARTIAL** | `app/api/v2/properties/route.ts` (`listSwitchableProperties`); ledger/hotel scoping works per property/tenant (`finance/ledger`); no consolidated group report route (`consolidated` grep empty in `/api/v2`) |
| Notifications + deep-link targets | **IMPLEMENTED AND VERIFIED** | `lib/notifications/service.ts`, `/api/v2/notifications`, `Notification.targetType/targetId`; device alert → order detail deep link verified; tests `notification-targets`, `alerts-contract` |
| Background queues / workers | **IMPLEMENTED BUT NOT VERIFIED** in production | `lib/eta/queue.ts` (BullMQ), `lib/notifications/queue.ts`, `instrumentation.ts` ETA worker; Redis staging up; production topology unconfirmed |
| Webhook replay protection + auth | **IMPLEMENTED AND VERIFIED** (unit/route) | `lib/security/webhook-idempotency.ts`; `tests/p0/eta-callback-route.spec.ts` (invalid credential 401, replay acknowledged once) |
| Funding / lender boundaries | **IMPLEMENTED AND VERIFIED** | `app/api/v2/funding/*`, `guarantee` 410, `order-assignment` readiness gate; boundary `boundary-results-rc1.json` 13/13; no internal credit engine |
| Paid Egyptian hotel-group pilot | **COMMERCIAL VALIDATION REQUIRED** | `docs/commercial/EGYPT-PAID-PILOT-PLAN.md`; no customer contract or paid pilot evidenced yet |

## 2. Executable gap backlog (priority order)

| ID | P | Requirement | Status | Next executable action / dependency |
|---|---|---|---|---|
| G-01 | P0 | Mobile receiving reliability on real device (airplane-mode GRN, interrupted upload, background sync, conflict recovery) | **BLOCKED** (needs guaranteed IN_TRANSIT staging order + real-device session) | Produce IN_TRANSIT order on staging without bypassing lender boundary → use an approved funder fixture/test mode on staging; then run real-device offline GRN test matrix |
| G-02 | P0 | AP workflow: dedicated payable state, approval controls, invoice→GRN quantity-value match evidence, credit-note handling | **IN PROGRESS** (gap verified: PARTIAL) | Inspect `Invoice`/`PaymentAllocation`/`CreditNote` routes; define AP lifecycle and implement additive service + routes with tests (no schema break) |
| G-03 | P0 | Property/department/cost-centre attribution on journal lines | **NOT STARTED** | Confirm `JournalLine` needs additive `departmentId`/`costCenter` columns + migration (owner migration gate); implement posting propagation in GRN/invoice journal |
| G-04 | P0 | Live staging delivery → GRN → invoice → funding evidence | **BLOCKED** | External funder sandbox / owner-authorized staging funder acceptance; no simulated money movement allowed |
| G-05 | P1 | Solver supplier performance + alternatives + consolidation + expected outcomes | **IN PROGRESS** | Wire `buildSupplierScorecard` inputs from recorded Order/Invoice/Dispute data into a Solver brief API with tests; add product/price/comparison inputs |
| G-06 | P1 | Multi-property consolidated procurement/financial report | **NOT STARTED** | Add tenant-scoped group report route (per-hotel rollup of commitments, budget, supplier performance) with property-scope enforcement + tests |
| G-07 | P1 | Real external accounting integration (OPERA/SAP or generic REST) | **EXTERNAL DEPENDENCY** | Only FILE_DROP/WEBHOOK are real; SAP/OPERA adapters unregistered/stub → require hotel-specific contract/credentials; keep CSV/XLSX export labelled as export |
| G-08 | P1 | Demand aggregation/volume deals workflow | **NOT STARTED** (aggregation data exists) | Inspect `/api/v2/demand`; add deal-request/accept lifecycle only if commercially validated |
| G-09 | P1 | Commercial pilot: paid Egyptian hotel-group pilot | **COMMERCIAL VALIDATION REQUIRED** | Execute `docs/commercial/EGYPT-PAID-PILOT-PLAN.md` discovery script; get signed pilot terms |
| G-10 | P1 | Sentry observability + production monitoring | **BLOCKED** (owner DSN) | Owner supplies DSN + alert routing |
| G-11 | P1 | Production deploy + TestFlight release | **BLOCKED** (owner approvals) | See `docs/hovin/HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md` |
| G-12 | P2 | Solver `departmentBudgetInheritance` module integrity | **IN PROGRESS** | `lib/procurement-budgetary/department/department-budget-inheritance.ts` uses `as never`/`Promise<never>` and non-existent composite `departmentId_scope`; not wired to any route — needs typed implementation + tests before exposure |

## 3. Cycle log

### Cycle 2026-12-24 (baseline + first gap)
- Inspected: git baseline, lib domains, Prisma (190 models), solver surface & solver dir, accounting posting/chart/ledger/matching, AP grep, connectors registry, demand/scorecard, mobile offline queue, tests inventory, recovery gate.
- Changed: added `lib/procurement/solver/budget-brief.ts`, `app/api/v2/intelligence/solver/budget/route.ts`, `tests/p0/solver-budget-brief.spec.ts`; created strategy/backlog/decision-log/verification-register/pilot-plan docs.
- Verified: `npx vitest run tests/p0/solver-budget-brief.spec.ts` → 9/9 PASS; `npx tsc --noEmit` PASS; full suite re-run recorded in Verification Register.
- Complete: Solver budget/commitment/approval briefs (G-05 partial: first slice).
- Remaining/blocked: G-01/G-04 (funder boundary), G-02/G-03/G-06/G-08/G-12 (implementation), G-07/G-10/G-11 (external/owner), G-09 (commercial validation).
- Next executable actions: G-02 AP workflow inspection + additive design; G-05 supplier scorecard Solver wiring; G-06 consolidated report route; G-12 typed budget inheritance repair.
