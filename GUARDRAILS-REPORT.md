# Guardrails execution report

- Branch: `feat/guardrails-20261205`
- Base: `origin/main` at `d6ba8efbb1c4409a6588b8ae7462e1e3717362d0`
- Scope: documentation and scripts only. No changes under `app/`, `components/`,
  `lib/`, `prisma/` or `mobile/`. Nothing pushed, merged or deployed.

## Commit map

| Item | Commit | Subject |
| --- | --- | --- |
| G1 | `51d91bf0` | G1: add work registry doc and add/list script |
| G2 | `b2bffcd1` | G2: add pre-work branch freshness check script |
| G3 | `16ca03c8` | G3: add freshness gate script and non-main workflow |
| G4 | `7b5d37da` | G4: add unbacked-up work report and daily usage note |
| G5 | `b9e56de1` | G5: add read-only release gate checks |
| G6 | `4ee0dd37` | G6: add canonical brief template with standing rules |
| G7 | `cbc3502a` | G7: add builder self-verification script and README note |
| Report | `G8` | G8: add guardrails report |

## Per-item results

### G1 - Work registry: DONE

Files added:

- `docs/work-registry.md`
- `scripts/work-registry.mjs`

Verification:

```text
$ node --check scripts/work-registry.mjs
$ node scripts/work-registry.mjs list
Branch             | Owner | Task    | Machine | Worktree path     | Status  | Base SHA | Last merge from main | Deploy target
EXAMPLE-do-not-use | owner | EXAMPLE | machine | /path/to/worktree | EXAMPLE | 0000000  | 2026-01-01           | none
```

The registry starts with the required EXAMPLE row. The script has `add` and
`list` commands and makes no network calls.

### G2 - Pre-work check: DONE

Files added:

- `scripts/work-start.mjs`

Verification:

```text
$ node scripts/work-start.mjs --branch feat/guardrails-20261205 --task G2
Task:            G2
Branch:          feat/guardrails-20261205
Descendant:      yes (origin/main is an ancestor)
Commits behind:  0
Days behind:     0.00
Newest missing:  none
Base SHA:        d6ba8efbb1c4409a6588b8ae7462e1e3717362d0

Record this base sha in docs/work-registry.md.
exit=0
```

The script is read-only against git. The refusal path was not triggered because
this branch is 0 commits and 0.00 days behind `origin/main`; the threshold logic
is implemented as `days > max` or `commits > max`.

### G3 - Freshness gate: DONE

Files added:

- `scripts/freshness-check.mjs`
- `.github/workflows/freshness.yml`

Verification:

```text
$ node --check scripts/freshness-check.mjs
$ node scripts/freshness-check.mjs
Branch:   feat/guardrails-20261205 (12ae3682)
Main:     origin/main (d6ba8efb)
Ahead:    7 commit(s)
Behind:   0 commit(s)
Threshold: 30 commit(s) behind
freshness-check: PASS
exit=0
```

The workflow runs on `push` with `branches-ignore: [main]` and on
`pull_request`, so it cannot block main. YAML was parsed successfully with
`python3 -c "import yaml; yaml.safe_load(...)"` (`yaml ok`). The workflow itself
was not executed because nothing was pushed.

### G4 - Unbacked-up work report: DONE

Files added / changed:

- `scripts/unbacked-up-report.mjs`
- `docs/work-registry.md` (daily usage section)

Verification:

```text
$ node --check scripts/unbacked-up-report.mjs
$ node scripts/unbacked-up-report.mjs
...
unbacked-up-report: FAIL - 13 unbacked-up item(s) found (1 branch(es), 12 worktree(s), 0 stash(es))
exit=1
```

The run detected the expected real findings: this branch has commits not on
origin, and several sibling worktrees have uncommitted paths. Two worktrees under
`/srv/hv-secops` were reported as unavailable because git refused them as
dubious ownership (no ownership or git config changes were made). No stash was
found. The non-zero exit confirms the gate behaviour.

### G5 - Release gate: DONE

Files added:

- `scripts/release-gate.mjs`

Verification (pass case, release note supplied on stdin):

