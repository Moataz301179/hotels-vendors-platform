# OC Step 3 Evidence

## Scope
- Standard order-step event catalog (owner/trigger/next step/time limit) in `lib/events`.
- Alert rules/deadline sweeper in `lib/alerts`, behind `HV_ALERT_SWEEPER_ENABLED` (default off).
- Inspected and extended existing `tests/p0/alerts-contract.spec.ts`; did not duplicate.

## Files touched
- `lib/events/order-step-catalog.ts` (new)
- `lib/alerts/deadline-sweeper.ts` (new)
- `lib/alerts/index.ts` (new)
- `prisma/schema.prisma` (additive OC block: `AlertEscalation`)
- `prisma/migrations/20261201030000_oc_alert_escalations/migration.sql` (additive oc_ migration)
- `tests/p0/alerts-contract.spec.ts` (extended with sweeper flag-off default contract)
- `tests/oc/step3-order-events.spec.ts` (new)
- `tests/oc/step3-deadline-sweeper.spec.ts` (new)
- `docs/deploy-evidence/oc-step3.md`

## Command results
- `npx vitest run tests/p0/alerts-contract.spec.ts tests/oc/step3-order-events.spec.ts tests/oc/step3-deadline-sweeper.spec.ts` PASS (3 files, 6 tests)
- `npx vitest run` PASS (219 files, 2 skipped; 1067 tests, 2 skipped)
- `npx tsc --noEmit` PASS
- `next build` PASS (HV_INVOICE_MATCH_SHADOW=false, HV_ALERT_SWEEPER_ENABLED=false)

## Proven
- All 9 contract order-step events have owner, trigger, nextStep, timeLimitMinutes catalog entries.
- Deadline sweeper creates escalation for missed deadline when enabled.
- Repeat sweeper run is idempotent for same order/step/deadline window (`windowKey` unique, existing check).
- Sweeper flag default off.

## Not proven
- Running sweeper on a live schedule (15-30 min) in production/runtime worker; logic implemented and tested, scheduler wiring not added as always-on runtime job.
- DB migration applied on real env (only SQL/migration files added; throwaway DB used in prior steps).
