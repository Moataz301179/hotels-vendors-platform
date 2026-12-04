1. HV runs 24/7 as a single-lane queue: one OpenCode run at a time, serialized by department queues.
2. Ten departments own standing queues under docs/org/queues; heads pick next non-blocked item by priority.
3. Scheduled wakes are proposals only; nothing is scheduled, installed, deployed, sent, or spent without Mozi yes.
4. Night lane allows read-only checks, drafts, and internal notes; it forbids external contact, spend, deploys, installs, or secrets.
5. Approval-gated work parks in docs/org/approval-inbox.md and waits for Mozi while other work continues.
6. Every run ends with a handoff note in docs/org/handoffs and starts by reading the latest handoff and task registry.
7. Lauren runs daily health checks for idle agents, stuck runs, duplicates, gaps, and dropped items; proposals only.
8. Tooling: heads search GitHub read-only, R&D validates, Security second-checks, Mozi approves before any install.
9. Discipline: one warning, second mistake means substitute replacement reported to Mozi with evidence; nothing else deleted.
10. Rule base as approved by Mozi 2026-12-03; source documents being located (BLUEPRINT v7 / AGENTS v4 not found in repo). Repo discrepancies recorded; AGENTS.md unchanged.
