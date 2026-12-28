# Handover — 2026-12-27: Move 4 (capabilities) and Move 5 (pilot prepared)

## Source revision

- Base: `7bb1e0348` (HOVIN nav fit; frontpage revert `609fedd1b` + Move 2
  `5b275e65d` + this base deploy together).
- `4bf4da9fe` — **deployed and verified in production** (Move 4 + Move 5 code
  and docs; deploy run `52168231234`). `https://www.hotelsvendors.com/api/health`
  reports `sourceCommit: 4bf4da9fe…`, `database: ready`, `releaseId:
  github-4bf4da9fe…`. The deploy applied `20261227120000_requirement_inputs`
  (93 migrations recorded). The homepage renders the restored 2026-12-25
  headline and lead.
- `bf8fe4046` — Move 3 (the schema commit) pushed; CI and Browser E2E are green,
  and the deploy was **refused at the `database` job** ("Refusing automatic
  deploy: this push changes the database schema (2 file(s) under prisma/)"), as
  designed. Production stays on `4bf4da9fe` until the owner confirms the
  migration.

## Move 4 — capability matrix and Account surfaces

- `capabilities/matrix.json`: canonical per-role capability lists for web
  (HOTEL, SUPPLIER, SHIPPING, FACTORING, ADMIN) and HOVIN (HOTEL, SUPPLIER,
  ADMIN), with `can` and `deskOnly` lists and English + Arabic labels.
- `lib/capabilities/matrix.ts`: typed reader (`roleCapabilities`,
  `deskOnlyCapabilities`, `capabilityLabel`, `surfaceLabel`, ...).
- `scripts/guard-capabilities.mjs` (added to `postbuild`): fails the build when
  - `lib/auth/role-policy.ts` role arrays differ from matrix roles,
  - `MobileCapability` in `lib/mobile/workspace.ts` differs from the union of
    HOVIN grants,
  - a capability has no en+ar label (or a label is orphaned),
  - a web role has no workspace in `lib/dashboard/role-workspace.ts`,
  - mobile i18n `capability.*` en/ar differ from the matrix,
  - the Account surfaces/nav entry are missing or stop reading the matrix.
- Web: `app/(app)/account/page.tsx` + `components/v2/device-capabilities.tsx`
  show "what this device can do" on web and HOVIN in the workspace language.
  `lib/dashboard/role-navigation.ts` adds the Account item for every web role.
- HOVIN: `AccountSurface` renders the phone plan's capabilities with bilingual
  labels (`mobile/src/i18n/messages.ts`), and says approval/invoices/desk work
  stay on the web workspace. Passed from `mobile/app/(phone)/account.tsx` and
  the review gallery.
- `intent/model.json`: new enforced invariant `capability.matrix`.
- Proof: `tests/p0/capability-matrix.spec.ts` (7 tests).

## Move 5 — pilot prepared, not started

- `docs/pilot/PILOT-2026-12.md`: the executable 8-week pilot — 3 properties,
  housekeeping consumables (linen/terry then chemicals), existing suppliers,
  ≤6 suppliers, free with nobody invoiced, reconciliation-first, the entry
  filter, the five data asks, week-by-week gates, the six success criteria and
  ten kill criteria, and conversion-to-paid conditions. No hotel contacted.
- `lib/pilot/scorecard.ts`: `evaluatePilot` applies the six criteria and the
  kill criteria from weekly metrics; success requires ≥2 of 3 properties passing
  all six with no kill hit; future-week kill criteria only fire from their week.
- Proof: `tests/p0/pilot-scorecard.spec.ts` (9 tests).
- `intent/model.json`: new `partial` invariant `pilot.scorecard` with the gap
  stated (pilot not started, no metrics entered).
- Mobile work parked until the web direction is settled.

## Verification

- `npx vitest run`: **1537/1537** passed (277 files).
- `npx tsc --noEmit`: clean.
- `SESSION_SECRET=… npm run build`: passed; all postbuild gates PASS —
  palette, design, intent (11 enforced, 5 partial, 1 missing), copy, domain
  (7/7 sound), claims, capabilities (web 5 roles, hovin 3 roles, 33 capabilities
  with en+ar labels, mobile i18n matches the matrix).

## Deployment sequencing (result)

The deploy workflow refuses automatic deploys only when the **pushed commit's
own diff** changes `prisma/`, but every deploy runs the pending migration
applier on the VPS. The history was therefore ordered so the schema-free
commits (Move 4 + Move 5) landed before the schema commit (Move 3):

1. `4bf4da9fe` pushed → CI + browser green → auto-deploy allowed and succeeded
   (production verified: frontpage revert + Move 2 + Move 4 + Move 5 live).
2. `bf8fe4046` (Move 3) pushed → CI + browser green → deploy refused at the
   `database` job with "this push changes the database schema (2 file(s) under
   prisma/). Run the workflow manually with production_migration_confirmation=
   APPLY_AFTER_NEON_BACKUP." Production remains on `4bf4da9fe`.
3. Owner action: after validating a restorable Neon backup, run
   `gh workflow run "HotelsVendors Production Deploy" --ref main -f production_migration_confirmation=APPLY_AFTER_NEON_BACKUP`
   → the VPS applies `20261227220000_requirement_economics` and releases Move 3.

Do not push any non-documentation commit on top of `bf8fe4046` before step 3: a
schema-free push would be auto-deployed and would apply the pending migration
without the confirmation. Documentation-only commits are safe (the deploy
workflow ignores `docs/**` and `**/*.md`).

## Unresolved risks

- Move 3 is not production-verified until the owner runs the migration
  confirmation. The four input tables are live (`20261227120000_requirement_inputs`
  applied), but the economics tables and the shelf-life/economics plan logic are
  not.
- The web `/account` page has no browser test yet; it is type-checked and the
  capability matrix is unit-tested, not screenshot-verified.
- Arabic Account copy in the web workspace has not been read by a native
  reviewer.
- Moat assessment still not produced (background subagent usage limit).
- Pilot has no named hotel, no data permission and no start date.

## Exact next action

1. Owner: validate a restorable Neon backup, then run the production deploy
   workflow with `production_migration_confirmation=APPLY_AFTER_NEON_BACKUP`
   and verify `/api/health` reports `sourceCommit: bf8fe4046…` and database
   `ready`.
2. Start the pilot's week 1 entry filter with the owner (targets are public
   knowledge only; no contact made).
