# Pre-PO Cost Intelligence — 90-Day Pilot Protocol

**Status:** Strategy / pilot design — **shadow mode**. No runtime solver build, schema migration, or production UI is authorized by this document.  
**Date:** 2026-11-22  
**Companion decision:** `docs/strategy/pre-po-cost-intelligence-wedge-decision.md`  
**Anchors:** `PRODUCT.md` (Virtual Ghost), `docs/adr/0002-procurement-decision-plane.md` (Proposed), `docs/audits/virtual-ghost-operational-intelligence-addendum.md`, `lib/intelligence/core/types.ts` evidence labels, `SavingsLedger` model fields.

---

## 0. Purpose

This protocol is a **measurement beachhead** for a primary product class (tenant-configurable Pre-PO decision SaaS for Ops / Budget / Finance). It is not the definition of the product. Illustrative forces (including expiry) are examples only.

Prove — with one coastal hotel and one category beachhead — that HotelsVendors can surface **controllable pre-PO decision quality**, get humans to act or deliberately refuse, and measure **realized EGP** outcomes under that hotel’s own force mix.

If the beachhead cannot show measured savings (or a clear, evidence-backed kill reason), do not claim the category is validated — but do not shrink the product class into a single-example feature either. Category exploration belongs to `docs/strategy/pre-po-cost-intelligence-exploration-panel.md`.

---

## 1. Pilot scope

| Dimension | In scope | Out of scope |
|---|---|---|
| Property | One 4–5★ coastal hotel (Sharm / Hurghada preferred) | Multi-property rollout |
| Category | Perishable F&B (chilled / frozen / short shelf life) | FF&E, services, maintenance, chemicals (unless owner later expands) |
| Personas | CFO/Owner (ROI), F&B Controller (waste), Purchasing (operator) | Supplier-facing Ghost UX in Phase A |
| Cadence | Weekly recommendation pack (5–10 findings max) | Continuous autonomous buying |
| Mode | Shadow / recommend-only; semi-manual data intake allowed | Settlement initiation, factoring auto-trigger, PO auto-create |
| Signals | Occupancy outlook, stock/expiry, invoice history, category budget/cash headroom | Contracts, guarantees, recycling/yield, full-year cash automation |

**SKU set size:** 15–40 SKUs with known units, shelf life, and at least 8 weeks of purchase history. Prefer high-velocity protein, dairy, produce, and beverage lines the F&B Controller already tracks for food cost %.

### 1.1 Tenant profile & force mix (required at week 0)

This product is **not** a one-template cost-% pack. Before any finding is issued, lock a versioned **Tenant Decision Profile** for the pilot hotel:

| Profile field | Why it changes computation |
|---|---|
| Storage model (`NONE` / `LIMITED` / `FULL`) | No-store properties force smaller, higher-frequency buys; full stores allow cover days and FEFO math |
| Portfolio topology (`SINGLE` / `MULTI_SITE` / `CHAIN`) | Budget ownership, aggregation, and approval path differ |
| Occupancy force weight (0–1) | How hard occupancy outlook pulls quantity |
| Expiry / waste force weight (0–1) | How hard shelf-life and waste history pull “buy less / FEFO” |
| Budget force weight (0–1) | Envelope protection vs service protection |
| Cash force weight (0–1) | Timing of buys inside cash-tight weeks |
| Service-protection floor | Minimum cover days or “never cut SKU X in peak” rules |
| Declared ratios / perspectives | Client-stated targets (e.g. food-cost band, waste ceiling) — **hotel-specific**, never a global industry default sold as truth |

Weights must sum to a documented policy (normalize to 1.0 or record absolute priorities with a written tie-break). Changing weights mid-pilot creates a new profile version; prior weeks keep their version for fair reconciliation.

Phase A still uses only the four signal families; the profile changes **how** those signals are mixed, not which deferred signals are unlocked.

---

## 2. Roles and RACI

| Role | Hotel | HotelsVendors | May | May not |
|---|---|---|---|---|
| Economic sponsor | Owner / CFO | Account lead | Approve envelope, accept ROI report | Be sold “guaranteed savings” |
| Domain operator | F&B Controller | Pilot analyst | Validate waste/expiry logic, accept/refuse findings | Alleged fraud narratives |
| Execution | Purchasing | — | Pause, route accepted actions into existing buy path | Edit approved envelopes silently |
| Proposal | — | Ghost / pilot analyst (human-in-loop OK) | Emit labelled findings | Execute money movement |
| Verification | Finance or designated verifier | Independent check (second person or auditor checklist) | Mark VERIFIED / FLAGGED / REJECTED | Approve without evidence IDs |
| Platform boundary | — | HV ops | Keep anonymity / referral-fintech rules intact | Underwrite, disburse, or bind offers from Ghost |

