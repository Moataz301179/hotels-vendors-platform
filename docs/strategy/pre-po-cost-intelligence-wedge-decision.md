# Pre-PO Cost Intelligence — Wedge Decision Record

**Status:** Locked product-class framing + Phase A exploration design (strategy only; no runtime authorization).  
**Date:** 2026-11-22  
**Basis:** Owner brief (Pre-PO fintech/ops intelligence as a major SaaS); ADR-0002 (Proposed); `PRODUCT.md` Virtual Ghost mandate; SAP/Oracle category research in `docs/strategy/pre-po-cost-intelligence-exploration-panel.md`.  
**Does not authorize:** solver engineering, schema changes, dashboard flags, OpenCode scope changes, or production claims of savings.

---

## 0. Product-class correction (owner-directed)

This is **not** a by-product of ordering, factoring, or system integration. It is a **primary scalable SaaS decision product**: a configurable intelligence layer that collapses Operations / Budgeting / Finance debates **before** the purchase order.

Any single input named in conversation (expiry, occupancy, contracts, recycling, guarantees, etc.) is an **illustrative force**, not the product definition. The product is the **tenant-configurable force mix and decision engine** — the same category pattern SAP IBP/MRP and Oracle Hospitality Materials Control / Inventory Management occupy at enterprise scale.

Exploration of this class must use the six-seat panel (CFO, Budgeting, Hospitality Procurement, Devil’s Advocate, Researcher, Software Engineer) in `docs/strategy/pre-po-cost-intelligence-exploration-panel.md`. Architecture seed of record: `docs/strategy/pre-po-one-truth-solver-architecture-agreement.md` — **one-truth deterministic solver**; LLM never decides.

---

## 1. Commercial wedge (locked)

| Decision | Locked value | Rationale |
|---|---|---|
| Product stature | **Primary product class** (decision OS); network/RFQ/fintech are execution and accelerants | Owner: moves hotels for cost intelligence, not ordering cosmetics |
| Primary economic buyers | **Hotel Owner / CFO** + **Ops / F&B / Budget controllers** | Cross-function decision debates — not PO-clerk convenience |
| Operator (not economic buyer) | **Purchasing** | Executes / pauses / routes accepted recommendations; does not own the ROI story |
| First proof context (not the whole product) | One coastal 4–5★; one category beachhead for measurement | Proof of realized EGP ≠ definition of the SaaS |
| Property profile | Coastal 4–5★, 100+ rooms (Sharm / Hurghada preferred); profile must record storage + portfolio topology | Seasonality and cash-cycle pressure; chain vs 1–2 sites changes force mix |
| Differentiator framing | **Pre-PO Cost Control Plane** — configurable “buy / don’t buy / when / under which constraints” | Same class as enterprise planning/cost control; Egypt-native + anonymous network rails |
| Product class | **Tenant-configurable decision SaaS** for Operations + Budgeting + Finance — not a fixed cost-% template pack | Client perspectives, input ratios, and force mix differ; one global formula is false |
| Explicit non-goals for Phase A | Treating one example force as the product; full digital twin day one; automated settlement; replace the buyer; claiming ERP displacement without integration strategy | Keep category stature without example-creep or consulting folklore |

## 1A. Product law — configurable force mix (locked)

Owner clarification (2026-11-22): this layer is itself a large SaaS capability. Its job is to **collapse Ops / Budget / Finance decision debates** before the PO, using each client’s own perspectives and input-element ratios — not industry-standard percentages or a single applied cost template.

**Locked principles:**

1. **Shared engine, tenant policy.** One solver/Ghost methodology; per-tenant **force weights, constraints, and ratios** (e.g. occupancy sensitivity, waste tolerance, cash priority, service-protection floor).  
2. **Profile dimensions are first-class**, not afterthoughts. At minimum the engine must accept:
   - **Storage model:** no storage / limited cold chain / full stores (changes days-of-cover and buy cadence).  
   - **Portfolio topology:** single property vs 1–2 sites vs chain (changes aggregation, budget ownership, and who approves).  
   - **Decision force mix:** relative weight of occupancy outlook, stock/expiry risk, budget envelope, cash headroom, and (later) other earned signals.  
3. **No universal ideal waste % or universal food-cost template** as the product. Hotel-specific baselines and declared ratios only.  
4. **Configuration is productized, not consulting folklore.** Every force weight and constraint must be versioned, auditable, and replayable for that tenant week — otherwise HV becomes bespoke services, not SaaS.  
5. **Phase A still starts with one hotel profile** to prove realized EGP. Proving configurability does *not* require shipping every profile variant on day one; it requires capturing the pilot’s profile + force mix explicitly so the second client is a configuration, not a rewrite.

## 2. Phase A signal set (locked)

Only these four input families may drive Phase A recommendations:

1. **Occupancy outlook** — weekly / forward occupancy (may start as manual spreadsheet or PMS export).
2. **Stock & expiry** — on-hand counts plus batch/expiry where available (physical count or GRN batches).
3. **Invoice / purchase history** — category SKU spend and quantities for a trailing baseline window.
4. **Category budget / cash headroom** — F&B envelope and any stated cash constraint for the pilot weeks.

Deferred until Phase A produces **realized** EGP savings (or a documented kill decision):

- Maintenance contracts and service schedules  
- Guarantee / warranty windows  
- Recycling and yield computations  
- Ideal wastage % as a normative target without hotel-specific baseline  
- Full cash-year calendar automation beyond the pilot weeks  
- Contract renegotiation engines  

## 3. Authority model (inherited, not reopened)

Per `docs/adr/0002-procurement-decision-plane.md` (Proposed — still pending runtime approval):

- Solver / Ghost **proposes** only (recommend-only).  
- Independent verification path before Finance treats a finding as actionable.  
- Finance approves envelopes; Purchasing supervises / pauses.  
- Network RFQ / PO / GRN / invoice executes only after human authority.  
- HV does not underwrite, disburse, or allege fraud.

## 4. Success metric (locked)

Primary KPI for any Phase A pilot: **realized EGP saved and/or avoided waste** on the pilot F&B SKU set, with proposed vs actual logged.

Not success: number of AI recommendations generated, model demos, or unverified “potential” savings marketed as outcomes.

## 5. Relationship to OpenCode / MVP rails

Do **not** pause finishing the trustworthy web/mobile procurement spine. Intelligence without demand → receive → invoice rails has nowhere to land. Phase A may run as a **shadow / semi-manual pilot protocol** in parallel with rails work.

## 6. Next artifact

Operational detail lives in:

`docs/strategy/pre-po-cost-intelligence-90-day-pilot-protocol.md`

Exact next owner actions:

1. Confirm exploration via the specialized panel (`docs/strategy/pre-po-cost-intelligence-exploration-panel.md`) — not a single general agent.  
2. Nominate one coastal pilot hotel (or confirm discovery is still pending) only as a **measurement beachhead**, not as the product definition.  
3. Approve protocol without mistaking illustrative forces for the whole model.
