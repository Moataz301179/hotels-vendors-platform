# HotelsVendors + HOVIN — Integrated Product Strategy

**Established:** 2026-12-24 · **Baseline:** branch `hovin/recovery-audit-20261222` @ `5febe0b45` (production not changed)
**Companion records:** `docs/execution/HV-HOVIN-MASTER-BACKLOG.md`, `docs/execution/HV-HOVIN-DECISION-LOG.md`, `docs/execution/HV-HOVIN-VERIFICATION-REGISTER.md`, `docs/commercial/EGYPT-PAID-PILOT-PLAN.md`

## 1. Product thesis

HotelsVendors (HV) and HOVIN are **one product ecosystem**, not two applications:

- **One organization / tenant model** (Prisma `Tenant`, `Hotel`, `Property`, `Department`).
- **One identity & authorization model** (Clerk session → `lib/v2-auth.ts` actor → RBAC + Authority Matrix + property scope).
- **One shared backend & transaction database** (Next.js App Router `/api/v2/*` over one PostgreSQL schema, 190 models).
- **One procurement lifecycle & financial record** (`lib/procurement/*`, `lib/accounting/*`, `Order`/`GoodsReceiptNote`/`Invoice`/`JournalEntry`/`AuditLog`).
- **Consistent business rules across web and mobile** — HOVIN calls the same `/api/v2` endpoints (`mobile/src/api/hovin.ts`) with the same server-side gates.

### Layer responsibilities

| Layer | Owns |
|---|---|
| **HV Web Workspace** | Procurement planning, RFQs, quotation comparison, PO approval, supplier network, financial control/reporting, Solver, administration, multi-property management |
| **HOVIN Mobile Layer** | Daily procurement ops: role home/tasks, catalogue & draft cart, RFQ creation, quote comparison, order/approval visibility, delivery code & tracking, receiving/GRN with GPS+photo evidence, offline SQLite outbox + idempotent retry, notifications/deep links |
| **Shared Procurement & Financial Engine** | Orders, deliveries, GRNs, variances, invoices, commitments, double-entry journals, immutable audit ledger (`AuditLog`, `NetworkTransactionEvent`) |
| **Financial Intelligence** | Chart-of-accounts mapping, receipts/invoice posting, three-way match, ledger summary, AP/payables posture, reconciliation |
| **Solver** | Explainable purchasing recommendations from actual records (supplier verification rank, order/funder/wastage briefs, **new** department budget/commitment/approval-threshold briefs) |
| **Network & Commercial** | Buyers, suppliers, multi-property groups, demand aggregation / volume-deal signal, external funders (no internal lending) |

### Strategic flywheel

More completed procurement → richer transaction evidence → more accurate financial intelligence → better Solver decisions → stronger savings/control → higher retention and transaction volume.

## 2. Non-negotiable boundaries

1. Inspect first; preserve working capability; never rebuild what is verified.
2. No fake integrations, no simulated payment/funding represented as real money movement.
3. External funders own underwriting/credit/disbursement; HV never takes lender liability or runs an internal credit engine.
4. Accounting is only "integrated" when a real connector syncs; CSV/XLSX export and file-drop/webhook adapters are labelled exactly as such.
5. Mobile quote acceptance stays disabled until the owner decides; lender/payment-guarantee boundary stays enforced.
6. Production deploy/merge/push/migrations/TestFlight require explicit owner approval; staging evidence ≠ production verification.
7. Every completion claim is tied to an executable verification in the Verification Register.

## 3. Where the ecosystem stands (2026-12-24)

**Verified working end-to-end on staging (API + real device taps + disposable PostgreSQL):**
onboarding → admin verification → catalogue submission/review → sealed RFQ + supplier grant → quote submission → anonymous comparison → governed quote acceptance → order `PENDING_APPROVAL` → buyer approval `APPROVED` → notification with deep link to order detail. Full remaining lifecycle (funder assignment/guarantee → dispatch → GRN → invoice → funding referral/fee invoice) passes in the 9-file / 53-test integration suite on disposable PostgreSQL; live staging delivery/funding is gated by the lender/payment-guarantee boundary and has no lender sandbox.

**Strong existing base (preserve):** accounting posting (`lib/accounting/posting.ts` called from GRN + invoice routes), chart of accounts, three-way match, ledger summary, credit reservations/schedules, funding referral/reconcile, ETA callback pipeline, webhook replay protection, notification service, mobile offline GRN outbox, RBAC/tenant isolation, quote-acceptance safeguards.

**Highest-value verified gaps (see Master Backlog for evidence):**
1. Solver breadth — supplier performance scorecard exists but has no API/UI consumer; pricing/alternative/consolidation/expected-outcome inputs thin; **department budget/commitment/approval briefs now added (verified)**.
2. AP/GL workflow depth — no dedicated AccountsPayable model/approval queue; AP is represented indirectly through invoices/payments/journals; property/department/cost-centre dimension is partial (Order.departmentId, ChartOfAccount.hotelId, no journal-level cost-centre dimension; one `costCenter` field at line 779).
3. External accounting connectors — only `FILE_DROP` and `WEBHOOK` adapters are registered; `OPERA`/`GENERIC_REST`/SAP connectors are not available; CSV/XLSX export is real.
4. Multi-property consolidated reporting — property switching + scoped ledger exist; no group-consolidated procurement/financial report route.
5. Mobile receiving reliability — offline outbox + idempotency + conflict protections unit-tested; real-device airplane-mode receiving/delayed sync not yet verified (needs a guaranteed IN_TRANSIT order on staging).
6. Commercial pilot proposition — ready to validate; requires Egyptian hotel-group conversations and paid-pilot terms.

## 4. Execution protocol

On every session: read this strategy + the Master Backlog + Decision Log + Verification Register before acting. Work the backlog top-down by priority, inspect → evidence → gap → implement → test (unit + integration + regression) → verify workflow → record. Update the Verification Register with command + result + evidence for every claim. Blocked items stay `BLOCKED` with the exact owner/external dependency, never silently dropped.

## 5. Update — cycle 2026-12-24 (G-12, G-05, G-06, G-02)

- **G-12** budget-inheritance module repaired (typed queries, cycle-safe resolution, explicit drop-view semantics).
- **G-05** Solver supplier-performance briefs now compute private scorecards from recorded orders/GRNs/disputes/invoices with confidence and insufficient-data honesty.
- **G-06** tenant-scoped consolidated procurement & financial report added with per-property drill-down, currency-partitioned states, and explicit unavailable dimensions.
- **G-02** additive Accounts Payable lifecycle added (`Payable` table/enum migration, validation vs accepted GRN value, approval states/roles, discrepancy hold, credit-note/payment reconciliation from confirmed records, audit + idempotency). No payment initiation; no internal credit engine.
- Release status unchanged: no push/merge/migration application/deploy/submission; production remains owner-gated. See `docs/execution/ASTRA-6.3-EXCELLENCE-HANDOVER.md` for the handover.

## 6. Update — cycle 2026-12-25

- G-12b completed: remaining `procurement-budgetary` modules repaired (typed, async-correct, tenant-scoped) and brought under `tsc`; 12 tests added.
- Unit-test configuration fixed (`test:unit` now runs 10 files / 73 tests; two stale specs explicitly excluded with reasons).
- G-02b/G-05b/G-06b, HV UI surfaces for new APIs, lint/Playwright/coverage, Android current-source build and all external integrations/release approvals remain open for OpenCode/Astra/owner per the Astra handover and audit gap register.
