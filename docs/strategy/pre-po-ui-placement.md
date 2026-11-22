# Pre-PO Solver — Where it shows in the UI

**Date:** 2026-11-22  
**Status:** Concept preview wired (synthetic beachhead). Not live hotel data.

## Honest answer

Until this change, the solver existed only as:

- architecture docs  
- `lib/pre-po/one-truth/`  
- vitest proofs  

…with **no dashboard surface**. That is why you could not see it.

## Where it shows now

| Surface | Path | What you see |
|---|---|---|
| **Hotel Today (primary teaser)** | `/dashboard` | “Pre-PO Cost Control — This week’s one-truth decisions” panel under the ops band (HOTEL role) |
| **Deep page** | `/pre-po` | Full panel + architecture pointers |
| **Side nav** | Plan and control → **Pre-PO decisions** | Link to `/pre-po` |
| **API** | `GET /api/v2/pre-po/concept?storage=FULL\|NONE` | JSON decisions (auth required) |

## Labels you must see

- `CONCEPT PREVIEW — synthetic beachhead SKUs, not live hotel data`  
- Evidence grade `INFERENCE`  
- Recommend-only (no PO / no money)

## How to verify visually

1. Sign in as a hotel workspace user.  
2. Open `/dashboard` — panel below “Today’s operating picture”.  
3. Toggle **FULL storage** vs **NONE storage** — chicken qty and hash should change; re-run same profile → same hash.  
4. Open `/pre-po` from nav or “Open Pre-PO”.

## Still not built

- Live occupancy/stock feeds into the panel  
- Accept → RFQ/PO handoff wiring  
- Virtual Ghost chrome around findings  
- Production claim of realized savings  
