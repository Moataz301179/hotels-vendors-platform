# Pre-PO Cost Intelligence — Exploration Agent Panel

**Status:** Recommended panel for idea exploration (not a runtime product build).  
**Date:** 2026-11-22  
**Purpose:** Owner directed that this layer is a **primary scalable SaaS decision product** (Ops + Budgeting + Finance), not a by-product of ordering/factoring and not a single-example feature (e.g. expiry). This document names the specialized seats that should explore it — beyond a single general advisor.

---

## 0. Framing correction (locked)

| Wrong frame | Correct frame |
|---|---|
| “Add expiry / waste tips to procurement” | Configurable **pre-PO decision OS** per tenant |
| “Nice-to-have next to RFQ / factoring” | Core product class that collapses Ops / Budget / Finance debates |
| “One cost-% template for Egypt hotels” | Shared engine + **tenant force mix, ratios, storage, portfolio topology** |
| “Pilot SKU feature” | Enterprise-grade planning / cost-control SaaS category (see §1) |

Illustrative inputs (expiry, occupancy, contracts, recycling, etc.) are **examples of forces**, not the product definition.

---

## 1. What SAP and Oracle actually do (research snapshot)

Enterprise vendors already prove this category is **scalable SaaS/ERP**, not bespoke consulting:

### SAP

