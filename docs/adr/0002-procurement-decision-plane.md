# Add a four-level, solver-led procurement decision plane with separated verification and finance authority

**Status:** Accepted — owner instructed implementation of the decision plane on 2026-12-31 (Antigravity brief / owner takeover). Implemented additively in the planning bounded context (`prisma/schema.prisma`, `lib/planning/`, `/api/v1/planning/*`, `/solver/plane`).

## Context

HotelsVendors is a four-sided hospitality procurement network (hotel buyers, suppliers, logistics
providers, factoring companies) with two invisible infrastructure engines: ETA e-invoicing and the
Authority Matrix. Suppliers list fixed prices and quantities; there is no bidding. Credit is
negotiated per hotel. All monetary and order mutations are tenant-scoped, permission-checked and
audit-logged.

Today the platform can record occupancy forecasts, consumption forecasts, inventory
reconciliation, goods receipts with batch/expiry data, a chart of accounts, journal entries and
accounting events. It has no engine that turns those signals into a purchasing decision. Buyers
still decide quantities, suppliers and payment routes manually, which is the source of the
"cheaper offline" objection and of waste, stockout and budget drift.

The intended business model makes the hotel purchasing department supervisory, makes Finance the
authority that approves money, and makes an agentic solver the party that proposes the budget,
purchasing parameters, product set and scheduled purchases. That separation only works if the
solver is bounded, independently verified, reproducible and progressively elaborated rather than
free to rewrite approved decisions.

## Decision

Introduce a bounded context **Procurement Decision Planning** with four hierarchy levels and a
fixed separation of duties.

### Levels (progressive elaboration / rolling wave)

| Level | Artifact | Data that sharpens it | Finance approval |
|---|---|---|---|
| L0 | Strategic monthly envelope | historical spend, occupancy forecast, credit headroom, prior waste | Required |
| L1 | Category allocation (F_AND_B, CONSUMABLES, GUEST_SUPPLIES, FFE, SERVICES) | departmental budgets, `ToleranceRule` | Required |
| L2 | Weekly category schedule; solver selects cadence per SKU | reservations, events, stock, consumption rate, seasonality | Required |
| L3 | SKU/batch execution lines | GRN batches, expiry, physical counts, ledger match, actuals | Required (whole schedule) |

Each child inherits `parentDirectiveId` and a hash. A child may not exceed its parent's budget,
products, parameters or tolerance. Every artifact carries a confidence band that narrows as
evidence arrives. **Nothing is frozen:** any level may be re-solved, but a line that has reached
`CONFIRMED`, `IN_TRANSIT` or `DELIVERED` is immutable; changes become a separate change request,
return or reconciliation.

### Actors and permissions

| Actor | May do | May not do |
|---|---|---|
| Solver agent (`planning:propose`) | read tenant signals, write proposals | execute, approve, post journal entries, set supplier verification |
| Auditor agent (`planning:verify`) | read artifacts + evidence, write immutable verdict | propose, approve, mutate plans |
| Finance (`planning:approve_directive`, `planning:approve_schedule`) | approve L0/L1 directive and each weekly L2/L3 schedule | — |
| Hotel purchasing (`planning:supervise`) | view, flag, pause with reason, simulate what-ifs, submit change requests | create, approve, edit approved artifacts, resume a paused line |

The solver and auditor use the same model but the auditor gets an isolated system prompt, fresh
context, read-only tools, deterministic re-computation, hash comparison, and a recorded verdict of
`VERIFIED | FLAGGED | REJECTED`. Finance cannot approve without `VERIFIED`. Periodic human sampling
is the backstop for correlated model error.

### Correctness

A decision is correct only when it is produced by a deterministic solver from a recorded input
set; all hard constraints are satisfied; Total Cost of Procurement is minimised within those
constraints; the auditor re-computes and verifies it; and it stays inside the Finance-approved
directive. Total Cost = item cost + platform fee + logistics + VAT + expected waste + stockout
risk. The platform fee is deducted before the partner fee (G10).

### F&B and accounting constraints

- `F_AND_B` lines must satisfy `ToleranceRule.minExpiryDays` at expected receipt, use FEFO
  sequencing, respect `temperatureReq`, and count expiry-risk waste in the objective.
- Proposals reconcile three views per SKU: physical (`PhysicalInventoryCount`, `InventorySnapshot`),
  book (`ChartOfAccount` INVENTORY balance plus `JournalLine` movements) and recorded
  (`InventoryReconciliation`). Variance inside `countTolBps` / `weightTolBps` / `priceTolBps` is
  allowed with the variance and evidence IDs recorded; `PENDING_REVIEW` counts are labelled
  `PHYSICAL_COUNT_PENDING`; variance beyond tolerance blocks the SKU and emits a reconciliation
  task instead of a quantity.
- Payment route (cash, credit headroom, factoring request, split/deposit) is a recommendation
  derived from the chart of accounts and funder gateway. Factoring requires ETA status
  `ACCEPTED`/`VALIDATED` and non-recourse terms. The solver never initiates settlement.

### Suppliers, change control and hotel dashboard

- Hotel may add `HOTEL_REFERRED` / `HOTEL_APPROVED` suppliers, tenant-private. Only the platform
  may set `PLATFORM_VERIFIED`. Referred suppliers may enter candidate pools but may not be used in
  an executable proposal until platform-qualified.
- Direct edits to approved schedules are forbidden. Change requests and `BudgetRevisionRequest`
  flow through solver → auditor → Finance. In-envelope reallocation inside tolerance is logged and
  auditor-verified without fresh Finance approval; above tolerance it escalates.
- Pause is available to purchasing with a reason code and time box. Resume always requires Finance
  re-approval. What-if simulation is always allowed and read-only.
- Authority Matrix gains dimensions `approvedPlanDirectiveId`, `auditorVerdict`, `paymentRoute`,
  `productDrift`, `wasteVariance`, and the five planning permissions above.

### Re-solve policy

Scheduled monthly (L0/L1) and weekly (L2/L3) runs, plus material events: reservation change, event
booking, GRN with expiry, physical count, accounting close, consumption variance, credit change,
price change. Events are debounced and must cross materiality thresholds (e.g. occupancy ±2pp,
consumption variance ±5%, price ±3%). Each re-solve writes a new version and marks the previous
`SUPERSEDED` with trigger and evidence IDs. The auditor verifies parent-child consistency.

## Consequences

- All planning data is tenant-scoped. All planning APIs live under `app/api/v1/planning/` with Zod
  validation, RBAC and tenant scoping in the same PR.
- v1 is **shadow mode on real data**: every output is labelled `INFERENCE` with evidence IDs and is
  measured against actual buying behaviour (acceptance rate, cost delta, waste variance, budget
  adherence, stockout avoidance) before any execution gate is lifted.
- Confirmation of a line by the existing order service is the boundary between replaceable
  proposal and immutable transaction.
- The audit record is append-only: verdicts, superseded versions, pauses, reallocations and
  re-approvals are evidence, not mutable state.
