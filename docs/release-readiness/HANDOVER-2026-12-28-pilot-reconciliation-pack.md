# Handover — 2026-12-28: pilot reconciliation pack

## Source revision

- Base: `e65ad7ac2` (main; production on `4bf4da9fe`, Move 3 migrated-pending).
- This change: pilot reconciliation pack (second additive migration).

## What was built

The pilot's six success criteria are reconciliation and habit measures. This
change makes them measurable from the record instead of opinions.

### Schema — migration `20261228120000_pilot_reconciliation_pack` (additive)

- `PilotInvoice` + `PilotInvoiceLine`: external supplier invoices from the
  money already spent (supplier, number, date, category, currency, tax/total,
  source + reference, lines with qty/unit/unitPrice/lineTotal). Unique per
  (tenant, property, supplier, invoiceNumber).
- `PilotException`: derived reconciliation exception keyed by stable
  fingerprint, with `verdict` (OPEN / TRUE_POSITIVE / FALSE_POSITIVE), note,
  markedBy/markedAt.
- `PilotHabitEvent`: one deduplicated row per (tenant, property, user, day,
  kind) when the queue is opened.
- `PilotWeeklyMetric`: week 1–8 scorecard input per property (JSON data).
- `Property` relations only; no existing column or row altered.

### Engines

- `lib/pilot/invoice-text.ts` (pure): `parseInvoiceText` reads supplier,
  invoice number, date, lines (pipe/tab, `qty x desc @ price`, trailing
  numbers) and totals from pasted OCR text, normalises Arabic-Indic digits and
  comma decimals. Leaves unreadable values blank with warnings; never invents.
- `lib/pilot/invoice-intake.ts`: Zod contract + `recordPilotInvoice`
  (server-computed line totals, duplicate → 409, audit `INVOICE/CREATED`).
- `lib/pilot/close-pack.ts`: `assembleClosePack` (pure) + `buildClosePack` +
  `refreshPilotClosePack`.
  - Classifies PO-backed invoices against PO + accepted GRN + payment state:
    `MATCHED`, `QTY_VARIANCE`, `AMOUNT_VARIANCE`, `NO_GRN`; external invoices
    are `NO_PO` baseline and never counted as matched.
  - `matchedWithin48h` = 48h from invoice recorded time to latest receipt
    evidence; match rates denominator is PO-backed invoices.
  - Receipt gaps (orders with at least one accepted line, accepted < ordered),
    calculated opportunities: price variance (≥3% vs lowest observed identical
    item+unit) and receipt gap value, each with published methodology.
  - Payment status from confirmed `Payment` rows / `Payable.paidAmount`;
    external invoices are `UNRECORDED`.
- `lib/pilot/exceptions.ts`: `syncPilotExceptions` (upsert derived set,
  preserve verdicts, return active queue) + `markPilotException` (scoped,
  audited `HOTEL/UPDATED`, `kind: PILOT_EXCEPTION_MARKED`).
- `lib/pilot/habit.ts`: `recordQueueOpen` (dedup upsert, server-recorded) +
  `countHabitDays`.
- `lib/pilot/weekly.ts`: `pilotWeeklySchema`, `saveWeeklyMetric` (upsert +
  audit `PILOT_WEEKLY_METRIC`, returns per-property score), `getWeeklyMetrics`,
  `loadPilotScorecard` (group verdict from stored weeks), `weeklyRowsToInput`.
- `lib/pilot/scorecard.ts`: exported `scoreProperty` reused by the weekly form.
- `lib/requirements/plan.ts`: `propertiesForActor` also selects `tenantId` for
  tenant-scoped metric reads.

### API (Zod + RBAC + session-scoped property, mirroring the sense route)

- `POST /api/v2/pilot/properties/[propertyId]/invoices` — `order:create`.
- `PATCH /api/v2/pilot/properties/[propertyId]/exceptions` — `order:create`.
- `PUT /api/v2/pilot/properties/[propertyId]/weekly` — `order:create`.
- Tenant comes from the session; property must be reachable by the actor via
  `findPropertyForActor`.

