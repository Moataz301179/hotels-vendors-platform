# Operating Model (24/7) - Staged

**Owner:** Mozi (Founder)  
**Prepared by:** Lauren (AR Manager)  
**Date:** 2026-12-03 (staged update)  
**Scope:** Docs/config under `docs/org/` only. No scheduling, no deploy, no installs, no external sends, no spend. Proposals only unless marked measured.

## Rule base (binding, read-only; discrepancies recorded)
- Rule base as approved by Mozi **2026-12-03** (source documents being located; the BLUEPRINT v7 / AGENTS v4 files were not found in this repo).
- `AGENTS.md` verified present: `/home/ocagent/work/hv-funder/AGENTS.md`. Grep found **no `v4`/`v7` version labels**. Discrepancy recorded; file not edited.
- `BLUEPRINT.md` **not found** by `find . -iname '*blueprint*'` in worktree. Discrepancy recorded; no file created/edited.
- Rule-base line required on every agent card: `Rule base: as approved by Mozi 2026-12-03 (source documents being located).`

## 10 departments (verified in `org-chart.json`)

| Dept | Head (reports to Mozi) | Queue file | What goes in | Priority order | Notes |
|---|---|---|---|---|---|
| Product and Build | Manager / CTO | `docs/org/queues/product-and-build.md` | Approved build/review/evidence/a11y/brand/code tasks | Blockers to approved work > Mozi-approved > Internal review > Backlog | — |
| Sourcing and Catalogue | Sourcing and Catalogue Lead | `docs/org/queues/sourcing-and-catalogue.md` | Approved sourcing lanes, validation, catalogue hygiene | Validation of staged data > Approved lane tasks > Hygiene/backlog | Anonymity/data-boundary rules apply |
| Funding and Compliance | Funding and Compliance Lead | `docs/org/queues/funding-and-compliance.md` | Funder readiness, FRA/watch notes, evidence audits, draft prep (no send) | Compliance/fraud-risk flags > Evidence gaps > Draft prep (no send) > Backlog | No outreach before gates pass |
| Sales and Marketing | Sales and Marketing Lead | `docs/org/queues/sales-and-marketing.md` | Demand research, targeting drafts, pitch drafts, campaign/social drafts (DRAFT-ONLY) | Founder-approved research > Draft materials for review > Backlog | Folds former Growth and Outreach. Outreach lane idle; nothing sent/posted/contacted without Mozi explicit yes |
| Operations and Infrastructure | Operations and Infrastructure Lead | `docs/org/queues/operations-and-infrastructure.md` | Diagnostics, optimization proposals, runbooks, incident notes | Active incidents/blockers (read-only diagnostics) > Approved optimization work > Proposals/backlog | No deploy/mutation without approval |
| Agent Resources | Lauren (AR Manager) | `docs/org/queues/agent-resources.md` | AR gate requests, role-card reviews, perf/corrections checks, health inputs | Violations/same-day reviews > Gate reviews > Weekly/monthly prep > Backlog | Lauren owns shared memory registry |
| Finance | Finance Lead | `docs/org/queues/finance.md` | Read-only/advisory finance notes, model checks, reconciliation notes | Mozi-requested checks > Advisory notes > Backlog | Read-only/advisory: no payments, no spending, no credential access, no secret handling |
| Product Intelligence and Optimization | Product Intelligence and Optimization Lead | `docs/org/queues/product-intelligence-and-optimization.md` | Measured product review, experiment proposals, QA test plans/regression/visual checks/evidence | QA blockers for approved releases (plan/checklist only) > Approved analysis > Proposals/backlog | Includes QA Agent |
| R&D | R&D Lead | `docs/org/queues/research-and-development.md` | Tool validation research (read-only), virtual-office comms channel options (voice/chat, proposal only), spikes | Tool requests routed from heads > Virtual office comms research (proposal only) > Spikes/backlog | Nothing installed. Standing order (Mozi 2026-12-03): R&D never idles; fills idle lane slots with read-only uplift research (techniques, tools, competitor features, Egypt hospitality procurement practice, security and performance gains); finds logged per tool-request template; verdicts via approval inbox |
| Data Security and Cyber Security | Data Security and Cyber Security Lead | `docs/org/queues/data-security-and-cyber-security.md` | Second-check reviews of tool candidates/code/deps (read-only), policy/threat notes | Pending second checks for approval-inbox verdicts > Advisory reviews requested by Mozi > Notes/backlog | Read-only/advisory: no credential access, no secret handling |

