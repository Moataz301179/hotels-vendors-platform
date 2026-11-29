# Cash-flow & Cost Agent for a Hotel Buyer — Specification Only

**Document:** `docs/plans/cashflow-cost-agent.md`
**Branch / source revision:** `spec/cashflow-cost` @ `ac0d66d5` (verified at start of session)
**Status:** SPEC — no code, schema, migration, configuration, deployment, or runtime behaviour is authorized by this document.
**Scope:** One read-only advisory agent for a hotel buyer, the cost levers it may surface, and its boundary with modules that already own execution.
**Evidence key:** **V** = file/field verified in this worktree at the revision above; **S** = spec-owned or inherited from another stream's planning document, not proof of implementation; **O** = open owner decision.

This document does not create or redefine models, APIs, permissions, jobs, or UI. Where it names a field or module, that name is an existing source of truth to read, not a proposal to change it. ADR-0002 (`docs/adr/0002-procurement-decision-plane.md`) is marked **Proposed — pending owner approval** (V), so this spec does not assume a live decision plane, `planning:propose` permission, or any write surface exists.

---

## 1. The cash-flow agent for a hotel buyer

### 1.1 Role

The agent is an **observer and explainer**, scoped to one tenant and one hotel/department at a time. It reads existing operational facts, detects time-sensitive and money-sensitive situations, and produces a ranked set of *reasons to look* and *options to consider*. It does not buy, pay, approve, settle, reprice, count stock, or move money. HV remains non-custodial (`lib/fintech/external-only.ts`; capability 17 in `docs/product-capability-integrity-matrix.md` — V).

Every output must name: the tenant/hotel scope, the source record IDs it relied on, the time window, the assumptions (especially any forecast), a confidence label, and whether any saving is an estimate or an observed result. In shadow mode outputs are labelled `INFERENCE` and are measured against actual buying behaviour before any execution gate is considered (ADR-0002 §Consequences — S/proposed).

### 1.2 What it watches

| Signal | Existing sources to read (V) | Trigger to surface | Guard on interpretation |
|---|---|---|---|
| **Payables due** | `Invoice.dueDate`, `netPayable`, `subtotal`, `total`, `status`, `paymentStatus`, `paidDate`, `retentionReleaseDate`, `taxInvoiceVerified`, `etaStatus`/`etaUuid`, `platformFee`; `Payment`, `PaymentAllocation`, `CreditTransaction`; `CreditLine`, `Hotel.creditLimit/creditUsed`; `PaymentTerm` | Due date inside a buyer-configurable horizon; retention release approaching; unpaid matched invoice with an ETA-cleared status; credit headroom shrinking against dated obligations | Only *recorded* obligations. The agent does not treat a quote, a draft invoice, or an unmatched document as a payable. It never marks an invoice paid, allocates a payment, or calculates a settlement as if it had occurred. |
| **Quote validity** | `ProcurementQuote.validUntil`, `status` (`QuoteStatus`), `submittedAt`, `taxAmount` (nullable), `deliveryFee`, `leadTimeDays`, `supplierConfirmedConversion`, `factoringDecision`; `RfqRequest.responseDeadline`, `status`, `matchingStatus`, `procurementMethod` (default `SEALED_RFQ`), `exceptionReason` | A quote nearing expiry before a needed order date; a sealed response deadline; a "best" quote with unknown tax or unconfirmed credit conversion; valid quotes about to lapse during an approval | A price without tax, freight, pack/UOM, or credit terms is not comparable. Expired quotes are historical evidence, not executable options. Supplier identity and vendor-owned `productId` stay out of buyer-facing comparisons until the authorized workflow stage. |
| **Price movement** | `Product.unitPrice`, `basePrice`, `pricingMode`, `minOrderQty`; `ProductTierPrice`; `ContractRateBaseline.unitPrice/deliveryFee/taxAmount/validFrom/validUntil`; `ProcurementQuote` history; `ToleranceRule.priceTolBps` (per tenant/category); `SavingsLedger.baseline` | Like-for-like unit or landed cost moves beyond the tenant's tolerance, or a contracted rate expires | Compare same SKU, pack/UOM, tax treatment, delivery terms, credit terms and lead time. Scraped/unverified offers (`Product.source` in the catalog-import classes identified in `docs/handovers/hv-solver-layer.md` S1 — S/V) are not bindable and are not a price benchmark. |
| **Par-level replenishment** | `Product.reorderPoint`, `reorderQty`, `avgDailyUsage`, `leadTimeDays`, `shelfLifeDays`, `temperatureReq`, `lastCountedAt`; `InventorySnapshot.projectedDays`, `consumptionRate`, `occupancyRate`; `ConsumptionForecast.forecastAccuracy/seasonalityFactor/avgDailyConsumption`; `PhysicalInventoryCount` (`PENDING_REVIEW` — observation only); `ReconciliationLineItem.wasteQuantity/varianceQuantity/varianceReason`; `GoodsReceiptNote` + `GrnLineItem`; `ToleranceRule` | Projected days of cover falling inside lead time plus approval time; a count or reconciliation variance outside tolerance; forecast drift against actual consumption; a replenishment window colliding with a quote expiry or a payable due date | The agent consumes forecasts and counts; it does not recompute them or write inventory adjustments. A `PENDING_REVIEW` count is labelled as unconfirmed. Shelf life and minimum expiry tolerance constrain any F&B timing suggestion (ADR-0002 §F&B — S/proposed). |

