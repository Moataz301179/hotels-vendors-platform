# Roster Review Coverage — 2026-12-03 (no-runs notes)

**Reviewer:** Lauren (AR Manager)  
**Rule:** Only agents with real runs since last review receive scored reviews. Idle agents receive a one-line "no runs" note, not a fake score.  
**Evidence basis:** `~/logs/chain.log`, `~/logs/corr-7.log`..`corr-11.log`, `~/logs/org2.log`, `~/logs/rd1.log`, `~/logs/lr1.log`, `docs/org/memory/task-registry.md`, `git status --short`.

## Scored reviews (real runs evidenced)

| Agent | Review file | Evidence |
|---|---|---|
| OpenCode Builder (homepage corr runs, identity inferred from corr logs/build workflow) | `docs/org/reviews/2026-12-03-opencode-builder-homepage-corr.md` | `~/logs/corr-7.log`-`corr-11.log`, `~/logs/chain.log` |
| Lauren (AR Manager) — org2 run | `docs/org/reviews/2026-12-03-lauren-org2.md` | `~/logs/org2.log`, `~/logs/chain.log`, `docs/org/` artifacts |
| R&D Lead — solver wiring research | `docs/org/reviews/2026-12-03-rd-lead-solver-wiring.md` | `~/logs/rd1.log`, `TR-002`, research/handoff/queue artifacts |
| Lauren (AR Manager) — LR1 self-assessment | `docs/org/reviews/2026-12-03-lauren-self-assessment-lr1.md` | current run artifacts; clearly marked self-assessment |

## No-runs notes (one line each; no fake score)

| Agent (roster card) | Status note |
|---|---|
| ADM | No runs evidenced since last review; no scored review issued. |
| Amenities Sourcing Agent | No runs evidenced since last review; no scored review issued. |
| Campaign Execution Agent | No runs evidenced since last review; no scored review issued. |
| Data Security and Cyber Security Lead | No runs evidenced since last review; no scored review issued. |
| Demand Research | No runs evidenced since last review; no scored review issued. |
| Finance Analyst | No runs evidenced since last review; no scored review issued. |
| Finance Lead | No runs evidenced since last review; no scored review issued. |
| Food Sourcing Agent A | No runs evidenced since last review; no scored review issued. |
| Food Sourcing Agent B | No runs evidenced since last review; no scored review issued. |
| Food Sourcing Agent C | No runs evidenced since last review; no scored review issued. |
| Funder Copywriter | No runs evidenced since last review; no scored review issued. |
| Funder Task Agent | No runs evidenced since last review; no scored review issued. |
| Funding and Compliance Lead | No runs evidenced since last review; no scored review issued. |
| Growth and Outreach Lead | No runs evidenced since last review; no scored review issued. |
| Housekeeping Sourcing Agent | No runs evidenced since last review; no scored review issued. |
| Jarvis Monitor | No runs evidenced since last review; no scored review issued. |
| Linen Sourcing Agent | No runs evidenced since last review; no scored review issued. |
| Manager / CTO | No runs evidenced since last review; no scored review issued. |
| Oliv Research | No runs evidenced since last review; no scored review issued. |
| Operations and Infrastructure Lead | No runs evidenced since last review; no scored review issued. |
| Optimiser | No runs evidenced since last review; no scored review issued. |
| Pitch Agent | No runs evidenced since last review; no scored review issued. |
| Portrait Agent | No runs evidenced since last review; no scored review issued. |
| Product Intelligence Analyst | No runs evidenced since last review; no scored review issued. |
| Product Intelligence and Optimization Lead | No runs evidenced since last review; no scored review issued. |
| QA Agent | No runs evidenced since last review; no scored review issued. |
| R&D Researcher | No runs evidenced since last review; no scored review issued. |
| Sales and Marketing Lead | No runs evidenced since last review; no scored review issued. |
| Security Reviewer | No runs evidenced since last review; no scored review issued. |
| Social Media Agent | No runs evidenced since last review; no scored review issued. |
| Solver | No runs evidenced since last review; no scored review issued. |
| Sourcing and Catalogue Lead | No runs evidenced since last review; no scored review issued. |
| Targeting Agent | No runs evidenced since last review; no scored review issued. |
| Validator | No runs evidenced since last review; no scored review issued. |
| VPS Diagnose | No runs evidenced since last review; no scored review issued. |

## Coverage gaps

- Roster includes existing agency agents named in `docs/org/org-chart.md` but not all have individual role-card files under `docs/org/agents/`; no-run notes above cover agent cards present in `docs/org/agents/`. Agency reserve agents without run evidence were not scored.
- Corr logs identify build/homepage correction activity but do not explicitly name "OpenCode Builder" in-line; identity is inferred from roster role + worktree/build behavior. Marked as inference in the corr review.