```text
$ node scripts/release-gate.mjs --sha HEAD --note /dev/stdin
PASS  sha exists: 7b5d37d (7b5d37daa917a4878eeaa78919f0dc425904fd4e)
PASS  descendant of origin/main: 7b5d37d contains origin/main
PASS  dry merge into main: zero conflicts in the dry merge
PASS  release note fields: reviewer pass, backup id, exact sha, rollback path present

release-gate: PASS - all checks passed
```

Verification (fail case, rollback field omitted):

```text
FAIL  release note fields: missing or empty: rollback path
release-gate: FAIL - 1 check(s) failed
exit=1
```

The script uses `git merge-tree` against the merge base and `origin/main`, so it
does not change the working tree or any branch. It was not wired into the deploy
workflow. The conflict branch of the dry merge was not exercised with a real
conflicting sha. During final integrated verification, the conflict detector was
tightened to treat only a line-start `CONFLICT` or real conflict markers as a
conflict, so the literal word inside script content no longer triggers a false
positive; that fix was folded into the G5 commit.

### G6 - Canonical brief template: DONE

Files added:

- `docs/briefs/TEMPLATE.md`

Verification:

```text
$ grep -E '^## ' docs/briefs/TEMPLATE.md
## Task
## Owner
## Branch
## Worktree
## Scope
## Forbidden paths
## Standing rules
## Deliverable
## Verification
## Report format
```

The standing rules block contains all required rules: no fee/commission/rate/tier
wording on hotel-facing surfaces and the 1.00 percent supplier-only fee; the
palette `#0A090C`, `#0A7517`, `#DAD8D8`, `#473F50` with no blue or indigo; no
platform naming/comparison; no invented dates, facts or claims; reviewer is not
the builder; push branches only, no force-push, no merge to main without the
integrator; no secrets; back up before edits; deletes only by exact path with the
owner's quoted instruction.

### G7 - Builder self-verification: DONE

Files added:

- `scripts/verify-deliverable.mjs`
- `README.md` (section explaining why exit code alone is not proof)

Verification before the report existed (expected failure):

```text
$ node scripts/verify-deliverable.mjs --branch feat/guardrails-20261205 --report GUARDRAILS-REPORT.md
PASS  commits ahead of base: 6 commit(s) ahead of base d6ba8ef
PASS  forbidden paths untouched: no changes under app, components, lib, prisma, mobile
FAIL  report file: GUARDRAILS-REPORT.md is missing or empty on feat/guardrails-20261205

verify-deliverable: FAIL - missing item(s): report file
exit=1
```

Forced forbidden-path check:

```text
$ node scripts/verify-deliverable.mjs --branch feat/guardrails-20261205 --report GUARDRAILS-REPORT.md --forbidden scripts
FAIL  forbidden paths untouched: touched forbidden path(s): scripts/freshness-check.mjs, ...
exit=1
```

Verification after this report was written and committed in the report commit:

```text
$ node scripts/verify-deliverable.mjs --branch feat/guardrails-20261205 --report GUARDRAILS-REPORT.md
PASS  commits ahead of base: 8 commit(s) ahead of base d6ba8ef
PASS  forbidden paths untouched: no changes under app, components, lib, prisma, mobile
PASS  report file: GUARDRAILS-REPORT.md exists in feat/guardrails-20261205 (non-empty)

verify-deliverable: PASS - all checks passed
exit=0
```

The byte count printed by the script is omitted above because it changes as this
report is edited; the check only requires the report to be non-empty.

## Repository checks

- `npx --no-install tsc --noEmit`: could not run. `node_modules` is not installed
  and no global `tsc` exists. Output: `This is not the tsc command you are
  looking for`; exit 1. This is a missing-dependency condition, not a TypeScript
  result.
- `npm test`: could not run. Output: `sh: 1: vitest: not found`; exit 127. This is
  a missing-dependency condition, not a test failure.
- No pre-existing test or type failure was observed because neither check could
  start without dependencies.

## Not verified

- The GitHub Actions freshness workflow was not executed (nothing pushed).
- The over-threshold refusal paths in G2/G3 were not triggered because the branch
  is not behind `origin/main`.
- The G5 dry-merge conflict path was not exercised with a real conflicting sha.
- Application/type/test behaviour was not verified because dependencies are not
  installed in this workspace.
