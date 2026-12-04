# Operating Model (24/7) - Staged (docs only)

**Owner:** Mozi (Founder)  
**Prepared by:** Lauren (AR Manager)  
**Status:** Staged document; no scheduling, no deploy, no installs, no external sends. Proposals only unless stated “measured now”.

This document defines the proposed 24/7 operating model for Hotels Vendors agent org. It extends `docs/org/org-chart.md/json` and `docs/org/SUMMARY.md`. Backups exist under `docs/org/.bak/pre-24x7-20261203-0346/`.

## Rule base (binding, read-only)
- **BLUEPRINT**: `BLUEPRINT.md` not found by `find . -iname '*blueprint*'` (verified in repo root scan). **Record:** file not present in this worktree; treat as “not located” (do not invent). Mozi stated approval of “BLUEPRINT v7” (2026-12-03 03:46 Cairo) is binding per task instruction ADDITION 5; this doc records the discrepancy and points to what exists.
- **AGENTS**: `AGENTS.md` (repo root, ` /home/ocagent/work/hv-funder/AGENTS.md`) - verified present. Grep for `v7`/`v4` labels returned no matches; **no version labels found in file**. Mozi stated approval of “AGENTS v4” (2026-12-03 03:46 Cairo) is binding per task instruction ADDITION 5; discrepancy flagged (file does not show v4 label).
- **Approval timestamp (recorded):** 2026-12-03 03:46 Cairo (per Mozi instruction in task). Recorded in `docs/org/memory/decisions.md` and `docs/org/memory/standing-corrections.md` and `docs/org/launch-tracker.md`.
- Every agent role card must carry: `Rule base: BLUEPRINT v7 + AGENTS v4 (approved by Mozi 2026-12-03 03:46 Cairo).` (with noted discrepancies above).

## Departments (10 total)
1. Product and Build (head: Manager/CTO)
2. Sourcing and Catalogue (head: Sourcing and Catalogue Lead)
3. Funding and Compliance (head: Funding and Compliance Lead)
4. **Sales and Marketing** (head: Sales and Marketing Lead) - **FOLDS Growth and Outreach** (Demand Research, Pitch Agent kept; reserve/specialist roles moved conceptually into this department). No external sends/posts/contact without Mozi explicit yes; outreach/campaigns DRAFT-ONLY.
5. Operations and Infrastructure (head: Operations and Infrastructure Lead)
6. Agent Resources (head: Lauren AR Manager)
7. **Finance** (head: Finance Lead) - read-only/advisory; no payments, no spending, no credential access, no secret handling.
8. **Product Intelligence and Optimization** (head: Product Intelligence and Optimization Lead) - includes **QA Agent** (inside this department).
9. **R&D** (head: R&D Lead)
10. **Data Security and Cyber Security** (head: Data Security and Cyber Security Lead) - read-only/advisory; no credential access, no secret handling.

(Counts: original 6 minus Growth and Outreach plus 5 new = 10. Verified in `org-chart.json`.)

## 1) Per-department standing queues (owner = dept head)
Queues live as files under `docs/org/queues/<dept-slug>.md` (created with header). Dept head owns priority and moves items; serialised by single-lane rule (section 6).

