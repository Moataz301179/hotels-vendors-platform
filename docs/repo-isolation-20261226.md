# Repository Isolation — 2026-12-26

**Goal:** one official path, one worktree set, zero overlapping dead copies.

## Official path (keep)

| Path | Role |
|---|---|
| `/Users/Moatazi/hotels-vendors-new` | **The only development workspace.** Branch `hovin/recovery-audit-20261222`. |
| `/Users/Moatazi/.backups/hotels-vendors-new-preserved-archive-20261103` | Preserved archive worktree (detached `80252b0d5`) — read-only history. |

`git worktree list` now returns exactly these two entries (was 21).

## Removed worktrees (13 → 2)

- **8 dead registrations pruned** (their directories no longer existed).
- **6 removed:** `catalog-preview`, `solver-inspection`, `hv-frontpage`, `hv-port`, `hv-wizard` (0 dirty / 0 unique commits), `hv-eas-ci` (content squash-merged as PR #150).
- **5 bridge worktrees** (`hermes-release-identity-20261031`, `neon-backup-001`, `neon-rotate-001/002`, `web-autonomous-controller-20261102`): orphaned gitfiles (their gitdir targets were already missing), 0 dirty, 0 unique commits — moved to quarantine.
- **458 uncommitted files / 32 MB rescued first** → `/Users/Moatazi/.backups/worktree-rescue-20261226/`.

## Killed stale daemons

`web-autonomous-controller-20261102` repair-loop (2 processes) — a Nov-2 autonomous Codex repair agent with `--watch-github` that could push to `release/nov02-verified`. Both killed (SIGKILL) before quarantine.

## Quarantined (moved, never deleted) → `/Users/Moatazi/.backups/dead-code-quarantine-20261226` (14 GB)

| Item | Size | Why safe |
|---|---|---|
| `hotels-vendors-2026-09-copy` | 305M | plain copy, no live references |
| `hv-work-clone` | 2.0G | clone, 0 unique vs main |
| `hv-work-dm-copy` | 1.6G | plain copy |
| `hv-work-home-clone` | 1.8G | clone, 18 dirty (rescued) |
| `bridge-worktrees/` (5 dirs) | 4.3G | orphaned, 0 dirty, 0 unique |
| `hv-platform-clone` | 3.1G | clean clone of official origin, HEAD on origin/main |
| `hv-design-baseline` | 370M | clean docs branch, pushed |
| `hv-baseline-runtime-images` | 370M | clean docs branch, pushed |
| `old-mobile-rn-2026-08` | 504K | old RN app (separate repo, Aug) |
| `hv-mobile-rebuild-orphaned` | 3.8M | orphaned gitfile (its parent repo is absent) |
| `hv-removed-20261117` | 478M | archived removed code incl. a hotels-vendors copy |

Also removed 3 empty dirs (`hotels-vendors-audit`, `-authfix`, `-harness`).

## Kept (checked, not conflicting)

- `hv-agentos` — different project (no remote, cannot conflict).
- `hv-ccp-stage` — HV-CCP lab diffs/zips, not platform code (no remote).
- `hv-field-artifacts`, `hv-shots-after`, `hv-market-research`, `hv-offbox-archive-20261207`, `hv-pre-hermes-2026-09-24`, `hv-sweep`, loose `hv-*` logs/briefs — archives and artifacts, not workspaces.
- `hv-work/` loose files (719 entries) — preserved in place.

## Verification

- No processes rooted in any quarantined path.
- No references to quarantined paths in official repo CI or release docs.
- Official workspace untouched: same branch, 10 dirty files (the pending mobile design pass + cleanup docs).