---

## 3. Data intake protocol (Phase A signals only)

### 3.1 Occupancy outlook

- **Minimum:** next 7 and next 28 days occupancy % (or rooms sold / available).  
- **Preferred:** daily rooms occupied + known group/event overlays the hotel is willing to share.  
- **Provenance:** PMS export, weekly ops sheet, or signed manual submission.  
- **Label if incomplete:** widen confidence; never invent occupancy.

### 3.2 Stock and expiry

- Weekly physical count for pilot SKUs (or GRN batch/expiry if already captured).  
- Fields: SKU id/name, unit, on-hand qty, earliest expiry (if applicable), count date, counter id.  
- Variance vs book is recorded; unexplained variance is **INFERENCE**, not fraud.

### 3.3 Invoice / purchase history

- Trailing **12 weeks** preferred; **8 weeks** minimum of category invoices or PO lines for pilot SKUs.  
- Fields: date, SKU, qty, unit cost, currency (EGP), document ref.  
- Vendor identity may be held hotel-side for the pilot workbook; any HV network artifact must obey anonymity rules until disclosure gate.

### 3.4 Category budget / cash headroom

- Monthly F&B (or pilot sub-category) budget remaining.  
- Optional: cash/credit headroom note for the next 2–4 weeks (qualitative OK: “tight / normal / peak buffer”).  
- No factoring initiation from this field.

### 3.5 Semi-manual allowance

Phase A may run entirely on a **tenant-private pilot workbook** (spreadsheet) + weekly review call. Platform write paths are not required to start. If platform models are used later (`InventorySnapshot`, `ConsumptionForecast`, `ReconciliationLineItem`, `SavingsLedger`), keep shadow labels and tenant scoping.

---

## 4. Weekly operating rhythm

| Day | Activity |
|---|---|
| D0 (baseline week) | Lock SKU set, baseline waste/spend, occupancy series, budget envelope |
| Each Mon | Ingest occupancy + stock/expiry + any new invoices |
| Each Tue | Generate ≤10 Ghost findings; attach evidence IDs and EGP bands |
| Each Wed | Verifier pass → VERIFIED / FLAGGED / REJECTED |
| Each Thu | CFO/Controller review: Accept / Refuse / Defer with reason code |
| Each Fri | Purchasing executes only **Accepted** actions via existing buy process (WhatsApp/Excel or HV RFQ — either is valid for Phase A measurement) |
| Week+1 | Reconcile outcomes; update Savings ledger rows (proposed → verified → realized) |

**Hard cap:** never more than 10 open recommendations per week. Quality over volume.

---

## 5. Virtual Ghost finding taxonomy (Phase A)

Align with existing evidence hierarchy in `lib/intelligence/core/types.ts` and the Ghost mandate in `PRODUCT.md`:

| Evidence grade | Meaning | May be shown as |
|---|---|---|
| `FACT` | Direct observation from a permissioned source (count, invoice line, stated occupancy) | Observed |
| `DERIVED_FACT` | Deterministic computation from facts (e.g. days-of-cover = stock / avg daily use) | Calculated |
| `INFERENCE` | Reasoned interpretation (overbuy relative to occupancy drop) | Estimate — not guaranteed |
| `CALCULATED_OPPORTUNITY` | Evidence-backed methodology for EGP impact band | Potential impact range |
| `SCENARIO` / `HYPOTHESIS` | Assumption-led what-if | Scenario only — never marketed as savings |

**Never:** allege fraud; convert SCENARIO → FACT; fabricate customer proof; guarantee savings.

### 5.1 Finding types allowed in Phase A

| Code | Category | Title | Required evidence | Default grade | Typical action |
|---|---|---|---|---|---|
| `PREPO_OCC_OVERBUY` | OPERATIONAL_SIGNAL | Overbuy vs occupancy outlook | Occupancy series + trailing consumption + open/planned order qty | INFERENCE | Buy less / delay |
| `PREPO_EXPIRY_RISK` | OPERATIONAL_SIGNAL | Expiry risk before expected consumption | Stock + expiry + consumption rate + occupancy | DERIVED_FACT → INFERENCE for $ | FEFO / reduce / stop reorder |
| `PREPO_WASTE_REPEAT` | OPERATIONAL_SIGNAL | Repeated waste on SKU | Waste qty history + purchases | FACT (waste rows) + INFERENCE (cause) | Cut par / change cadence |
| `PREPO_BUDGET_BREACH` | FINANCIAL_SIGNAL | Category envelope at risk | Budget remaining + planned buys | DERIVED_FACT | Reallocate / defer non-critical |
| `PREPO_CASH_TIMING` | FINANCIAL_SIGNAL | Bad timing vs cash headroom | Cash note + large planned buy + occupancy | INFERENCE | Shift week / split buy |
| `PREPO_SHOULDER_STOCK` | OPERATIONAL_SIGNAL | Restocking into shoulder / off-peak | Season or occupancy trend + stock days cover | INFERENCE | Freeze reorder |
| `PREPO_PRICE_DRIFT` | COMMERCIAL_SIGNAL | Unit cost drift vs baseline | Invoice unit costs over window | FACT / DERIVED_FACT | Investigate; optional sealed RFQ later |
| `PREPO_STOCKOUT_RISK` | OPERATIONAL_SIGNAL | Service risk if cut too far | Occupancy uptick + low cover days | INFERENCE | Protect buy (cost control ≠ stockout) |