| Department | Queue file | What goes in | Priority order (default) | Owner |
|---|---|---|---|---|
| Product and Build | `docs/org/queues/product-and-build.md` | Approved build/review tasks, evidence tasks, accessibility/brand/code review requests | 1. Blockers to approved work 2. Mozi-approved tasks 3. Internal review tasks | Manager/CTO |
| Sourcing and Catalogue | `docs/org/queues/sourcing-and-catalogue.md` | Approved sourcing lanes, validation tasks, catalogue hygiene checks | 1. Validation of staged data 2. Approved lane tasks 3. Hygiene notes | Sourcing and Catalogue Lead |
| Funding and Compliance | `docs/org/queues/funding-and-compliance.md` | Funder readiness tasks, FRA/watch notes, evidence audits (all pre-gate) | 1. Compliance/fraud-risk flags 2. Evidence gaps 3. Draft prep (no send) | Funding and Compliance Lead |
| Sales and Marketing | `docs/org/queues/sales-and-marketing.md` | Demand research, targeting drafts, pitch drafts, campaign drafts (DRAFT-ONLY). **Outreach lane stays idle.** | 1. Founder-approved research 2. Draft targeting/campaign materials for review 3. Backlog research | Sales and Marketing Lead |
| Operations and Infrastructure | `docs/org/queues/operations-and-infrastructure.md` | Diagnostics, optimization proposals, runbooks, incident notes (read/diagnose first) | 1. Active incidents/blockers (read-only diagnostics) 2. Approved optimization work 3. Proposals | Operations and Infrastructure Lead |
| Agent Resources (Lauren) | `docs/org/queues/agent-resources.md` | AR gate requests, reviews, log checks, health inputs | 1. Violations/same-day reviews 2. Gate reviews 3. Weekly/monthly prep | Lauren (AR Manager) |
| Finance | `docs/org/queues/finance.md` | Read-only/advisory finance notes, model checks, reconciliation notes (no payments/spend) | 1. Mozi-requested checks 2. Advisory notes 3. Backlog | Finance Lead |
| Product Intelligence and Optimization | `docs/org/queues/product-intelligence-and-optimization.md` | Product metrics review (if measurable), experiments proposals, QA test plans/regression/visual checks | 1. QA blockers for approved releases (plan/checklist only) 2. Approved analysis 3. Proposals | Product Intelligence and Optimization Lead (QA Agent reports here) |
| R&D | `docs/org/queues/rd.md` | Tool validation research, virtual office comms channel options (voice/chat) proposals, spike notes | 1. Tool requests routed from heads (read-only search context) 2. Virtual office comms research (proposal only) 3. Spikes | R&D Lead |
| Data Security and Cyber Security | `docs/org/queues/data-security-and-cyber-security.md` | Second-check reviews of tool candidates/deps (read-only), policy notes, threat notes | 1. Pending second checks for approval inbox items 2. Advisory reviews 3. Notes | Data Security and Cyber Security Lead |

## 2) Scheduled runs (wakes) - proposals only (nothing scheduled by this task)
| Dept | Wake name | Purpose | Proposed cadence | Agent (proposed) |
|---|---|---|---|---|
| Agent Resources | Daily health check | Find idle agents, stuck runs (>10 min no log output), duplicated work; write `docs/org/health/YYYY-MM-DD.md` | Daily (proposed) | Lauren (AR Manager) |
| Agent Resources | Weekly AR rollup | Summarize logs, flag below target/repeat corrections | Weekly (proposed) | Lauren |
| Funding and Compliance | FRA/watch scan (read-only) | Record watch notes from primary sources (no outreach) | Weekly (proposed) | FRA Licence Watch + Funding and Compliance Lead |
| Operations and Infrastructure | VPS/health snapshot (read-only) | Capture measured facts into notes (no changes) | Daily (proposed) | VPS Diagnose / Ops Lead |
| Sales and Marketing | Targeting/demand sweep (draft-only) | Produce drafts for review; no sending/posting | Weekly (proposed) | Demand Research / Sales and Marketing Lead |
| Product Intelligence and Optimization | QA regression checklist refresh | Update test/visual checklists for current scope (docs only) | Per approved release cycle (proposed) | QA Agent |
| R&D | Tooling scan intake review | Review queued tool requests, prepare R&D validation tasks | As queued (proposed) | R&D Lead |
| Data Security and Cyber Security | Security second-check queue review | Review pending tool verdict second checks | As queued (proposed) | Security Lead |
| Finance | Monthly read-only advisory review | Summarize measured facts available; no spend actions | Monthly (proposed) | Finance Lead |

## 3) Night lane
**May run overnight (no approval needed), read-only/internal/drafts/tests only:**
- Read-only repo/doc scans, log parsing for health reports (measured facts), drafting notes/templates in `docs/org/` (no external send).
- Internal checklists, QA plan drafts, research note drafts (marked draft).
- Running local read-only analysis commands already permitted in repo context (no network installs, no deploy).

