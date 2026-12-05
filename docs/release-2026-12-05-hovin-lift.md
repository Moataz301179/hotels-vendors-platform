# HV web platform release note

Release: `9e049898` on `feat/hovin-lift-merged-20261205`
Release id: `github-9e0498987dca68973f09c2e59c2cef784f444bd1`
Deployed to production on the HV VPS; nginx serves it from the release directory on port 3008.
Pre-deploy backup: `hv-prod-20261205t005939z.tar.gz`, sha256 `a4217c40c4d44c4cd679421bfbeb29f4b66b5c119b39d42789776a0dfb749c9a`, restored into a throwaway database and compared table by table: 0 schema errors, 185 tables, no mismatches, 2952 rows.
Rollback target: `d6ba8efb`, whose release directory is kept in place.

## Buyer-chosen response window

The lift's buyer-chosen response window replaces main's fixed OPEN/CLOSED supplier messages. Buyers set the window on the requirement; suppliers see the deadline they were given, and the OPEN/CLOSED status text main used is gone. Both the procurement console and the supplier-facing view read the same stored window.

## Funder acceptance guarantee

Funder acceptance is recorded as a guarantee row on the order, with the accepting funder and its reference. The guarantee is what the supplier's acceptance rests on; the order carries `paymentGuaranteeReference` and the accepting funder id, and the funder assignment itself is a first-class record with its own pending, accepted and declined states.

## Migrations frozen

Migrations `20261203132500`, `20261203160000`, `20261203170000`, `20261204000100` and `20261204000200` are frozen once applied. The production applier records a migration as applied and does not compare checksums on later runs, so editing an applied migration changes nothing where it already ran and silently diverges where it did not. Every correction is a new migration.

All five were applied to production with this release: recorded migrations went from 76 to 81 and `prisma migrate status` reports the schema up to date.

## Idempotency matters because the applier has no transaction

`scripts/db/migrate-via-client.mjs` runs each statement through the Prisma client and records the migration afterwards, without wrapping the migration in a transaction. A failure part way through leaves the statements already executed in place, so a re-run must be safe: guarded enum creation, `IF NOT EXISTS` on tables, columns and indexes, and a guarded `ADD CONSTRAINT` for every CHECK constraint, because `db push` never creates CHECK constraints. The December migrations were rewritten this way and proven by applying them twice.

## Two smaller facts

Production has no `PlatformSettings` row at all (the table is empty), so the fee rate in force comes from the column default.

The applier's empty-database probe had to be cast to text because the Prisma client cannot deserialize `regclass`, which made every existing database look empty until it was fixed in `1c5f7003`.