### 5.2 Finding types explicitly deferred

| Deferred code | Why deferred |
|---|---|
| `PREPO_CONTRACT_WINDOW` | Needs maintenance / supply contract graph |
| `PREPO_GUARANTEE_LAPSE` | Needs warranty/guarantee registry |
| `PREPO_RECYCLE_YIELD` | Needs yield/recycling computations and kitchen process data |
| `PREPO_IDEAL_WASTE_PCT` | Normative “ideal %” without hotel-specific baseline is theater |
| `PREPO_YEAR_CASH_CALENDAR` | Full financial-year automation beyond pilot weeks |

### 5.3 Finding record shape (pilot workbook or future API)

Every finding must carry:

1. `findingId`, `tenantId`, `weekId`, `skuIds[]`  
2. `type` from §5.1  
3. `statement` (one sentence, plain language)  
4. `evidenceGrade` + `evidenceRefs[]` (document/count/occupancy row IDs)  
5. `confidence` 0–1 with one-line reasoning  
6. `impactEgp`: `{ low, high, basis }` — band, never a single fake precision number  
7. `recommendedAction`: one of `DO_NOT_BUY` | `BUY_LESS` | `BUY_LATER` | `FEFO_PRIORITY` | `PROTECT_BUY` | `INVESTIGATE_PRICE`  
8. `recommendedQtyDelta` (signed) when applicable  
9. `verifierStatus`: `PENDING` | `VERIFIED` | `FLAGGED` | `REJECTED`  
10. `decision`: `ACCEPT` | `REFUSE` | `DEFER` + reason code  
11. `savingsStage`: `POTENTIAL` → `EXPECTED` (accepted) → `VERIFIED` (method checked) → `REALIZED` (reconciled) | `FORGONE` (refused with outcome)

Map to platform `SavingsLedger` stages when/if wired: keep potential / expected / verified / realized distinct — never collapse them in reporting.

### 5.4 Reason codes (Accept / Refuse / Defer)

- `ACCEPT_QTY` / `ACCEPT_TIMING` / `ACCEPT_FEFO`  
- `REFUSE_SERVICE_RISK` / `REFUSE_SUPPLIER_CONSTRAINT` / `REFUSE_DATA_DISTRUST` / `REFUSE_OTHER`  
- `DEFER_NEED_COUNT` / `DEFER_NEED_OCCUPANCY` / `DEFER_FINANCE`

---

## 6. Success metrics and kill criteria

### 6.1 Primary KPI (must report)

**Realized EGP impact on the pilot SKU set over 90 days**, defined as:

\[
\text{Realized} = \sum (\text{accepted recommendation EGP effect reconciled after the fact})
\]

Where each realized row cites:

- Baseline path (what would have been bought / wasted without the action)  
- Actual path (what was bought / wasted)  
- Method note (conservative; prefer under-claim)

Report separately:

- **Avoided waste EGP**  
- **Avoided overbuy EGP**  
- **Forgone savings** (refused recommendations that later proved correct)  
- **False alarms** (accepted recommendations that harmed service or missed occupancy)

### 6.2 Secondary KPIs

| Metric | Target for “continue” signal | Notes |
|---|---|---|
| Acceptance rate of VERIFIED findings | ≥ 40% by weeks 5–8 | Below 25% after week 8 → process/trust failure |
| Verifier FLAG/REJECT rate | ≤ 30% of proposals | High reject → methodology broken |
| Stockout incidents on pilot SKUs attributed to accepted cuts | 0 severe / ≤ 1 minor | Service protection gate |
| Median findings per week | 5–10 | Cap enforced |
| Data completeness (4 signal families) | ≥ 80% of weeks | Incomplete weeks widen bands; do not fake data |
| Potential → Realized conversion | Track; no vanity target early | Honesty > optimism |

