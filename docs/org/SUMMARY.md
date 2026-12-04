# Org Delivery Summary (staged, 2026-12-03)

## Scope
- Staged docs/config only under `docs/org/`. No deploy, no push, no production change, no installs, no external sends. Backups in `docs/org/.bak/`.

## What changed
1. **Org chart extended to 10 departments** (`org-chart.md`, `org-chart.json`): Product and Build; Sourcing and Catalogue; Funding and Compliance; Sales and Marketing (folds former Growth and Outreach, keeps Demand Research/Pitch Agent/reserve roles moved); Operations and Infrastructure; Agent Resources; Finance (read-only/advisory); Product Intelligence and Optimization (includes QA Agent); R&D; Data Security and Cyber Security (read-only/advisory, second check).
2. **24/7 operating model** (`operating-model-24x7.md`, `operating-model.json`): per-dept standing queues, wakes (proposals only), night lane, approval inbox, handoffs, measured constraints, daily health check, tooling workflow, discipline, capacity, launch tracker, shared memory, rule base.
3. **Queues**: created/normalized queue files for all 10 depts under `docs/org/queues/` with headers, owner, priority, rules. `rd.md` merged into `research-and-development.md` (single canonical queue) on 2026-12-03.
4. **Tooling procedure** (`tooling-procedure.md`, templates): read-only GitHub search by heads; R&D validation; R&D one verdict to Mozi (APPROVED/BETTER ALTERNATIVE FOUND/REJECTED) with evidence; Security second check before any install; approval inbox gate; nothing installed until Mozi yes; no paid tools/keys without Mozi yes.
5. **Discipline/capacity/launch**: `warnings-replacements-log.md` (one warning, second mistake substitute; reported to Mozi with evidence); `capacity-report.md` (measured now + to-measure); `launch-tracker.md` seeded with known open items.
6. **Shared memory** (`docs/org/memory/`): task-registry, decisions, finished-outputs, standing-corrections, open-questions, README. Rule added to all role cards.
7. **Rule base (ADDITION 5)**: BLUEPRINT v7 + AGENTS v4 approved by Mozi 2026-12-03 03:46 Cairo treated as binding. Discrepancies recorded: `BLUEPRINT.md` not found in worktree; `AGENTS.md` has no v4/v7 labels. Files not edited. Rule-base line added to all agent cards; recorded in decisions, standing-corrections, launch tracker.
8. **Role cards**: updated existing 24 cards with Rule base/Shared memory/Tooling requests sections as applicable; added new staged cards for Sales and Marketing Lead, Finance Lead/Analyst, PI&O Lead/QA/Product Intelligence Analyst, R&D Lead/Researcher, Security Lead/Reviewer, Targeting/Social/Campaign agents. Growth and Outreach Lead card retained but marked FOLDED.

## Verification
- `org-chart.json` departments count = 10 (verified by script).
- Measured constraints recorded from shell: df / 97G/78G/20G/81%; free -h Mem 7.8Gi used 1.9Gi avail 5.5Gi Swap 8.0Gi used 1.2Gi; ~/logs/chain.log 50 lines; opencode.log 12338 lines; opencode 1.19.6; model reported opencode/iceman-free.
- No files outside `docs/org/` modified; AGENTS.md and BLUEPRINT.md not edited (BLUEPRINT.md absent).

## Gaps / proposals (nothing installed)
- Gaps to hunt on GitHub (proposal only): funding/compliance automation monitor (read-only FRA/news/watch integration), secure virtual-office comms channel evaluation (voice/chat), catalogue data-quality/ETL validator tooling, lightweight QA visual-regression tooling - all require R&D validation, Security second check, Mozi approval before any install.
