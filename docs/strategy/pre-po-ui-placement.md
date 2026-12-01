# Cost Control Plane — Where it shows in the UI

**Date:** 2026-11-22  
**Status:** Concept preview wired (synthetic beachhead). Not live hotel data.  
**Product name:** **Cost Control Plane** (primary decision SaaS). “Pre-PO” is **not** an accepted product name.

## Product stature

This is a **primary product class** — tenant-configurable decision infrastructure that collapses Ops / Budget / Finance debates before purchasing executes. It is **not** a dashboard feature chip or an ordering accessory.

Category analogue (Egypt Shark Tank pitch for Makook / Dayos-class systems): mathematical representation of the organization on a solver grid so one decision is jointly feasible across conflicting functions — not generative-AI probabilities.

## Where it shows now

| Surface | Path | What you see |
|---|---|---|
| **Primary workspace** | `/cost-control` | Full Cost Control Plane concept workspace |
| **Legacy alias** | `/pre-po` | Redirects to `/cost-control` |
| **API** | `GET /api/v2/cost-control/concept?storage=FULL\|NONE` | JSON decisions (auth required); `/api/v2/pre-po/concept` re-exports the same |

## Explicit non-touch (OpenCode rails)

Do **not** embed this into `/dashboard`, `app/globals.css`, or `lib/dashboard/role-navigation.ts` while OpenCode owns shell/dashboard redesign. First-class tab/nav entry belongs to that redesign — as a **product workspace**, not a Today teaser.

## Labels you must see

- `CONCEPT PREVIEW — synthetic beachhead SKUs, not live hotel data`  
- Evidence grade `INFERENCE`  
- Recommend-only (no PO / no money)  
- Eyebrow / title language: **Cost Control Plane** / **Primary product class**

## How to verify visually

1. Sign in as a hotel workspace user.  
2. Open `/cost-control`.  
3. Toggle **FULL storage** vs **NONE storage** — recommended qty and hash should change; same profile → same hash.  
4. Confirm `/dashboard` (Today) does **not** embed the plane.

## Still not built

- Live occupancy/stock feeds  
- Accept → RFQ/PO handoff wiring  
- OpenCode shell first-class tab/nav entry  
- Production claim of realized savings  