### 6.3 Kill / pivot criteria (any one is enough to stop expansion)

1. After 90 days, **realized EGP ≈ 0** and Controller/CFO still distrust the evidence grades.  
2. Data cannot be supplied for ≥ 3 of 4 signal families for 4+ consecutive weeks.  
3. Accepted cuts cause repeated stockouts or guest-facing F&B failures.  
4. Pilot requires deferred signal families (contracts/recycling/etc.) before any value appears — thesis was wrong for Phase A.  
5. Hotel will only engage if HV guarantees savings or initiates settlement — out of product boundary.

### 6.4 Pass criteria to enter Phase B (productize Ghost wedge)

All of the following:

1. At least one **realized** savings or avoided-waste ledger with CFO acknowledgment (not marketing copy).  
2. Taxonomy types in §5.1 used with evidence grades correctly applied in review samples.  
3. No fraud allegations or guaranteed-savings language in pilot materials.  
4. Clear list of which findings should become first Ghost UI cards (still recommend-only).  
5. Anonymous RFQ path remains optional for Phase A; Phase B may wire **Accepted** `BUY_*` actions into HV RFQ only with disclosure rules intact.

Phase B does **not** unlock Phase C signals automatically; each new signal must earn its place by improving accuracy or realized capture.

---

## 7. 90-day timeline

### Days 0–14 — Setup

- Nominate property; confirm CFO + F&B Controller sponsors.  
- Lock SKU set and baseline (spend, waste, occupancy).  
- Build pilot workbook templates (intake + findings + savings ledger).  
- Train on evidence grades and “signal ≠ guaranteed outcome.”  
- No public marketing of pilot results.

### Days 15–45 — Shadow recommendations

- Weekly rhythm live.  
- Emphasize `DO_NOT_BUY` / `BUY_LESS` / `BUY_LATER` / `FEFO_PRIORITY`.  
- Measure acceptance and early reconciliations.  
- Adjust methodology; do not expand signal set.

### Days 46–75 — Decision quality

- Tighten EGP bands; track false alarms and forgone savings.  
- CFO mid-pilot review: keep / kill / narrow SKUs.  
- Optional: one Accepted action routed through HV sealed RFQ **if** rails and anonymity are ready — not required for pass.

### Days 76–90 — Reconciliation and decision

- Close realized ledger; write pilot report (facts vs inferences separated).  
- Owner decision: **Pass → Phase B Ghost productization**, **Extend 30 days**, or **Kill**.  
- Update repository handover with revision, evidence, risks, next action — no credentials or personal hotel data.

---

## 8. Reporting template (pilot report sections)

1. Property profile (anonymous in public docs: “Coastal 4–5★, Red Sea”)  
2. SKU set size and category  
3. Data completeness by week  
4. Findings issued / verified / accepted / refused  
5. Realized EGP (avoided waste vs avoided overbuy)  
6. False alarms and service incidents  
7. What the hotel said was valuable vs noise  
8. Recommendation: Pass / Extend / Kill  
9. Explicit non-claims (no guaranteed savings; no competitor defeat claimed)

---

## 9. Guardrails checklist (every finding, every week)

- [ ] Tenant-private; no supplier identity in HV-shared artifacts before disclosure gate  
- [ ] Evidence grade present; SCENARIO never sold as FACT  
- [ ] EGP shown as band with basis  
- [ ] Recommend-only; no settlement / factoring initiation  
- [ ] No fraud language  
- [ ] Service-protection finding available when occupancy rises  
- [ ] Decision + reason code recorded  
- [ ] Proposed vs realized not collapsed  

---

## 10. Exact next actions

1. **Owner:** nominate (or confirm discovery-pending for) one coastal pilot hotel; name CFO and F&B Controller contacts offline — do not commit PII into this repo.  
2. **Owner:** approve this protocol without expanding Phase A signals.  
3. **Ops/product:** prepare blank pilot workbook from §3–§5 (outside or inside repo as non-secret templates only).  
4. **Engineering:** no solver sprint until Pass criteria in §6.4; continue OpenCode rails work uninterrupted.  
5. **Handover:** record pilot start date, SKU count, and week-0 baseline completeness when a hotel is live.

---

## 11. Document control

| Item | Value |
|---|---|
| Supersedes | None (new strategy artifact) |
| Related | `docs/strategy/pre-po-cost-intelligence-wedge-decision.md`, ADR-0002, `docs/handovers/hv-solver-layer.md` (SPEC — not authorized by this pilot) |
| Runtime authorization | **None** |
| Marketing authorization | **None** until realized ledger exists |
