# Handover — 2026-12-27: frontpage revert, CI fix, Move 2 (Sense)

## Source revision

- Base: `609fedd1b` (temporary frontpage revert to the 2026-12-25 design).
- This handover's commit: Move 2 Sense + integration fee expectation fix.

## Changed scope

### Temporary frontpage revert (`609fedd1b`)

Owner instruction: revert the frontpage design to 2026-12-25 (`1085f2497`) while
non-frontpage moves continue.

- `components/marketing/home-cinematic-hero.tsx`: Dec 25 headline and lead.
- `components/marketing/home-solver-motion.tsx`: restored to `1085f2497`
  (homepage provenance block parked; `/proof/solver-demo-run.json` still served).
- `.github/workflows/ci.yml` + `tests/p0/devops-csp-recovery.spec.ts` +
  `tests/p0/solver-proof.spec.ts`: assert the homepage markers that render.
- Kept only the claim/copy-gate corrections (funder-qualified payout wording,
  "verified commercial record" instead of the flagged internal phrase). No
  imagery, palette or non-homepage surface was reverted.

### CI fix that was blocking every deploy since Move 0

`tests/integration/procurement-lifecycle.spec.ts` still expected the pre-Move-0
1% fee (feeBase 400 → feeAmount 4). The authorised rate is 2.0% supplier-paid,
so the expectation is now appliedRate 2 / feeAmount 8 (hotel order total 476 is
unchanged). Production deploys (`HotelsVendors Production Deploy`) were failing
at `require-main-ref` because the CI `build` check was red on `d17683349` and
`609fedd1b`.

### Move 2 — Act 2 "Sense" (the missing input screen)

- `lib/requirements/plan.ts`: extracted `findPropertyForActor` and
  `propertiesForActor` so the plan reader and the sense writer share one
  tenant/property scope rule.
- `lib/requirements/sense.ts` (new):
  - `senseInputSchema` (Zod): month, basis `ROOMS|GUESTS`, occupancyRate 0–1 or
    guestsPerDay, per-product norm and optional opening stock, optional budget
    with three-letter currency and period dates; rejects duplicates, reversed
    periods, malformed months.
  - `propertySenseContext`: prefills existing rows for the screen, scoped like
    the plan read.
  - `recordPropertySense`: validates products are active, refuses ROOMS basis
    when the property has no room count, then in one RepeatableRead transaction
    upserts `ConsumptionForecast` (ROOMS), `RequirementGuestNorm` for the 7-day
    plan window (GUESTS), `RequirementOpeningStock` for today, and
    `RequirementBudgetBalance` (as of today), then appends an audit entry
    (`EntityName.HOTEL`, `ActionType.UPDATED`, `kind: REQUIREMENT_SENSE`).
- `app/api/v2/properties/[propertyId]/sense/route.ts` (new): `POST`, roles
  `HOTEL`/`ADMIN`, permission `order:create`; tenant and property come from the
  session actor only.
- `app/api/v2/properties/[propertyId]/requirements/route.ts`: added the missing
  `order:read` permission check on `GET` (G2).
- `components/v2/property-sense-form.tsx` (new): the Act 2 form (driver, norms,
  opening stock, optional budget), no raw table or legacy header.
- `app/(app)/properties/[propertyId]/sense/page.tsx` (new): Act 2 screen.
- `app/(app)/properties/page.tsx` (new): property index linking inputs and plan.
- `app/(app)/properties/[propertyId]/requirements/page.tsx`: links to the Sense
  screen from the header and the empty state.
- `components/layout/pulse-sidebar.tsx`, `components/shared/command-palette.tsx`:
  Properties link from the dead `/hotel/properties` to `/properties`.
- `domain/factors.json`: `occupancy.driver` partial → modelled (evidence:
  `lib/requirements/engine.ts`, `lib/requirements/sense.ts`, sense route; proof:
  `tests/p0/property-sense.spec.ts`).
- `intent/model.json`: `requirement.engine` evidence/proof extended with the
  writer and its proof.
- `tests/p0/property-sense.spec.ts` (new, 15 tests): schema contract, ROOMS and
  GUESTS writes, scope, refusals, context prefill, route 401/403/400/404/201.
- `docs/SCREEN-MAP.md`, `docs/STRATEGY-2026-12.md`: Act 2 built, decisions and
  moves log recorded.

## Verification

- `npx vitest run`: **1493/1493** passed (272 files).
- `npx tsc --noEmit`: clean.
- Integration on a disposable local Postgres (`hv_move2_scratch`, created and
  dropped): **53/53** passed, including `procurement-lifecycle` with the 2% fee
  (previously failing in CI); database dropped after the run.
- `SESSION_SECRET=… npm run build`: passed, and postbuild gates all PASS:
  palette (20 surfaces), design (17 on primitives, 15 migrating, 6 sanctioned),
  intent (10 enforced, 4 partial, 1 missing), copy (7 findings, baseline 7),
  domain (9 modelled, 4 partial, 6 absent, 1 excluded; 1/7 outcomes sound),
  claims (2.0% supplier fee, 0% hotel, no reserve, no unqualified 48h, no
  withdrawn premises).
- `node scripts/soundness.mjs`: **1/7** (unchanged — occupancy.driver is no
  longer the blocker; shelf-life and the FX/inflation factors are).

## Unresolved risks

- Production deploy for this commit must be verified after push: CI `build`
  now includes the corrected integration expectation; deploy auto-runs because
  no `prisma/` file changed.
- Opening stock is entered on the screen only — no file import yet.
- No live PMS feed; the hotel records inputs by hand.
- GUESTS basis writes the 7-day plan window only; ROOMS basis writes one month
  at a time (the hotel must record next month near a month boundary).
- The four input tables were created by `20261227120000_requirement_inputs`; if
  that migration is not yet applied in production, schema-dependent routes stay
  dark until the owner runs the manual migration with confirmation.
- Moat assessment still not produced (background subagent hit a usage limit).

## Exact next action

Move 3: implement `shelf-life` (Product.shelfLifeDays is in the schema but unused
by the plan; completes `supply.no-stockout` and `supply.no-waste`), then the
FX/inflation/savings group, then `multi-property` — re-run
`node scripts/soundness.mjs` after each and keep pushing until the score moves.
