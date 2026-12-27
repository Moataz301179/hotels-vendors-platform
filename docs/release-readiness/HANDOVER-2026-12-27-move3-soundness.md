# Handover — 2026-12-27: Move 3, soundness 7/7

## Source revision

- Base: `7bb1e0348` (HOVIN phone nav fit — unblocks the required chromium check
  that was failing on `/hovin` since the phone mockups shipped).
- This handover's commit: Move 3 (perishable timing, economics, group plan).

## Soundness before → after

`node scripts/soundness.mjs`: **1/7 → 7/7**. All seven declared outcomes are
sound; 19 sector factors are modelled, 0 absent, 1 excluded (`labour.cost`).

## Changed scope

### 3a — perishables, seasonality, lead time

- `lib/requirements/engine.ts`:
  - `consumeDatedSupply(day, demand, lots)`: FIFO by expiry; a lot whose expiry
    is before the day is waste and is not carried; returns shortfall, carry,
    remaining lots and expired quantity. `demandQuantity` helper added.
  - `resolveFx`, `convertCurrency`, `agePrice` helpers for the economics below.
- `lib/requirements/plan.ts`:
  - `Product.shelfLifeDays` now bounds supply: opening stock expires
    `shelfLifeDays` from today (age is not recorded); a delivery expires
    `shelfLifeDays` from its delivery date. Expired quantity is stated in the
    row impact and `evidence.expiredToday`.
  - `ConsumptionForecast.seasonalityFactor` scales the room-based norm.
  - Each row carries `orderBy` = delivery date − `Product.leadTimeDays`; a
    purchase whose order-by date has passed is flagged (`decision: "flag"`) with
    the reason, not funded.
- `lib/requirements/sense.ts` + `components/v2/property-sense-form.tsx`:
  season factor field on the ROOMS basis, stored on the forecast.
- `app/(app)/properties/[propertyId]/requirements/page.tsx`: "Order by" and
  "Order qty" columns.

### 3b — economics (migration `20261227220000_requirement_economics`)

- Schema (additive): `RequirementFxRate`, `RequirementInflationIndex`,
  `RequirementShouldCost`, `Property.revenueCurrency`; migration SQL matches
  the schema exactly (`prisma migrate diff` → empty migration).
- `lib/requirements/sense.ts`: accepts `revenueCurrency`, `fxRate`,
  `inflation`, and per-item `shouldCost`; writes them in the same transaction
  and audit entry. `propertySenseContext` prefills them.
- `lib/requirements/plan.ts`:
  - `Product.minOrderQty` raises a purchase; the excess is carried as a dated lot
    (so it can expire for perishables) and priced in the budget gate.
  - `currency.fx` + `budget.currency-match`: an aged price in another currency
    is converted into the budget currency at the latest recorded rate on or
    before today (or the inverse of the reverse pair); no rate → flag.
  - `inflation.index`: price aged from `Product.updatedAt` to the delivery month
    by monthly compounding at the recorded annual rate; no index → flag.
  - `fx.revenue`: when `Property.revenueCurrency` differs from the budget
    currency, cost is stated in the revenue currency at a recorded rate; no
    rate → flag.
  - `savings.baseline`: recorded should-cost is converted to budget currency
    and compared with the aged price; saving is stated in impact/evidence; no
    baseline → flag instead of claiming a saving.
- `components/v2/property-sense-form.tsx`: fields for revenue currency,
  exchange rate (from/to/rate), annual inflation %, and per-item should-cost.

### 3c — multi-property group view

- `lib/requirements/group.ts`: `groupPlan(actor, now)` summarises every property
  reachable under the shared property-scope rule — rows, fund/defer/flag counts,
  committed spend by budget currency, and organisation totals.
- `app/(app)/properties/page.tsx`: now the group plan (metrics + property table
  with inputs/plan links).
- Proof: `tests/p0/group-plan.spec.ts` (scope, totals, spend per currency).

### Proof & register

- New tests: `tests/p0/perishable-and-timing.spec.ts` (12),
  `tests/p0/plan-economics.spec.ts` (12), `tests/p0/group-plan.spec.ts` (3).
- Updated tests: `tests/p0/property-requirements.spec.ts`,
  `tests/p0/property-sense.spec.ts`, `tests/p0/domain-gate.spec.ts` (absent
  factors are still named; owner-raised factors must be absent-and-named or
  modelled with proof).
- `domain/factors.json`: all six previously absent/partial factors → modelled
  with evidence and proof (shelf-life, lead-time, seasonality, currency.fx,
  inflation.index, savings.baseline, budget.currency-match, fx.revenue,
  minimum-order, multi-property).
- `intent/model.json`: `requirement.engine` evidence/proof extended.
- Docs: `SCREEN-MAP.md`, `STRATEGY-2026-12.md`, gap register row 8.

## Verification

- `npx vitest run`: **1521/1521** passed (275 files).
- `npx tsc --noEmit`: clean.
- Integration on disposable local Postgres: **53/53** passed.
- Migration: applied to a DB built from the previous schema; `prisma migrate
  diff` against the new schema reported an empty migration. Disposable DBs
  created and dropped.
- `SESSION_SECRET=… npm run build`: passed; postbuild gates PASS — palette,
  design, intent, copy, claims, domain (**6/7 sound before group**, then
  **7/7** after `multi-property`).
- Browser: `/hovin` text-overflow gate passes at desktop-1440, laptop-1280,
  tablet-768 against a local production build (`7bb1e0348` CSS fix). Local
  placeholder-Clerk failures on `/dashboard` and `/onboarding` are environment
  only (CI has the real test keys).

## Unresolved risks

- **Production deploy is blocked by the governance gate on this push** because
  it changes `prisma/`. The workflow requires the owner to run
  `HotelsVendors Production Deploy` via `workflow_dispatch` with
  `production_migration_confirmation=APPLY_AFTER_NEON_BACKUP` after a restorable
  Neon backup is validated. Until then production stays on the last deployed
  sha (verify with `pm2 describe hotels-vendors-production | grep 'exec cwd'`).
- The plan now flags any purchase line missing a recorded inflation index,
  should-cost baseline, or (for cross-currency lines) FX rate. A hotel that has
  not recorded those on the Sense screen will see flagged lines by design.
- Opening stock age is not recorded: expiry is counted from today for opening
  stock, which is the generous assumption. A production-date field would be
  stricter.
- `public/proof/solver-demo-run.json` is a recorded demo certificate and still
  says "Savings vs should-cost: insufficient history"; it was not regenerated.
- The moat assessment is still not produced (background subagent hit a usage
  limit).

## Exact next action

1. Owner: run the production deploy workflow with the migration confirmation
   (after a restorable Neon backup), then verify the deployed sha and apply the
   pending migrations (`20261227120000_requirement_inputs`,
   `20261227220000_requirement_economics`).
2. Move 4: web/mobile capability matrix (`capabilities/matrix.json`) and
   divergence gate — only now that 7/7 is sound.
3. Move 5: 8-week pilot (3 properties, housekeeping consumables, existing
   suppliers, free, reconciliation-first) with the success and kill criteria in
   `docs/research/gtm-onboarding-2026-12.md`.
