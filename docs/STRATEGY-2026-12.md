# Strategy — December 2026

Synthesis of three specialist briefs (`docs/research/`): hospitality demand, unit
economics, go-to-market. Sources and dates live in those files; this document is
the decision layer.

## 1. The market, corrected

| Claim the repo repeats | What the evidence says |
|---|---|
| "Chain hotels are 51.2% of inventory" | **Wrong.** ~220,000 rooms nationally; branded keys ~80,000 in 2025 ≈ **36%**, forecast 92,800 by 2028 (Colliers/Zawya 2026-12-21; MOTA via Egypt Today 2024-05-20) |
| "Demand is on the coast" | **Contradicted.** Cairo branded keys 20,400 → 26,900 (+32%) taking **72%** of new keys by 2028; Hurghada adds ~640, Sharm ~400 |
| "No ETA-native hospitality platform exists" | **Unverifiable negative**, and the compliance is a floor: B2B e-invoicing mandatory since 2022-12-15, fines EGP 20k–100k, no cost deduction without an e-document |
| "No local competitor" | **Wrong.** **Suplyd** (Cairo, explicitly HORECA) raised $2M pre-Series A in Aug 2025, claims 5,000+ customers |
| "$21.54B TAM", "MaxAB $251M/450K", "1,853 factories", "60% storage freed", "$780K found money" | **Unsourced in this pass.** Do not repeat until sourced |

Other structural facts that change decisions:
- Fifty properties is **one enterprise sale** (Travco 68+, Pickalbatros 35) or **dozens of SME sales**. Different products, different sales motion.
- Demand is **sub-market**: in the same half-year El Gouna ran 76% occupancy while Taba Heights ran 20%. One national demand curve is meaningless.
- The pound fell **19.16 → 53.88** per USD since 2022; inflation 33.9% / 28.3% / 14.1%, back to 14.3% in Nov 2026. Price **validity windows**, not discounts, are the binding constraint.
- Factoring is the fast-moving adjacent market: EGP 132.2bn in 2025 (+77.8%), and the FRA now reserves invoices to the factor until disbursement — **the ETA UUID is the receivable's identity**.

## 2. What the customer is actually buying

Not savings, not "AI". **Reconciliation of invoices that already exist.**

A group buying linen from four vendors over WhatsApp cannot show which invoice
covers which delivery — and without an e-document the VAT is not recoverable.
The recurring job that brings them back is the **month-end close**: par count vs
laundry statement vs supplier invoice vs what arrived. If HV is the only place
those four agree, they return monthly because stopping restarts the argument.

## 3. The wedge

Housekeeping consumables (linen/terry → chemicals) for Egyptian-owned Red Sea
groups of **3–12 properties**, onboarded through their **existing suppliers**.
F&B is not first: HORECA distributors already deliver consistent pricing with
embedded financing, and cold chain adds hard FEFO constraints.

Named targets (targets only — no contact, nothing signed): Pickalbatros,
Sunrise, JAZ/Travco, Pyramisa, Baron — routed via industrial laundries, who hold
the statement the buyer cannot reconcile.

## 4. The money

Revenue is **EGP 0 today** (no order has been charged yet), but charging is now
authorised in code: `chargeable: true` in `lib/fintech/fee-math.ts` (Move 0,
commit `d17683349`), supplier-paid 2.0% stepping to 1.75% above 500k/month and
1.5% above 1.5M/month, hotel 0%, no guarantee reserve. Referral-only is retired
for new orders.

Fixed base **EGP 9,575,130/yr**. At 2.0% take: **104 properties** to break even;
521,521 EGP GMV per property per month needed at 150 properties.

**Recommended:** supplier 2.0% (1.75% above 500k/mo, 1.5% above 1.5M/mo), hotel
**0%**. Interior optimum; payer-invariant revenue per order; adoption 85% vs 72%.

Two findings larger than the rate:
- **The 48-hour promise cannot be funded by the fee.** CBE 20% + 6% spread over 73
  days = 5.2% of order value = 2.6× the take rate; supplier nets −0.2%. It is a
  funder product, and any surface promising it today overstates.
- **A 1% payment-guarantee reserve consumes 98% of profit** and sits outside the
  FRA licence (no cash custody).

## 5. Roadmap with gates

| Stage | Gate to pass |
|---|---|
| 0 · Make it chargeable | Owner authorises `chargeable: true`; one real fee calculated end to end — **done in code (Move 0)** |
| 1 · Pilot (8 weeks, 3 properties, free) | ≥1 variance ≥3% the FC did not know; ≥2 repeat orders before any fee exists |
| 2 · First paid group | Monthly close delivered twice; fee collected once |
| 3 · 20 properties | Soundness ≥5/7; cost per property under 12 person-days |
| 4 · Region | Multi-property view shipped; 3 groups live |

Execution rule unchanged: **no new surface while a promise is unsound**
(`node scripts/soundness.mjs` — now **7/7** after Move 3; all 19 in-scope sector
factors are modelled, one is excluded with a recorded reason).