**May never run overnight (explicit):**
- Any external email/send/post/message/contact to hotels/suppliers/funders or anyone outside Mozi approval loop.
- Any spend, payment, purchase, or cost-incurring action.
- Any deploy, push, production change, or infrastructure mutation.
- Any install/download/clone/run of new tools/deps/packages.
- Any access to credentials/secrets or handling of secrets.
- Any action touching “never mention second ETA credential set” boundaries inappropriately (no such action overnight).
- Finance: no payments/spending/credential/secret actions (always forbidden).
- Security: no credential/secret handling (always forbidden); second checks are read-only reviews.

## 4) Approval inbox
- File: `docs/org/approval-inbox.md` (table: id, requested-by, department, action, what exactly will happen, cost if any, status).
- Rule: approval-gated work parks there and waits for Mozi without blocking other work; dept head moves to next queue item.
- Statuses: pending | approved | rejected | needs-info.

## 5) Handoff notes
- Directory: `docs/org/handoffs/` with template `docs/org/handoffs/TEMPLATE.md`.
- Every run ends with a handoff note (done, in progress, blocked, next, files touched, measured facts). Next run reads it first.

## 6) Real constraints (MEASURED now; others “to measure”)
**Single lane (ONE OpenCode run at a time):**
- Constraint (measured context): this environment operates as a single active agent run in practice for this task; queue items are serialized. **How queue picks next one (proposed, deterministic):** dept head reviews queue file top-to-bottom by priority order (section 1), picks the highest-priority item not blocked, checks approval inbox for any gate, if gated moves item to inbox and picks next; record choice in handoff note. No parallel external actions.

**Measured now (on this machine, 2026-12-03):**
- Disk (`df -h /`): Size 97G, Used 78G, Avail 20G, Use% 81% (mounted /). Source: shell measurement in this run.
- Memory (`free -h`): Mem total 7.8Gi, used 1.9Gi, free 1.8Gi, avail 5.5Gi; Swap total 8.0Gi, used 1.2Gi. Source: shell measurement in this run.
- Log sizes (measured): `~/logs/chain.log` = 50 lines (wc -l). `~/.local/share/opencode/log/opencode.log` = 12338 lines (wc -l). Source: shell measurement in this run.
- OpenCode version (measured): `opencode --version` => 1.19.6. Source: shell measurement in this run.
- Free model in use (reported): session context states model `opencode/iceman-free` (report only; do not invent others).

**To measure (with exact way):**
- Run durations per task: parse timestamps in `~/logs/chain.log` and `~/.local/share/opencode/log/opencode.log` (define start/end markers used by chain); record method in `docs/org/health/` notes.
- Runs per day: count chain/run entries per calendar day in those logs.
- Queue length per dept: count non-empty actionable rows/items in each `docs/org/queues/*.md` (manual or scripted count) - record method.
- Cost/token usage: not measurable from local logs alone unless provider logs exist; **unknown**. No paid keys/plans assumed; no invented dollar/token figures.
- “Stuck run” detection rule (operational): if a run has no new log output for **10+ minutes** (proposed threshold) flag in daily health check. Measure by comparing log mtime/last lines timestamps when available.

**Hard limits (stated):** No paid keys or plans. No invented dollar figures. No invented token counts.

## 7) Daily health check (Lauren)
- Output: short report in `docs/org/health/YYYY-MM-DD.md`.
- Finds: idle agents (no assigned queue work / no recent handoff), stuck runs (>10 min no log output, per rule), duplicated agents or duplicated work (cross-check `docs/org/memory/task-registry.md`).
- Proposals only: never retire, delete, or install anything without Mozi’s yes. Includes gaps and dropped items (see launch tracker).

## Tooling workflow (summary)
See `docs/org/tooling-procedure.md` and templates in `docs/org/templates/`. Dept heads search GitHub read-only → request via template → R&D validates → R&D gives one verdict to Mozi (APPROVED / BETTER ALTERNATIVE FOUND / REJECTED) with evidence → Security second check (read-only/advisory) before any install → verdict in approval inbox → nothing installed until Mozi yes. No paid tools/keys without Mozi yes.