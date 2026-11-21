# HotelsVendors business model — refined from the customer experience backwards

**Status:** Working proposal for owner review. Refines the imported Codex/ChatGPT session and the
locked solver decisions in `docs/adr/0002-procurement-decision-plane.md`. Supersedes no release
artefact; it changes no runtime behaviour.

## 1. The product thesis

> A hotel never runs out, never overbuys, never overpays and never waits for money — without anyone
> in the hotel having to manage suppliers.

That sentence is the test every feature must pass. If a feature makes a hotel person work harder,
it is wrong even if it is technically impressive. We start with that experience and work backwards
to the technology, not the other way around.

The irreducible job is: **turn hotel demand into delivered goods at the lowest Total Cost of
Procurement, with zero compliance or fraud exposure and efficient use of working capital.** The
network is the product. The solver is the mechanism. The dashboards are the governance made visible.

## 2. What we deliberately say no to

Focus is a business-model decision, not a design preference. These are out:

- **Bidding and auctions.** Suppliers list fixed prices and quantities. The solver optimises, not
  haggles. This is the Shark-Breaker premise.
- **Supplier identity before the disclosure gate.** Discovery stays anonymous; identity, source
  URLs, stock, binding offers and private commercial data appear only at authorised execution and
  invoicing stages (`CONTEXT.md`).
- **A generic catalogue as the primary flow.** The home page remains the marketplace/marketing
  platform built on the existing brand. Supplier "doors" are **verified supplier storefronts**.
- **Two purchase routes becoming two systems.** Direct and RFQ are two entry points into one
  account, one ordering flow and one credit-line balance. Credit is reserved on PO approval.
- **Client-side roles, global users, cross-tenant queries, ETA in any UI, websockets for inventory.**
  These are guardrails G1–G10, not preferences.
- **Daily purchase-order churn.** Output cadence is weekly execution and monthly allocation; daily
  signals refine it, they do not fire POs.
- **Direct editing of an approved schedule.** Hotels steer through simulations and change requests.
- **One funder facility per PO becoming an API integration.** Only referral code `chv000` exists.
  The bridge is a funder-confirmed statement bridge: PO reserves capacity, confirmed disbursement
  converts reservation to drawn credit, confirmed repayment restores availability. No double
  deduction. No funder API keys.
- **A five-tab consumer-style HOVIN.** The mobile app maps to the procurement workflow — document
  intake, delivery inspection, goods receipt, funding status — not Today/Catalog/Orders/Alerts/Account.

Deleting these is not subtraction; it is what makes the remaining system simple enough to trust.

## 3. The system, simplified to one principle

**Machines decide quantities. Humans authorise money.**

| Actor | Equivalent | One-line job |
|---|---|---|
| Solver agent | The brain | Proposes budget, parameters, products and schedules from evidence |
| Auditor agent | The conscience | Re-computes and verifies; issues `VERIFIED / FLAGGED / REJECTED` |
| Finance | The signatory | Approves the monthly directive and each weekly schedule |
| Hotel purchasing | The eyes and hands | Observes, flags, pauses, simulates — never creates or approves |
| Supplier | The shelf | Lists fixed price, quantity, batch and expiry |
| Carrier | The route | Fulfils delivery on the supplier's chosen route |
| Funder | The liquidity | Pays within the 48-hour target after HV releases the invoice |
| ETA engine | The compliance backbone | Invisible; issues the UUID, signature is separate |

The four-sided marketplace becomes legible: buyers discover, suppliers list, logistics fulfils,
funders inject liquidity, and two infrastructure layers keep it legal and governed.

## 4. First-principles refinement of the hotel dashboard request

The hotel asked to add suppliers, check budget/accuracy/cost reduction, edit rescheduled purchases,
pause or continue, and request different budget limits. Questioning each requirement separates the
real need from the inherited implementation:

