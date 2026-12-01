# Pre-PO One-Truth Solver — Concept Verification

**Status:** Concept **TESTIFIED** in-repo (shadow module + automated tests). Not a production deploy; not hotel-live data.  
**Date:** 2026-11-22 (Africa/Cairo)  
**Implements:** `docs/strategy/pre-po-one-truth-solver-architecture-agreement.md` §3 (minimal pure solver)

---

## What was verified

| Claim | Result | Evidence |
|---|---|---|
| Same profile + same signals → same `artifactHash` (25 runs) | **PASS** | `tests/unit/pre-po-one-truth-concept.spec.ts` |
| Auditor recompute → `VERIFIED` | **PASS** | same |
| Profile change (FULL → NONE storage) → different hash, lower buy qty | **PASS** | chicken 100 → 20 |
| Budget hard gate cannot overspend | **PASS** | tight envelope |
| Cash-tight defer on adequate cover | **PASS** | oil → `DEFER` |
| Occupancy change changes spend | **PASS** | low ≤ high |
| Decision modules do not import LLM/AI SDKs | **PASS** | static import ban |
| SKU order independence of freeze hash | **PASS** | reverse order |

**Vitest:** `npm run test:solver -- tests/unit/pre-po-one-truth-concept.spec.ts` → **11/11 passed**.

---

## Code under test (shadow)

- `lib/pre-po/one-truth/` — pure `solvePrePo`, freeze/hash, `auditReplay`
- No money movement, no PO write, no LLM on decision path

---

## Sample beachhead freeze (synthetic SKUs)

| SKU | Action (FULL store) | Notes |
|---|---|---|
| SKU-CHICKEN-IQF | `PROTECT_BUY` qty 100 | service floor |
| SKU-MILK-UHT | `BUY` qty 60 | need cover |
| SKU-OIL-SUNFLOWER | `DO_NOT_BUY` qty 0 | cover sufficient |

Same inputs with `storageModel: NONE` cut chicken recommended qty to **20** (cadence cap) — same engine, different profile.

---

## UI (where it shows)

See `docs/strategy/pre-po-ui-placement.md`.

- `/cost-control` — **Cost Control Plane** primary workspace (not a dashboard feature)  
- Legacy `/pre-po` redirects to `/cost-control`  
- `GET /api/v2/cost-control/concept` — JSON (`/api/v2/pre-po/concept` re-exports)  

Still **concept preview** (synthetic SKUs), not live hotel feeds.

## What this does *not* prove yet

- Live hotel data completeness (Devil gate 1)  
- Self-serve profile UX (Devil gate 2)  
- Realized EGP vs actual hotel buys  
- Production wiring / Authority Matrix / RFQ handoff  

Those remain CONDITIONAL before leaving shadow.

---

## How to re-run

```bash
npm run test:solver -- tests/unit/pre-po-one-truth-concept.spec.ts
```
