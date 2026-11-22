# Pre-PO One-Truth Solver — Architecture Agreement

**Status:** Panel-agreed architecture; **concept verified** in shadow module (see `docs/strategy/pre-po-one-truth-concept-verification.md`). Production wiring still unauthorized.  
**Date:** 2026-11-22 (Africa/Cairo)  
**Panel (this session):** Finance CFO · Budgeting · Hospitality Procurement · Devil’s Advocate · Researcher · Software Engineer  
**Seed:** Client-tailored, hospitality-specialized Pre-PO decision autopilot — **one truth accuracy / one truth decision** (deterministic), not stochastic AI recommendations that change across runs or agents.

---

## 1. Panel consensus (locked)

| Claim | Consensus |
|---|---|
| Product class | Primary scalable decision SaaS for Ops + Budget + Finance before the PO |
| Tailoring | Per-client **configuration** (profile), not a codebase fork per hotel |
| Hospitality specialization | Bounded force catalog + storage/topology enums — different clients, same engine |
| One truth | Same frozen inputs + same profile version + same solver version → **identical decision artifact hash** every time |
| AI / LLM role | May explain or help map messy inputs (with human confirm); **must never decide quantity, money, timing, or approval** |
| Autopilot meaning | Autopilot of **method** (always the same correct computation), not unsupervised spend. Humans authorize money and raise the PO |
| Verdict | **CONDITIONAL GO** — all six seats align on architecture below; Devil’s Advocate conditions are acceptance gates, not rejection of the category |

---

## 2. Seat verdicts (summary)

| Seat | Verdict | Non-negotiable |
|---|---|---|
| **CFO (Finance)** | CONDITIONAL | Deterministic decision record with cash/budget/period impact; bit-identical replay; fail closed on missing critical inputs |
| **Budgeting** | CONDITIONAL | L0/L1 envelopes are **hard constraints**; client ratios = versioned policy pack; no global food-cost template as product truth |
| **Hospitality Procurement** | CONDITIONAL | Storage and chain topology change the math; Purchasing executes only after Controller + Finance authority; never invent occupancy/stock |
| **Devil’s Advocate** | SURVIVES IF GATES HOLD | Data completeness, self-serve config (not consulting), propose-and-bind liability, no LLM in decision hash, workflow attachment |
| **Researcher** | CATEGORY REAL | Matches SAP IBP/MRP and Oracle Hospitality Materials Control / Inventory Management pattern: parameterized engines, not chatbots |
| **Software Engineer** | BUILD THIS SHAPE | Pure solver + ProfileStore + freeze/hash/replay; LLM outside the hash path |

---

## 3. Agreed architecture

```mermaid
flowchart TD
  profile[ProfileStore_versioned]
  ingest[SignalIngest]
  freeze[FreezeInputSnapshot]
  solver[DeterministicSolver_pure]
  artifact[DecisionArtifact_hashed]
  auditor[Auditor_recompute]
  gate[HumanApprovalGate]
  handoff[ExecutionHandoff_PO_RFQ]

  profile --> solver
  ingest --> freeze
  freeze --> solver
  solver --> artifact
  artifact --> auditor
  auditor -->|VERIFIED| gate
  gate -->|ACCEPT| handoff
  gate -->|REFUSE_DEFER| artifact
```

### 3.1 Components (agreed names)

1. **ProfileStore** — immutable versions of: storage (`NONE|LIMITED|FULL`), portfolio (`SINGLE|MULTI_SITE|CHAIN`), force weights, budget envelopes, service-protection floors, tie-break rules, declared client ratios.  
2. **SignalIngest** — normalizes hospitality signals into a typed bundle with provenance; incomplete data → partial/fail-closed, never invented facts.  
3. **Freeze** — canonical snapshot + `signalBundleHash` before solve (no wall-clock, stable decimals, sorted keys).  
4. **DeterministicSolver** — pure function; hospitality force catalog; hard constraints (budget, cash, service floor); soft forces only reorder inside the feasible set.  
5. **DecisionArtifact** — closed decision enum (e.g. BUY / HOLD / DEFER / BUY_LESS / DO_NOT_BUY / PROTECT_BUY) + qty/timing + force vector + constraint pass/fail + `profileVersion` + `solverSemVer` + hashes.  
6. **Auditor** — independent recompute; `VERIFIED | FLAGGED | REJECTED`; mismatch fails closed.  
7. **ApprovalGate** — Controller (domain) → Finance (envelope) → Purchasing (execute). Solver never writes money.  
8. **ExecutionHandoff** — only after ACCEPT; into existing PO/RFQ path.

### 3.2 One-truth law (agreed)

```
hash(canonical(DecisionArtifact.body)) 
  = f(profileVersion, signalBundleHash, solverSemVer, skuSet)
```

- Two runs with the same freeze **must** match. If not, the build is broken.  
- Solver upgrades bump `solverSemVer`; historical weeks replay on the version that produced them.  
- Multi-agent LLM voting is **forbidden** on the decision path. Different agents exploring strategy is fine; different agents producing different buy quantities for the same freeze is a product failure.

### 3.3 Where flexibility lives (so it is not rocket science)

| Flexible (config) | Fixed (product) |
|---|---|
| Force weights & declared ratios | Hospitality force catalog + constraint types |
| Storage / portfolio enums | Pure solver + hash/replay |
| Envelope sizes & calendars | L0/L1 parent-not-exceeded rule |
| Service-protection floors | Human money authorization |
| Which optional signals are enabled | LLM never in decision hash |

Client A vs Client B = **different Profile versions**, same binary.

---

## 4. Devil’s Advocate gates (must pass to ship beyond shadow)

1. Beachhead data completeness measurable; kill if critical inputs stay missing.  
2. Profile setup self-serve enough that go-live is not perpetual consulting.  
3. Marketed as propose-and-bind, not unsupervised autopilot of spend.  
4. LLM (if any) strictly outside decision hash.  
5. Decision attached to real ordering workflow (export/PO path), not dashboard-only theater.  
6. Positioning vs SAP/Oracle: coexist / lighter Egypt mid-market plane — not fake rip-and-replace.

---

## 5. v1 build boundary (Engineer + panel)

**In v1 (shadow):** ProfileStore, four core signal families (occupancy, stock/expiry-as-force-not-product-center, invoices, budget/cash), pure solver, hash, auditor replay, accept/refuse log, realized EGP linkage.

**Out of v1:** auto-PO, settlement, LLM-as-decider, per-hotel code forks, claiming ERP replacement.

---

## 6. What this panel rejected

- Treating expiry (or any single force) as the product.  
- Stochastic “AI recommendations” as the decision system.  
- One global hospitality cost-% template.  
- Silent overspend past Finance envelopes.  
- Using a general coding agent as the sole architecture authority.

---

## 7. Exact next action

1. Owner accepts this agreement as the architecture seed (or marks CONDITIONAL edits).  
2. OpenCode / engineering may implement only against §3 + §5 after explicit build authorization.  
3. Keep measurement beachhead docs as proof protocol; this document is the **system shape**.  
4. Re-run this same six-seat panel on any proposal that puts an LLM inside the decision hash — automatic FATAL.
