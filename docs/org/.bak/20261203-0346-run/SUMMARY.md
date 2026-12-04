# Org Chart Delivery Summary

1. Wrote `docs/org/org-chart.md` and `docs/org/org-chart.json` with 6 departments, heads, reporting lines, and per-agent status (active/idle proposal/reserve).
2. Mapped all required existing agents: Manager/CTO, Jarvis/OpenCode builder lane, review subagents, funder lane, sourcing lanes, specialists, Portrait, and Lauren; existing agency-agents referenced, not rewritten.
3. Classified agency-agents from `docs/org/existing-agency-agents.txt` as HV-fit active/reserve or reserve with reason; no retire/delete actions taken (proposals only).
4. Created 24 staged role cards in `docs/org/agents/*.md` using agency-agents frontmatter style and required HV standing rules/approval limits.
5. `opencode agent list` (run from worktree, no files copied/installed) returned only built-in agents (`build`, `plan`); none of the 24 staged docs/org cards parsed as installed agents because they were not placed in `.opencode/agents/`.
6. No deploy, push, production change, deletion, or external install performed; all changes are config/docs under `docs/org/` and untracked work preserved.
