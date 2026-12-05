# Work registry

One row per unit of in-flight work. Keep this file current so branches, machines,
worktrees and deploy targets never drift silently.

| Branch | Owner | Task | Machine | Worktree path | Status | Base SHA | Last merge from main | Deploy target |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EXAMPLE-do-not-use | owner | EXAMPLE | machine | /path/to/worktree | EXAMPLE | 0000000 | 2026-01-01 | none |

## Usage

Add a row from the repository root:

```bash
node scripts/work-registry.mjs add \
  --branch feat/example \
  --owner owner \
  --task G1 \
  --machine laptop \
  --worktree /path/to/worktree \
  --status active \
  --base-sha 0000000 \
  --last-merge 2026-01-01 \
  --deploy-target none
```

Print the table:

```bash
node scripts/work-registry.mjs list
```

The registry is a local, network-free file. Replace the example row before
using the registry for real work.

## Daily unbacked-up work check

Run the report once a day from the repository root (or pass a path to another
repository):

```bash
node scripts/unbacked-up-report.mjs
node scripts/unbacked-up-report.mjs /path/to/repo
```

It lists local branches with commits not on origin, worktrees with uncommitted
paths, and stashes. It exits non-zero when anything is found, so a daily job or
a pre-shutdown check can fail loudly instead of losing work silently.

## Migration rules

- Migrations that have been applied anywhere are frozen. The production applier
  (`scripts/db/migrate-via-client.mjs`) records a migration as applied and does
  not compare checksums on later runs, so editing an applied migration changes
  nothing on a database that already ran it, and silently diverges from one that
  has not. Every correction goes in a new migration.
- This applies to the five migrations of the December release
  (`20261203132500_supplier_fee_and_order_fee`,
  `20261203160000_supplier_verification_review`,
  `20261203170000_supplier_stock_prices`,
  `20261204000100_funder_network_licence`,
  `20261204000200_supplier_accepted_funder_workflow`) from the moment they are
  applied. Treat them as frozen now; any further change is a new file.
- New migrations must be safe to run twice and safe on a database whose schema
  came from `prisma db push`: guarded enum creation, `IF NOT EXISTS` on tables,
  columns and indexes, and a guarded `ALTER TABLE ... ADD CONSTRAINT` for every
  CHECK constraint, because `db push` never creates CHECK constraints.

## Merge tables

- A merge conflict table must be checked against the merge base, not only against
  both parents. A file can match one parent's blob at the head and still have
  dropped that parent's newer work.