### Surfaces

- `/properties/[propertyId]/pilot`: period/category filter, six summary
  metrics, reconciliation table, exception queue with marking buttons,
  calculated opportunities with published method, external invoice intake
  (paste text → review → save), weekly scorecard form (prefilled from pack),
  Print / save as PDF for the weekly/month-end pack. Opening the page records
  the instrumented queue-open event.
- `/properties`: adds a "Pilot close pack" link per property and the group
  "Pilot scorecard" section (week, passing count, verdict or kill hits,
  per-property six-criteria table).
- `lib/dashboard/role-navigation.ts`: Hotel gets a Properties entry (to
  `/properties`); Admin gets "Properties & pilot packs".
- `capabilities/matrix.json`: Hotel web gains `pilot-close-pack` with en+ar
  labels (gate re-verified).
- `tests/browser/routes.spec.ts`: `/account` added to the protected-route
  browser check.

### Docs

- `docs/pilot/RECONCILIATION-METHOD.md` — the published method (classification,
  48h clock, denominators, exceptions, opportunity formulas, habit, criteria
  mapping, limits).
- `docs/pilot/PILOT-2026-12.md` — section 0 describing the instrument.
- `intent/model.json`: new enforced invariant `pilot.reconciliation_pack`.

## Verification

- `npx vitest run`: **1572/1572** passed (280 files), including 44 pilot tests
  across `pilot-invoice-text`, `pilot-reconciliation`, `pilot-pack-api`,
  `pilot-scorecard`.
- `npx tsc --noEmit`: clean.
- `npm run build` with all postbuild gates: PASS (palette, design, intent 12
  enforced after this invariant, copy, domain 7/7 sound, claims, capabilities).
- Integration on a disposable local Postgres (`hv_pilot_scratch`, created via
  `scripts/setup-test-db.sh`, dropped after): **56/56** passed across 10 files,
  including `tests/integration/pilot-reconciliation.spec.ts` (3 tests: real PO
  / GRN / invoice / payment classification, duplicate refusal, exception
  verdict preserved across refresh, habit dedupe, weekly save + group verdict,
  audit row).
- Migration SQL applied to a DB built from the pre-migration schema;
  `prisma migrate diff` to `prisma/schema.prisma` returned an empty migration.
  (This was validated while developing; re-run before release if the schema
  changes again.)
- Browser `/account` protected-route check added to CI's chromium suite.

## Deployment

This change contains `prisma/` changes (new migration), so the push is refused
by the production deploy gate exactly like Move 3. Production stays on
`4bf4da9fe` until the owner confirms the migration:

```bash
gh workflow run "HotelsVendors Production Deploy" --ref main \
  -f production_migration_confirmation=APPLY_AFTER_NEON_BACKUP
```

One confirmation applies both pending migrations
(`20261227220000_requirement_economics`, `20261228120000_pilot_reconciliation_pack`)
and releases main. Do not push a non-doc commit on top before that.

## Unresolved risks / limits

- Image OCR is not automated: the intake accepts pasted text or manual entry
  with review. A PDF/photo upload pipeline with OCR is a later step.
- The 48h clock starts at `Invoice.createdAt`; backfilled invoices matched to
  an existing receipt show 0 hours.
- Category mapping for catalogue products is keyword-based
  (`pilotCategoryForProduct`) and may need an explicit product tag later.
- The close-pack page writes (record habit, sync exceptions) on render; a
  read-only export API was not built.
- Weekly scorecard values the system cannot measure (capture denominator, asks,
  HV person-days) are typed by the operator; the pack only suggests what it can
  measure.
- Production verification of the pack waits for the migration confirmation.

## Exact next action

1. Owner: validate a restorable Neon backup, run the deploy workflow with
   `production_migration_confirmation=APPLY_AFTER_NEON_BACKUP`, confirm
   `/api/health` reports the main HEAD and database `ready`, then open one
   property's pilot close pack on production.
2. Pilot week 1 (human): apply the entry filter to 3 properties, in person;
   record the first external invoices and close pack.
