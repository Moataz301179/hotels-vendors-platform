# Capacity report (template) - measured only

**Owner:** Lauren (AR Manager)  
**Rule:** Measured only. Unknowns listed under “To measure”. Lauren identifies improvement areas and proposes any missing agent with designation and scope (proposals in this document; nothing installed).

## Measured now (2026-12-03, shell)
- `df -h /`: Size 97G, Used 78G, Avail 20G, Use% 81% (mounted /).
- `free -h`: Mem total 7.8Gi, used 1.9Gi, free 1.8Gi, avail 5.5Gi; Swap total 8.0Gi, used 1.2Gi.
- `~/logs/chain.log`: 50 lines (wc -l). Path: `/home/ocagent/logs/chain.log`.
- `~/.local/share/opencode/log/opencode.log`: 12338 lines (wc -l). Path: `/home/ocagent/.local/share/opencode/log/opencode.log`.
- `opencode --version`: 1.19.6.
- Model reported in session context: `opencode/iceman-free` (report only).

## To measure (exact method)
- Runs per day: count chain/run entries per calendar day in `~/logs/chain.log` and `~/.local/share/opencode/log/opencode.log` (define markers). Record method and results in `docs/org/health/YYYY-MM-DD.md`.
- Run durations: parse timestamps in those logs with defined start/end markers; record method.
- Queue length per department: count non-empty actionable items in `docs/org/queues/*.md` (manual count now; record method if automated later).
- Cost/token usage: unknown from local logs unless provider logs exist. No paid keys/plans assumed; no invented figures.

## Current agent capacity (observed from repo/docs, not runtime load)
- Staged org defines 10 departments and listed agents in `docs/org/org-chart.md/json` (including reserves). Runtime concurrency constraint: **ONE OpenCode run at a time** (serialized queue). This is a hard operating constraint (measured context), not a per-agent throughput number.

## Improvement areas (Lauren proposals - proposals only, nothing installed)
- (To be filled after first weekly rollups using measured log/queue data.) Examples of proposal format: “Propose missing agent: <designation>, scope: <…>, reason: measured gap <…>.”
- No retire/delete/install actions taken here.

## Missing-agent proposals (none recorded yet)
| proposed designation | scope | reason (measured) | status |
|---|---|---|---|
|  |  |  | proposal only |