### 1.3 What it may recommend

All of the following are **recommendations with evidence**, not instructions executed by the agent:

1. **Payables review** — flag which dated obligations need a decision, what cash each implies, and what is known about credit headroom or an externally sourced cash/discount route. Show the arithmetic and the data gaps; do not route or schedule a payment.
2. **Quote action** — "request extension", "re-RFQ this SKU", or "this comparison is not valid until tax/terms are supplied", with the expiring record and deadline named.
3. **Candidate sourcing set** — a short list of bindable suppliers and an indicative allocation for a buyer's review, with the reason each candidate qualifies. Buyer-facing output stays supplier-neutral until the authorized execution stage.
4. **Reorder window** — a suggested order window and a quantity *range* derived from par levels, lead time, forecast, shelf life and observed variance, explicitly marked as dependent on the forecast's accuracy.
5. **Investigation tasks** — "price moved beyond tolerance", "variance needs human cause attribution", "invoice/PO/receipt mismatch blocks a savings claim" — routed to the human owner of that module.
6. **Saving estimate** — a `POTENTIAL` estimate with baseline, formula, evidence IDs and exclusions, recorded only through a human-approved write path if the owner authorizes one (O1). Otherwise it is displayed as an estimate and written nowhere.

### 1.4 What it must never do without a human

| Forbidden action | Human/authority that owns it |
|---|---|
| Create, approve, reject, cancel or transition a PO/order, including anything that would change `Order.status` or bypass `Order.paymentGuaranteed` | Procurement/Finance via the Authority Matrix (G3) and payment-guarantee gate (G10) |
| Initiate, schedule or settle a payment; mark an invoice matched or paid; allocate a payment; post a journal; book a fee | Finance; existing invoice-matching, payments and accounting modules |
| Select a quote winner, commit to a supplier, disclose supplier identity/private terms early, or set supplier verification | Procurement under the sealed-RFQ and verification rules |
| Change a price, contract rate, credit limit, or factor an invoice; trigger a Smart Fix; bind a funder route | Finance / external licensed funder; factoring gate and ETA validator (G10, G11). Smart Fix autonomy belongs to the Inventory & Cashflow stream's spec, not this agent |
| Adjust a physical count, write off waste, change a par level, or overwrite a forecast | Inventory/operations owners of `PhysicalInventoryCount`, `InventoryReconciliation` and `ConsumptionForecast` |
| Read outside the tenant/hotel scope, bypass `requirePermission`, suppress an audit entry, or expose ETA keys/payloads in UI | Hard prohibition under G1, G2, G4 and G11 |
| Claim a saving as `REALIZED` or `VERIFIED` from a proposal, an unmatched invoice, or an unverified forecast | Requires matched/issued evidence and the existing `SavingsLedger.verifiedById/verifiedAt` human sign-off |

A gate result, alert, or estimate produced by this agent is **never** an authorization to transact. This mirrors the verified rule in `lib/fintech/factoring-gate.ts`: "No gate result is a payment itself — it only authorises or refuses a payment instruction" (V).

---

## 2. Cost reduction: concrete levers, required data, honest measurement

### 2.1 Measurement rules that apply to all four levers

