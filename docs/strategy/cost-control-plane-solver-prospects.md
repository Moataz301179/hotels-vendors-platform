# Cost Control Plane — Two Advanced Solver Prospects (Hospitality)

**Date:** 2026-11-22 (Africa/Cairo)  
**Status:** Strategy prospects only — not build authorization.  
**Product name:** Cost Control Plane (primary decision SaaS).  
**Grounding:** Makook / Dayos-class pitch ([Shark Tank Egypt clip](https://www.youtube.com/watch?v=ymcFOg56Pa0)) software-core demo (~7:27–8:10) + locked one-truth architecture (`pre-po-one-truth-solver-architecture-agreement.md`).

## Extracted software core (from the demo)

English ASR of the clip (CBC Egypt, ~9:05 total). From ~7:27 the founder walks the product path:

1. **Profile the client** — sector → industry → operational specifics that change the model.  
2. **Select capability modules** — system chooses additional features for that combination.  
3. **Bind data locations** — declare which signals exist and where they live.  
4. **Map the organization** — every entity’s relationship to every other entity is explicit.  
5. **Show ROI** — after the model runs against that map.  

Earlier core claim (~6:08): convert the organization into a **mathematical representation**, run it on a **solver grid**, so one decision is jointly feasible across production, shipping, and warehouse — not separate departmental guesses; generative AI outputs probabilities, this class claims constrained truth.

Hospitality translation of that core: Cost Control Plane must (a) profile the hotel, (b) bind signals, (c) know outlet/store/cost-center relationships, (d) emit one hashed decision artifact humans still authorize.

---

## Prospect A — Monolithic Hospitality Solver Grid

**Thesis:** One joint optimization model of the hotel operating system for the planning horizon (week / event window), same spirit as Makook’s “solver grid.”

### How it is implemented

- **Org graph (first-class):** properties → outlets (F&B / HK / Eng) → stores (dry/cold) → cost centers → budget envelopes → cash headroom.  
- **Decision variables:** buy qty, transfer qty, hold/defer, prep-ahead, protect-buy for service-critical SKUs, optional banquet lock lots.  
- **Hard constraints:** L0/L1 budgets, credit/cash, cold/dry capacity, service floors, banquet/contract commitments, MOQ/lead-time feasibility.  
- **Soft forces (weights from ProfileStore):** occupancy outlook, expiry/waste risk, price windows, working-capital pressure.  
- **Engine:** MIP / CP-SAT (or staged LP + discrete lot rounding) over the freeze; pure function; `solverSemVer` + artifact hash.  
- **Operate cadence:** weekly (or event) freeze → solve → auditor recompute → Controller/Finance gate → RFQ/PO handoff. Re-solve only on new freeze.

### How it operates in hospitality

GM / Controller sees one Cost Control Plane run: “this week’s buys” already respect kitchen fridge limits, banquet locks, and cash — Purchasing does not re-arbitrate between F&B and Finance in a meeting.

### Strengths / risks

- Strength: true integrated truth (Makook analogue).  
- Risk: data hunger (needs a real org map + store capacities); slow to onboard Egyptian hotels with sparse systems; OpenCode rails must not be blocked waiting for a full twin.

---

## Prospect B — Federated Force Planes + Binding Arbitrator

**Thesis:** Do not build one giant twin first. Run specialized deterministic **force planes**, then a **binding arbitrator** that merges them under ProfileStore weights into one hashed artifact.

### How it is implemented

- **Plane set (versioned catalog):**  
  - Demand/cover plane (occupancy → outlet demand → days-of-cover targets)  
  - Perishables / expiry plane  
  - Store-capacity & transfer plane  
  - Cash / budget envelope plane  
  - Service-protection plane (never stock-out critical guest SKUs)  
- Each plane is a pure solver with its own certificate (inputs hash + outputs).  
- **Arbitrator:** deterministic merge — hard constraints from cash/budget/capacity planes **cut** the feasible set; soft planes only reorder inside it; tie-break rules from profile.  
- **LLM role (optional, outside hash):** help map messy POS/Excel into typed signals; never sets qty/money.  
- **Operate cadence:** same weekly freeze, but hotels can enable planes gradually (FULL storage hotel enables expiry+capacity early; NONE storage skips capacity plane).

### How it operates in hospitality

Coastal 4–5★ starts with demand + budget + service-protection only; adds perishables when cold-chain data exists; chain HQ later turns on multi-site transfer plane — same product class, configuration not fork.

### Strengths / risks

- Strength: SaaS-native configurability; matches locked “shared engine, tenant policy”; faster beachhead.  
- Risk: arbitration bugs can look like “politics in code” if certificates are weak; must prove composed hash = f(all plane certificates, profile, arbitratorSemVer).

---

## Comparison (decision aid)

| Dimension | Prospect A — Monolithic grid | Prospect B — Federated planes |
|---|---|---|
| Makook fidelity | Highest (one grid, joint truth) | Medium (same outcome class via merge) |
| Time-to-beachhead | Slow | Faster |
| Data completeness gate | Strict | Progressive |
| Multi-property | Harder initially | Natural plane extension |
| Fits current shadow module | Stretch from today’s SKU solver | Natural evolution of force catalog |
| OpenCode conflict | Higher (needs org map UX) | Lower (Cost Control workspace + profile config) |

## Recommendation for next owner choice

If the goal is **category stature equal to industrial decision OS** and you will fund org-graph + capacity data: prefer **A**.  
If the goal is **ship a primary SaaS pillar on Egyptian hotel reality without waiting for a twin**: prefer **B**, with an explicit roadmap that B’s arbitrator can later call an A-style joint model as one optional “deep plane.”

Neither prospect authorizes production money writes. One-truth law and human ApprovalGate remain mandatory in both.