## 6. Decisions (answered, 2026-12-27; owner delegated)

1. **Authorise charging** — yes: `chargeable: true`, supplier-paid, referral-only
   retired for new orders, no guarantee reserve.
2. **Take rate** — supplier-paid **2.0%** (1.75% >500k/mo, 1.5% >1.5M/mo), hotel
   **0%**.
3. **The 48-hour claim** — correct the copy, do not fund it: "published funder
   target, funder-decided".
4. **The false premises** — withdrawn from customer copy and blocked by
   `scripts/guard-claims.mjs`.

## 7. Moves log

- **Move 0** (`d17683349`) — commercial decisions in code and a claims gate.
- **Frontpage temporary revert** (`609fedd1b`) — homepage design restored to the
  2026-12-25 state while the soundness moves continue; claim/copy-gate corrections
  kept. CI integration fee expectation fixed to the authorised 2%.
- **Move 2** — Act 2 "Sense" built: `/properties/[propertyId]/sense` and
  `POST /api/v2/properties/[propertyId]/sense` write the four input tables
  (`ConsumptionForecast`, `RequirementGuestNorm`, `RequirementOpeningStock`,
  `RequirementBudgetBalance`) with Zod, RBAC and property scope resolved from the
  session. `occupancy.driver` → modelled.
- **Move 3** — soundness 1/7 → **7/7**:
  - `shelf-life` + `seasonality` + `lead-time`: dated supply lots expire after
    `Product.shelfLifeDays` (opening stock from today, deliveries from their
    delivery date), expired lots are reported as waste, the recorded seasonal
    factor scales the room norm, and each dated line carries its order-by date
    (flagged when the lead time has already passed).
  - FX group: recorded exchange rates (`RequirementFxRate`), inflation index
    (`RequirementInflationIndex`), should-cost baselines (`RequirementShouldCost`)
    and `Property.revenueCurrency` are recorded on the Sense screen. The plan
    converts foreign prices into the budget currency, ages prices to the delivery
    month, compares against the baseline, states cost in the revenue currency,
    and raises purchases to `Product.minOrderQty` with excess carried as a lot.
    A line with a missing rate/index/baseline is flagged, never guessed.
    Schema migration: `20261227220000_requirement_economics` (additive).
  - `multi-property`: `/properties` is the group plan — every property's dated
    plan, decisions and committed spend by currency in one place.
- **Move 4** — capability matrix and Account surfaces:
  `capabilities/matrix.json` declares what each role can do on web
  (HOTEL, SUPPLIER, SHIPPING, FACTORING, ADMIN) and HOVIN
  (HOTEL, SUPPLIER, ADMIN), with English and Arabic labels.
  `scripts/guard-capabilities.mjs` (in `postbuild`) fails the build when
  `lib/auth/role-policy.ts`, the mobile capability vocabulary or mobile i18n
  drifts. Web `/account` and the HOVIN Account screen show "what this device
  can do" bilingually from it.
- **Move 5** — 8-week pilot prepared, not started: `docs/pilot/PILOT-2026-12.md`
  (3 properties, housekeeping consumables, existing suppliers, free,
  reconciliation-first, week-by-week gates) and `lib/pilot/scorecard.ts`
  (the six success criteria and ten kill criteria as arithmetic, proof
  `tests/p0/pilot-scorecard.spec.ts`). Mobile work parked until the web
  direction is settled.
- **Pilot reconciliation pack** — the pilot instrument is built and tested:
  `/properties/[propertyId]/pilot` close pack (PO ↔ GRN ↔ invoice ↔ payment,
  matched within 48h, receipt gaps, calculated opportunities with published
  method), external invoice intake with a text parser and review step, an
  exception queue with true/false-positive marking, instrumented queue-open
  habit events, weekly scorecard input per property and the group verdict on
  `/properties`. Migration `20261228120000_pilot_reconciliation_pack` (additive).
  Method: `docs/pilot/RECONCILIATION-METHOD.md`.
- **Deployment state** — production is on **`4bf4da9fe`** (verified via
  `/api/health`): frontpage revert, Move 2, Move 4 and Move 5 are live, and
  `20261227120000_requirement_inputs` is applied. Move 3 (`bf8fe4046`) and the
  pilot reconciliation pack are pushed with green CI/local proofs but their
  deploy is refused at the database gate because they change `prisma/`; the
  owner must validate a restorable Neon backup and run `workflow_dispatch` with
  `production_migration_confirmation=APPLY_AFTER_NEON_BACKUP` to apply
  `20261227220000_requirement_economics` and
  `20261228120000_pilot_reconciliation_pack`. Do not push a non-doc commit on
  top before then, or the pending migrations would auto-apply without
  confirmation.

## 8. Still missing

The moat assessment did not run (the background subagent hit a usage limit). It is
the one piece that answers "what stops Suplyd or MaxAB copying this in six
months", and it should be run before Stage 2. Act 2 also has no file import for
opening stock and no live PMS feed yet.