- **Baseline first.** State the comparator explicitly: same hotel/department, same SKU and pack/UOM, same tax treatment, same delivery and credit terms, same volume, and a dated window. Prefer actual paid/issued amounts; a forecast-based baseline is an estimate.
- **Landed cost, not sticker price.** Use item cost + platform fee + logistics + VAT + expected waste + stockout risk as the intended Total Cost of Procurement definition (ADR-0002 §Correctness — S/proposed), and list which components are actually observable before subtracting them.
- **Status ladder.** Use the existing `SavingsLedger` statuses honestly: `POTENTIAL` (idea), `EXPECTED`/`NEGOTIATED` (agreed but not settled), `REALIZED` (observed in matched/issued records), `VERIFIED` (human sign-off with `verifiedById`/`verifiedAt`), `DISPUTED`/`REVERSED` when challenged (V). A green calculation is not proof of cash saved.
- **No double counting.** One primary lever per SKU-period; if consolidation and quote comparison both contribute, name the primary attribution and list the other as context. Never add the same invoice-price delta to both.
- **Net, not gross.** Deduct incremental freight, minimum-order and pack-size effects, switching costs, concessions given up, holding cost and expected waste/stockout changes. Report gross and net separately.
- **Volume and seasonality normalization.** Compare at the same demand level; normalize by occupied room-nights or actual consumption where the category is occupancy-driven (`ConsumptionForecast.consumptionPerOccupiedRoom`, `InventorySnapshot.occupancyRate` — V).
- **Ex-ante vs ex-post.** Ex-ante numbers are decision support with assumptions; ex-post numbers require matched invoices, receipts and reconciliation. Both carry evidence IDs and a review window owner decision (O3).

### 2.2 Lever 1 — Consolidating suppliers

- **Data it needs:** `SpendRecord` + `PurchaseOrderLineItem`/`OrderItem` by (tenant, hotel, department, category, SKU, period); `Product.supplierId` and `Supplier` status/verification; `ContractRateBaseline` and valid `ProcurementQuote` history; `GoodsReceiptNote`/`ReconciliationLineItem` variance and waste by supplier; delivery fees and lead times; `ToleranceRule`.
- **Method:** group comparable demand across periods (and, only with owner permission, across properties in the same tenant), then test whether fewer bindable suppliers can cover the same SKUs and volumes at equal or lower *net landed* cost with no worse lead time, quality variance or waste.
- **Honest measurement:** `baseline net landed cost of the same basket under current suppliers − net landed cost of the same basket under the proposed set`, using a dated basket and deducting extra freight, minimum-order changes, switching cost and any observed variance deterioration. Count as `POTENTIAL` until actual POs and invoices under the new allocation exist; `REALIZED` only on matched evidence; `VERIFIED` after human sign-off.
- **Do not:** count a supplier's lower catalogue price as a consolidation saving if capacity, expiry, or service makes it unexecutable; disclose a prospective supplier identity in buyer-facing discovery.

### 2.3 Lever 2 — Quote comparison

- **Data it needs:** `RfqRequest` (deadline, status, sealed method, normalized item key, pack description, contract baseline), `ProcurementQuote` (unit/credit/cash price, quantity, delivery fee, tax amount, validity, lead time, `supplierConfirmedConversion`, factoring decision), `ContractRateBaseline`, `ToleranceRule`, `SavingsLedger`.
- **Method:** normalize every valid quote to one comparable landed unit cost for the same quantity, pack/UOM, tax, freight, lead time and credit terms; rank alternatives; show why an apparently cheaper quote is or is not executable.
- **Honest measurement:** `accepted comparable quote's net landed cost − best *valid and executable* comparable quote's net landed cost at the decision date`. Do not compare against an expired quote, a quote with unknown tax, or a source that could not be bound. Deduct switching/friction costs. Mark `POTENTIAL` until the accepted quote becomes a confirmed order and then an issued/matched invoice; do not add the same delta to the consolidation lever.
- **Do not:** expose vendor-owned product IDs or supplier identity before the authorized stage; treat a sealed response as public market data.

### 2.4 Lever 3 — Wastage reduction