## 2) Scheduled runs (wakes) — proposals only; nothing scheduled

| Dept | Wake name | Purpose | Proposed cadence | Agent |
|---|---|---|---|---|
| Agent Resources | Daily health check | Idle agents, stuck runs (>10m no log output), duplicated work; gaps/dropped items; write `docs/org/health/YYYY-MM-DD.md` | Daily | Lauren (AR Manager) |
| Agent Resources | Weekly AR rollup | Summarize logs, flag below target/repeat corrections | Weekly | Lauren (AR Manager) |
| Agent Resources | Agent performance review - ran agents (weekly) | Review only agents that actually ran that week; score `claimed/verified/gap` per rubric with evidence; idle agents get one-line no-runs note. | Weekly (proposal; nothing scheduled) | Lauren (AR Manager) |
| Agent Resources | Agent performance review - full roster (monthly) | Review full roster monthly; agents with no runs get one-line no-runs note; keeps 30-day review-currency KPI and 2026-12-17 role-card review date. | Monthly (proposal; nothing scheduled) | Lauren (AR Manager) |
| Funding and Compliance | FRA/watch scan (read-only) | Record watch notes from primary sources; no outreach | Weekly | FRA Licence Watch + Funding and Compliance Lead |
| Operations and Infrastructure | VPS/health snapshot (read-only) | Capture measured facts into notes; no changes | Daily | VPS Diagnose / Ops Lead |
| Sales and Marketing | Targeting/demand sweep (draft-only) | Drafts for review only; no sending/posting/contacting | Weekly | Demand Research / Sales and Marketing Lead |
| Product Intelligence and Optimization | QA regression checklist refresh | Update test/visual checklists for current scope (docs only) | Per approved release cycle | QA Agent |
| R&D | Tooling scan intake review | Review queued tool requests; prepare R&D validation tasks | As queued | R&D Lead |
| R&D | Idle-slot uplift research (standing order) | Read-only uplift digging; log finds per tool-request template; verdicts via approval inbox | Fills every idle lane slot; builder and review runs take priority | R&D Lead / R&D Researcher |
| Data Security and Cyber Security | Security second-check queue review | Review pending tool verdict second checks | As queued | Data Security and Cyber Security Lead |
| Finance | Monthly read-only advisory review | Summarize measured facts available; no spend actions | Monthly | Finance Lead |
| Sourcing and Catalogue | Catalogue validation sweep | Review validation backlog/evidence gaps; no external contact | Weekly | Validator / Sourcing and Catalogue Lead |
| Product and Build | Build queue triage | Prioritize approved build/review items; no deploy | Daily | Manager / CTO / Jarvis Monitor |

## 3) Night lane

**May run overnight (no approval needed), read-only/internal/drafts/tests only:**
- Read-only repo/doc scans and log parsing for health reports (measured facts).
- Draft notes/templates in `docs/org/` with no external send.
- Internal checklists, QA plan drafts, research note drafts marked draft.
- Local read-only analysis already permitted; no network installs, no deploy.

**May never run overnight (explicit):**
- Any external email/send/post/message/contact to hotels/suppliers/funders or anyone outside Mozi approval loop.
- Any spend, payment, purchase, or cost-incurring action.
- Any deploy, push, production change, or infrastructure mutation.
- Any install/download/clone/run of new tools/deps/packages.
- Any access to credentials/secrets or handling of secrets.
- Any action violating "never mention second ETA credential set".
- Finance: no payments/spending/credential/secret actions (always forbidden).
- Security: no credential/secret handling (always forbidden); second checks are read-only reviews.
- Campaign/outreach execution: DRAFT-ONLY until Mozi approves; outreach lane stays idle.