- **[SAP Integrated Business Planning (IBP)](https://www.sap.com/products/scm/integrated-business-planning.html)** — cloud planning across demand, supply, inventory, and S&OP; optimization, analytics, collaboration; inventory trade-offs (carrying cost vs service).
- **MRP in SAP S/4HANA** — monitors stock, identifies shortages, generates procurement proposals / purchase requisitions from configured material master data ([SAP Learning — MRP](https://learning.sap.com/courses/business-processes-in-sap-s-4hana-sourcing-procurement/running-materials-requirements-planning)).
- Hospitality/tourism deployments (e.g. SAP Business One + purchasing/inventory by cost center, occupancy-linked purchasing narratives in partner solutions such as [DOT Solutions — Hotels & Tourism](https://dotsolutions.io/en/industrias/hoteleria-turismo/)).
- Hotel groups run **centralized procure-to-pay on SAP** as an efficiency platform (e.g. NH / Minor purchasing platform narrative: [Purchasing Platform](https://corporate.minor-hotels.com/en/development/operational-capacity/purchasing-platform)).

**Pattern:** one engine; master data + parameters per material / plant / org; proposals before commitment; humans authorize.

### Oracle

- **[Oracle Hospitality Inventory Management Cloud](https://docs.oracle.com/en/industries/food-beverage/back-office/invug/c_inventory.htm)** — enterprise inventory / cost control for F&B operators; real-time cost influences; analytics with Reporting & Analytics.
- **[Oracle Hospitality Materials Control](https://www.oracle.com/assets/hospitality-materials-control-2798419.pdf)** — procurement, inventory, cost of sales, order proposals, waste/spillage tracking, multilevel purchasing authorization, portfolio views (outlet → property → chain), B2B ordering.
- Works with Simphony / POS so consumption and stock proposals scale from single site to multiproperty ([Simphony Cloud overview PDF](http://kit.bh/miclayer/Downloads/simphonycloudservice.pdf)).

**Pattern:** hospitality-vertical cost & materials control as a **productized system** — configurable per property/outlet, not one fixed percentage sheet.

### Implication for HotelsVendors

SAP/Oracle validate: **parameterized planning + cost control before / around the PO is a major product category and scales**. HV’s distinct Egypt / anonymity / network / Ghost angle is not “whether the category is real” — it is whether HV can own a **lighter, hospitality-native, tenant-configurable decision plane** that coexists with or feeds ERP/PMS rather than pretending ERP does not exist.

---

## 2. Why a single general agent is insufficient

A general coding/advisory agent defaults to:

- turning one vivid example into the whole product,
- shrinking a category thesis into a pilot feature,
- optimizing for “ship a wedge” before the **product class** is held correctly.

This exploration needs **specialized major seats** with adversarial challenge — same discipline as the existing Debate V2 protocol (`docs/debate-archive/2026-11-20-single-rfq-premise/business-model-debate-protocol.md`).

---

## 3. Recommended major agent panel

### 3A. Reuse existing Debate V2 seats (mandatory)

| Seat | Why for Pre-PO Cost Intelligence |
|---|---|
| `hv-egypt-hospitality-researcher` | Egypt ops reality: storage, seasonality, chains vs independents, what data hotels actually have |
| `hv-unit-economics-optimizer` | SaaS unit economics of a decision product (not only marketplace take-rate) |
| `hv-moat-defensibility-analyst` | Moat vs SAP/Oracle Materials Control / IBP, FutureLog, Ultra, distributors |
| `hv-bd-gtm-strategist` | Beachhead packaging: sell “decision OS” vs sell “procurement network” |
| `hv-architecture-data-reviewer` | Whether ADR-0002 / solver / Ghost can become a real bounded context |
| `hv-data-security-officer` | Tenant isolation of force profiles, occupancy/finance data, disclosure gate |
| `hv-design-critic` | CFO / Controller / Purchasing surfaces — not marketplace chrome |
| `hv-devils-advocate` | Attack “scalable” vs “consulting in disguise”; attack example-creep |
| `hv-executive-panel` | CEO/CFO/COO/CRO: is this the primary product or a module? |
| `hv-reconstruction-architect` | Survivors → product blueprint only |

### 3B. Existing code personas to involve (secondary)

From `lib/agents/agents.ts`:

| Persona | Role in exploration |
|---|---|
| `business-strategist` | Category positioning vs ERP and Egypt competitors |
| `fintech-architect` | Where cash/credit force sits **without** HV becoming a lender |
| `integration-lead` | Coexistence with Oracle / SAP / Opera — feed / read / never rip-and-replace by default |
| `auditor` | Governance: recommend-only, evidence grades, no auto-PO |
| `data-harvester` | Competitive/pricing signals for category proof |

Runtime debate agents in `lib/agents/debate-engine.ts` (Demand, Procurement, Inventory, Cashflow, Compliance) are **order-time** agents — useful later inside the engine, not as the strategy board.

### 3C. Missing specialized seats to add (required for a serious panel)

These are **not** adequately covered today and should be stood up as named exploration agents before deeper productization:

| New seat | Mandate |
|---|---|
| `hv-enterprise-cost-intelligence-po` | Owns the product class: configurable force mix, profiles, multi-property policy — **not** feature tickets |
| `hv-erp-displacement-strategist` | SAP IBP/MRP + Oracle Materials Control TCO; coexist vs displace; what HV must never rebuild |
| `hv-solver-operations-research` | Constraint/optimization science for tenant-weighted forces; reproducibility; shadow metrics |
| `hv-hospitality-ops-practitioner` | F&B Controller / Purchasing / coastal GM voice — storage none vs full, 1–2 hotels vs chain |
| `hv-fpa-budget-controller` | Budget envelopes, departmental allocation, year timing of cost cuts — Finance language |
| `hv-saas-packaging-architect` | Seats, SKUs of the decision product, implementation package vs pure self-serve, expansion path |
| `hv-anonymity-trust-counsel` | How a decision OS stays supplier-neutral until disclosure |

### 3D. Cursor / Cloud Agent types to run (practical)

When exploring in Cursor Cloud, prefer **parallel specialized Task agents**, not one general chat:

1. `generalPurpose` or Debate seats for market + ERP research  
2. `hv-system-auditor` — only to audit claims vs repo truth (does not invent strategy)  
3. Separate agents for: ERP strategist, OR/solver scientist, hospitality ops practitioner, FP&A, SaaS packaging  
4. `hv-devils-advocate` style pass last  

Do **not** use a single coding agent as the sole “professional advisor” for this category thesis.

---

## 4. Exploration questions the panel must answer (not the generalist alone)

1. Is Pre-PO Cost Intelligence the **primary product** HotelsVendors sells to Owners/CFOs, with the network as execution rails — or a module of the network?  
2. What is the minimum **Tenant Decision Profile schema** that makes client-to-client difference configuration, not custom code?  
3. Against Oracle Materials Control / SAP planning, where does HV win in Egypt in 24 months (data, ETA, anonymity, liquidity referral, Arabic ops) — and where must HV **integrate** instead of compete?  
4. Which forces are core vs illustrative? (Occupancy, budget, cash, stock, contracts, recycling, guarantees — ranked by availability and decision value.)  
5. How does chain vs single-property change packaging and pricing without breaking the engine?  
6. What kill criteria prove “scalable SaaS” rather than “high-touch consulting”?

---

## 5. Exact next action

1. Owner confirms: Pre-PO Cost Intelligence is explored as a **primary product class** (this doc §0).  
2. Stand up seats in §3C (even as session prompts) and run a Debate V2–style round on the six questions in §4.  
3. Keep OpenCode rails work parallel; do not collapse the category into an expiry-date feature ticket.  
4. General advisors (including this coding agent) may facilitate and write artifacts — they do **not** replace the specialized panel.
