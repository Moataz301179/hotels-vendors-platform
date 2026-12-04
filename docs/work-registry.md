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
