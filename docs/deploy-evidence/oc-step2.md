# OC Step 2 Evidence

## Scope
- Carrier reassignment history/receipt safety + carrier reassigned event wiring.
- Minimal edits only in allowed Step 2 areas; tests first.

## Files touched (Step 2)
- `lib/carriers/reassignment.ts` (new)
- `lib/carriers/index.ts` (new)
- `app/api/v2/carrier-assignments/reassign/route.ts` (new, v2 path)
- `prisma/schema.prisma` (additive OC block: `CarrierAssignmentHistory`, relation; additive ActionType `CARRIER_REASSIGNED`)
- `prisma/migrations/20261201020000_oc_carrier_assignment_history/migration.sql` (additive oc_ migration)
- `tests/oc/carrier-reassignment.spec.ts` (new)
- `tests/oc/carrier-reassignment-states.spec.ts` (new)
- `tests/oc/carrier-reassignment-e2e-db.spec.ts` (new, throwaway DB gated)
- `docs/deploy-evidence/oc-step2.md` (this file)

## Not touched
- No forbidden Codex-owned paths.
- No existing audit/network ledger semantics changed.
- No schema/model/column alterations to existing tables except additive enum value and additive relation field on `CarrierOrderAssignment` for new history table.

## Commands/results
- `npx vitest run tests/oc/carrier-reassignment.spec.ts tests/oc/carrier-reassignment-states.spec.ts` PASS (2 files, 4 tests)
- `OC_TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55434/hv_oc_step2 npx vitest run tests/oc/carrier-reassignment-e2e-db.spec.ts` PASS (1 test) on throwaway local Postgres
- `npx vitest run` PASS (217 files, 2 skipped; 1063 tests, 2 skipped, 1 failed initially due audit-enum contract, fixed by additive enum)
- `npx tsc --noEmit` PASS
- `next build` not rerun in Step 2 (no UI/routes affecting build beyond additive API; can rerun on request). 

## Behavior proven
- Reassign before pickup: history row created, `carrier.reassigned` emitted.
- Reassign in transit: assignment remains IN_TRANSIT, history created.
- Reassign after delivery: assignment remains DELIVERED (receipt safety), history created, GRN creation still works on throwaway DB; `carrier.reassigned` contract event emitted.

## Not proven
- Authenticated browser/manual API proof for `/api/v2/carrier-assignments/reassign` (local Clerk/dev env constraint).
- Full reassignment integration into every carrier/shipping operational endpoint (kept minimal; Step 2 added dedicated v2 reassign endpoint).