- **Data it needs:** `ReconciliationLineItem.wasteQuantity/varianceQuantity/varianceReason/unitCost/totalValue`, `InventoryReconciliation` period and status, `PhysicalInventoryCount` (with `PENDING_REVIEW` status), `GoodsReceiptNote`/`GrnLineItem` batch and receipt data, `Product.shelfLifeDays/temperatureReq`, `InventorySnapshot`, `ConsumptionForecast`, `ToleranceRule`.
- **Method:** identify where order quantity, pack size, cadence, expiry risk or receipt variance is generating avoidable waste; suggest a *review* of timing and quantity, not a write-off. Cause attribution (spoilage, expiry, over-ordering, receiving variance, theft) requires human review.
- **Honest measurement:** `baseline waste value rate − post-change waste value rate`, where rate = `wasteQuantity × unitCost / receivedQuantity × unitCost` for the same SKU/category, normalized to occupied room-nights or actual consumption. Include only waste that a human attributes to a changeable purchasing decision; exclude counted-but-unreviewed variance and anything already claimed as a price saving.
- **Do not:** infer waste from a model alone, edit counts, or double count the same avoided waste as both a reorder-timing and a wastage saving.

### 2.5 Lever 4 — Reorder timing

- **Data it needs:** `Product.reorderPoint/reorderQty/avgDailyUsage/leadTimeDays/shelfLifeDays`, `InventorySnapshot.projectedDays/consumptionRate/occupancyRate`, `ConsumptionForecast` and `ProductSeasonality`, `GoodsReceiptNote` lead-time reality, `RfqRequest.responseDeadline` and `ProcurementQuote.validUntil`, `PaymentTerm`/`Invoice.dueDate` for cash timing, `ToleranceRule`, `SavingsLedger`.
- **Method:** compare the current par trigger with a proposed order window over the same demand horizon: move orders early enough to cover lead time plus approval time, but late enough to avoid expiry and needless holding, and quote expiry before an approval completes.
- **Honest measurement:** against a fixed-par baseline under identical demand: `(avoided stockout cost + avoided emergency freight + avoided expiry waste + valid price/timing benefit) − (extra holding/capital cost + extra freight + any new waste)`. Verify ex-post with actual receipts, `InventorySnapshot`, reconciliation and invoice prices; cap any avoided-stockout claim at a documented, human-approved valuation.
- **Do not:** claim a timing saving when the same benefit is already counted as a wastage or quote-comparison saving, or when it depends on an unapproved credit/factoring route.

### 2.6 Five-line lever summary

1. **Consolidate suppliers:** read spend, contracts, quotes, variances and supplier status; saving = net landed basket cost before vs after, verified on matched invoices.
2. **Compare quotes:** read RFQ deadlines and normalized valid quotes; saving = accepted vs best executable comparable quote at decision time, never an expired one.
3. **Reduce waste:** read reconciliation, counts, GRN, shelf life and forecast; saving = normalized waste-value rate reduction with human cause attribution.
4. **Time reorders:** read par, lead time, forecast, quote validity and due dates; saving = net of avoided stockout/expiry/emergency freight minus holding cost.
5. **All four** stay `POTENTIAL` until real POs, invoices, receipts and reconciliation support them; `VERIFIED` requires a named human reviewer.

---

## 3. Boundary with existing modules (no duplication)

