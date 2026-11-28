# OC Step 6 Evidence

## Scope
- Deterministic planning/forecast recommendations in `lib/planning` (+ `lib/forecast` export).
- Reorder, slow-moving, dead stock, anomaly flags, suggested orders; **no auto-purchase**.
- Additive read-only API: `GET /api/v2/planning/recommendations`.

## Files touched
- `lib/planning/recommendations.ts` (new)
- `lib/forecast/index.ts` (new)
- `app/api/v2/planning/recommendations/route.ts` (new)
- `tests/oc/planning-forecast.spec.ts` (new)
- `docs/deploy-evidence/oc-step6.md`

## Command results
- `npx vitest run tests/oc/planning-forecast.spec.ts` PASS (1 test)
- `npx vitest run` PASS (222 files, 2 skipped; 1071 tests, 2 skipped)
- `npx tsc --noEmit` PASS
- `next build` PASS (HV_INVOICE_MATCH_SHADOW=false, HV_ALERT_SWEEPER_ENABLED=false)

## Proven
- Deterministic classification: REORDER / SLOW_MOVING / DEAD_STOCK.
- Anomalies include DEMAND_SPIKE; suggestedOrderQty computed.
- `autoPurchaseEnabled` is false.
- RBAC/eligibility-gated v2 read endpoint compiles and builds.

## Not proven
- Authenticated runtime API call against live tenant inventory data (Clerk keys unavailable).
- Forecast accuracy tuning on real historical demand (deterministic baseline only).