## 4) Approval inbox
- File: `docs/org/approval-inbox.md` (table: id, requested-by, department, action, what exactly will happen, cost if any, status).
- Approval-gated work parks there and waits for Mozi without blocking other work; dept head moves to next queue item.
- Statuses: `pending | approved | rejected | needs-info`.

## 5) Handoff notes between runs
- Directory: `docs/org/handoffs/`, template `docs/org/handoffs/TEMPLATE.md`.
- **Every run ends** with a handoff note: done, in progress, blocked, next, files touched, measured facts.
- **Next run reads** latest handoff first, then `docs/org/memory/task-registry.md`.

## 6) Real constraints (MEASURED now; others "to measure")

**Single lane (ONE OpenCode run at a time):** serialized queue. Next pick: dept head takes highest-priority non-blocked item from queue file, checks approval inbox; if gated moves item to inbox and takes next; records choice in handoff note. No parallel external actions.

**Measured now (2026-12-03, this machine):**
| Metric | Value | Source |
|---|---|---|
| Disk (`df -h /`) | Size 97G, Used 78G, Avail 20G, Use% 81%, mounted / | shell |
| Memory (`free -h`) | Mem total 7.8Gi, used 1.9Gi, free 1.8Gi, avail 5.5Gi; Swap total 8.0Gi, used 1.2Gi | shell |
| `~/logs/chain.log` | 50 lines | `wc -l` |
| `~/.local/share/opencode/log/opencode.log` | 12338 lines | `wc -l` |
| OpenCode version | 1.19.6 | `opencode --version` |
| Model reported | `opencode/iceman-free` (session context; report only) | session |

**To measure (exact way):**
- Run durations per task: parse timestamps in `~/logs/chain.log` and `~/.local/share/opencode/log/opencode.log` using defined start/end markers; record method in `docs/org/health/`.
- Runs per day: count chain/run entries per calendar day in those logs.
- Queue length per dept: count non-empty actionable items in `docs/org/queues/*.md`; record method.
- Cost/token usage: unknown from local logs unless provider logs exist. No paid keys/plans assumed; no invented dollar/token figures.
- Stuck run detection: flag if no new log output for **10+ minutes** (proposed threshold); verify by log mtime/last timestamps when available.

## 7) Daily health check (Lauren)
- Output: `docs/org/health/YYYY-MM-DD.md`.
- Flag if R&D was idle: no research note, queue movement or verdict logged that day while the free-model lane had idle slots (R&D standing order, Mozi 2026-12-03).
- Finds: idle agents, stuck runs (>10 min no log output), duplicated agents/work (cross-check `docs/org/memory/task-registry.md`), gaps and dropped items (cross-check `docs/org/launch-tracker.md`).
- Proposals only: never retire, delete, or install anything without Mozi's yes.

## Tooling procedure
See `docs/org/tooling-procedure.md`. Heads search GitHub read-only → `docs/org/templates/tool-request.md` → R&D technical validation (licence, maintenance/activity, code read, fit, risk) → R&D ONE verdict to Mozi (`APPROVED` / `BETTER ALTERNATIVE FOUND` / `REJECTED`) with evidence via `docs/org/templates/tool-verdict.md` → Data Security and Cyber Security SECOND CHECK (read-only/advisory) before any install → `docs/org/approval-inbox.md` waits for Mozi. NOTHING installed/downloaded/cloned/run until Mozi says yes. No paid tools/keys without Mozi yes.

## Discipline
- One warning; second mistake means substitute agent replaces it. Every warning and replacement reported to Mozi each time, with evidence. Nothing else deleted.
- Log: `docs/org/warnings-replacements-log.md`.

## Capacity and launch
- `docs/org/capacity-report.md`: measured only + to-measure. Lauren proposes missing agents with designation/scope (proposals only).
- `docs/org/launch-tracker.md`: seeded open items; build runs 24h intent until launch with nothing missed/dropped. Daily health check reports gaps/dropped items.

## Shared memory
- `docs/org/memory/`: `task-registry.md`, `decisions.md`, `finished-outputs.md`, `standing-corrections.md`, `open-questions.md`, `README.md`.
- Rule: read registry before starting; write when finishing; no work without registry entry. Lauren owns registry and checks duplicates in daily health check. Same registry design reusable for future virtual-office agents.