| Module / spec stream | It already owns | This agent may read | This agent must not do |
|---|---|---|---|
| **Procurement — RFQ, quotes, PO/order, Authority Matrix** (V schema: `RfqRequest`, `ProcurementQuote`, `PurchaseOrder`, `PurchaseOrderLineItem`, `PurchaseOrderApproval`, `PurchaseOrderHistory`; `lib/auth/authority-matrix.ts` V) | Sealed matching, quote lifecycle, PO journey, approvals, order-state mutations | Valid quotes, deadlines, candidate bindable suppliers, PO/order status, approval state | Create or transition a PO/order; select a winner; reimplement matching or an approval gate; disclose supplier identity early |
| **Procurement + Budgetary spec stream** (`docs/handovers/hv-procurement-budgetary-layer.md` — S) | PO journey state machine, `SpendRecord` writes, budgets, `PurchaseOption`, `LatestPriceWinnerHeat`, dimension store | Spend, budget envelopes, purchase-option comparisons as *inputs* | Duplicate budget math, write `SpendRecord`, define a second PO state machine or price-winner store |
| **Invoice matching, payables and payments** (`Invoice`, `Payment`, `PaymentAllocation`, `CreditTransaction`, `DocumentProcessing`; three-way-match route noted in `docs/remediation-status-2026-09-30.md` — V; `docs/hv-network-execution-prd.md` describes the intended flow — S) | Match validation, invoice state, ETA status, due/paid facts, payment recording, payment status display | Matched invoice amounts, due dates, `taxInvoiceVerified`, `etaStatus`, payment facts as *sources* | Mark matched/paid, post or allocate payments, submit ETA, maintain a second payables ledger, or treat an unmatched invoice as due cash |
| **Wastage / reconciliation** (`InventoryReconciliation`, `ReconciliationLineItem`, `PhysicalInventoryCount`, `GoodsReceiptNote` — V) | Observed waste, variance, counts, receipt facts, cause/review workflow | Waste/variance/count facts and human review outcomes | Create a new waste taxonomy/model, adjust counts, write off stock, or infer a cause without human review |
| **Forecast and par levels** (`ConsumptionForecast`, `ProductSeasonality`, `InventorySnapshot`, `Product.reorderPoint/reorderQty/avgDailyUsage` — V) | Demand forecast, seasonality, projected days, par parameters | Forecast, accuracy and projected cover as *inputs*, with their confidence | Recompute the forecast, overwrite par values, or present a forecast as fact |
| **Inventory & Cashflow Optimization spec stream** (`docs/handovers/hv-inventory-cashflow-layer.md` — S) | Grid auction allocation, smart-fix autonomy, factoring gate / money-moved discipline, funder readiness | Gate results and recorded money-moved facts when present | Reimplement auction allocation, smart fixes, factoring gates, funder readiness or money movement |
| **Solver / decision plane** (ADR-0002 — S/proposed) and **Solver Layer spec** (`docs/handovers/hv-solver-layer.md` — S) | Proposal mechanics, auditor verdicts, tool registration, re-solve policy, shadow-mode verification | The *discipline*: recommend-only, evidence IDs, `INFERENCE` labels, `VERIFIED` before approval | Create a second solver, a second approval path, or bypass the auditor/Finance separation |
| **ETA and fintech gates** (`lib/eta/*`, `lib/fintech/*` — V) | ETA validity, payment guarantee, factoring eligibility, fee priority, non-custodial boundary | Pass/fail facts and documented gate reasons | Touch ETA keys, infer eligibility, or turn a gate result into an action |

**Cross-cutting constraints:** every read is tenant-scoped (`lib/tenant/scope.ts`, G1) and hotel/department-scoped where the data supports it; permission checks stay server-side (G2); outputs are auditable and anonymity-clean until the authorized stage; no new API route, model, migration, configuration, or client-side role/tenant state is introduced by this spec. If a needed fact does not exist in the sources above, the agent reports the gap rather than inventing data.

---

## 4. Open questions for the owner

1. **O1 — Output surface:** in v1 may the agent only explain recommendations in the buyer workspace, or may it write proposal artifacts? If writes are allowed, which approved surface carries them, given ADR-0002 is still Proposed?
2. **O2 — Payables scope:** should "payables due" mean `Invoice.dueDate`/`netPayable` only, or also retention releases, credit-line utilization and funder disbursement timing? Who owns the cash-need forecast?
3. **O3 — Baselines and windows:** what trailing window and seasonality normalization are acceptable for each lever, and what materiality thresholds (`priceTolBps`, count/weight tolerance, occupancy change) should trigger a watch item?
4. **O4 — Quote comparability:** which comparator is authoritative when sealed responses differ in tax, pack, freight, credit conversion and lead time? Can an anonymous ranked shortlist be shown before supplier identity is allowed?
5. **O5 — Attribution:** what is the rule when two levers overlap on the same SKU-period, and who signs `SavingsLedger.verifiedById` for `VERIFIED` — procurement, Finance, or the auditor?
6. **O6 — Par-level authority:** which source wins when `Product.reorderPoint/reorderQty` disagrees with `ConsumptionForecast`/`InventorySnapshot`, and who may approve a par-level change?
7. **O7 — Scope of consolidation:** may the agent compare spend across properties inside one tenant, or only within one hotel/department? (Tenant isolation is non-negotiable; this is about *buying-group* permission.)
8. **O8 — Cash-price timing:** is the cash-vs-credit 48-hour discount window a cost lever for this agent, or exclusively owned by the factoring gate / Inventory & Cashflow stream? What independent funder baseline would be used to measure a benefit?
9. **O9 — Release gate:** how long in shadow mode, what acceptance thresholds (acceptance rate, cost delta, waste variance, stockout avoidance, budget adherence), and who decides that any recommendation may become actionable?
10. **O10 — Evidence and gaps:** are unmatched invoices, `PENDING_REVIEW` counts and scraped/unverified catalog sources always excluded, or is there an explicitly labelled "low confidence" tier for them in buyer-facing output?