| Stated request | Real need | Refined mechanism |
|---|---|---|
| "Add my own suppliers" | Local supply continuity | Hotel-referred suppliers, tenant-private; platform qualification still required before execution |
| "Mark them verified" | Trust signal | Split fields: `HOTEL_APPROVED` ≠ `PLATFORM_VERIFIED`. One cannot imply the other |
| "Check budget and accuracy" | Confidence in the plan | KPI strip: budget adherence, demand WAPE, cost reduction vs evidence-linked baseline, waste variance, solver acceptance rate, ledger match rate |
| "Edit rescheduled purchases" | Correct a plan that drifted from reality | Change request → solver → auditor → Finance. No inline edit of an approved artifact |
| "Pause or continue" | Intervention without chaos | Pause with reason code and time box; resume always needs Finance re-approval |
| "Different budget limits" | Respond to a material shift | `BudgetRevisionRequest` → solver simulation → auditor → Finance |

This is why the dashboard is a **control surface, not an authorization surface**: real operational
control, intact audit trail.

## 5. Friction pre-mortem — where the model fights reality

Assume the launch failed. These are the likely causes, with the early warning and the guard already
designed in.

| Friction | Early warning | Guard |
|---|---|---|
| Occupancy/reservation data is stale or partial | Confidence band stays wide at L2; WAPE rises | Shadow mode; `INFERENCE` labels; evidence IDs; do not narrow the band on missing data |
| Events and granular usage do not exist in the schema | Solver falls back to consumption-rate inference | Phase 1 accepts this and labels it; event/usage ingestion is Phase 3, not a launch blocker |
| Physical count disagrees with the book | Ledger match rate drops below threshold | Variance inside tolerance allowed with evidence; beyond tolerance blocks the SKU and emits a reconciliation task |
| Expiry/cold-chain ignored | Short-shelf-life SKUs land in monthly cadence | `minExpiryDays`, FEFO, `temperatureReq` are hard constraints; cadence reason is recorded |
| Finance becomes a bottleneck | Approval latency rises; schedules age | Batch approval of the directive; weekly schedule approval; in-tolerance reallocation needs no new approval |
| Re-solving thrash | Version count spikes; confirmations rewritten | Debounce + materiality thresholds; confirmed lines immutable; supersession logged |
| Referred supplier cannot qualify | Candidate pool shrinks; local SKUs uncovered | Referred suppliers enter as candidates; platform qualification is a visible workflow, not a silent rejection |
| Facility holder ambiguity / double deduction | Two POs draw the same balance | One facility holder per PO; reservation → drawn → repayment is one state chain; no funder API keys |
| ETA UUID confused with digital signature | Funder rejects submissions | UUID identifies the ETA record; signature is separate; factoring gate requires `ACCEPTED`/`VALIDATED` |
| Buyer resists losing purchasing authority | Acceptance rate low; change requests spike | Supervisory power is real (flag, pause, simulate, request); KPI strip proves the benefit |
| Interface rejected again | Review fails at browser gate | Dribbble-grade reference set + browser verification at four breakpoints before any code is merged |

## 6. Validation ladder — no friction by construction

| Gate | What is produced | What must be true to pass | Who decides |
|---|---|---|---|
| V0 — Experience | Clickable, Dribbble-grade screens for every role, one screen per role | Renders at 1440/1024/768/390; real product UI, honest empty states; you can perform the four-pillar tasks | Owner, in the browser |
| V1 — Shadow | Solver + auditor on real tenant data, `INFERENCE` labelled | Auditor verdicts recorded; parent-child hashes consistent; no unintended writes | Owner + The Auditor |
| V2 — Bounded execution | Authority Matrix wired; finance approval enforced | Zero unauthorized mutations; ETA and payment gates hold; no double deduction | The Auditor |
| V3 — Network scale | Event/usage ingestion; funder statement bridge | Cost delta and acceptance rate reviewed; shadow gate lifted explicitly | Owner |

**Golden rule from the last failure:** definition of done is the interface actually rendered in the
browser per role, not tokens, not dead components, not a green build. Code does not merge before V0
passes.

## 7. What I need to start

1. Confirm the V0 browser gate is the first deliverable (clickable per-role dashboards, no backend
   changes, no deployment).
2. Confirm the visual direction below, because two project sources currently disagree.
3. Give the full backend/frontend/database reconstruction instructions when you are ready; the
   solver and this business model will be folded into them rather than built separately.
