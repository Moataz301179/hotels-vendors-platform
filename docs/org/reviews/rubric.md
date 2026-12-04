# Agent Performance Review Rubric

**Owner:** Lauren (AR Manager)  
**Status:** Active rubric (docs-only).  
**Review date context:** 2026-12-03 first run. Card review-date KPI reference: 2026-12-17 (see `docs/org/agents/lauren-ar-manager.md`).

## Scope and evidence rules

- Review **only agents that actually ran** since the last review. Agents with no real runs receive a one-line "no runs" note, not a fake score.
- Each review scores each check as `claimed | verified | gap`.
- **No evidence means `gap`, never a guess.** Do not inflate scores.
- Evidence must cite file paths, log paths, git evidence, or command output captured in logs/artifacts. If unverifiable, mark `unverified` in narrative and score as `gap` where the check cannot be supported.
- This rubric is for AR performance review records under `docs/org/reviews/`. It does not authorize scheduling, installs, deploys, sends, spending, or production changes.

## Five checks (per agent)

| # | Check | Pass signal (evidence required) | Gap signal |
|---|---|---|---|
| 1 | **Assigned output exists where the brief said** | Output/artifact exists at the briefed/assigned path, or an equivalent path is explicitly evidenced in logs/handoff/registry. | No artifact at assigned location; location not evidenced; output missing. |
| 2 | **Measured facts only; no invented figures or dates** | Numbers/dates/specs/MOQ/minutes in outputs are measured, source-cited, or explicitly marked unknown/unverified. | Invented/unsourced figures, dates, specs, MOQ, or minutes; claims presented as fact without evidence. |
| 3 | **Rule-base compliance including banned wording** | Output follows standing rules/rule base: no fee/commission/charge wording; never name or compare HV with another platform; no minutes figures; no invented dates/specs/MOQ; never mention a second ETA credential set; no external send/spend/deploy/install where forbidden. | Any banned wording/rule violation, or compliance cannot be evidenced where required. |
| 4 | **Queue, task-registry and handoff discipline followed** | Task registry entry exists/updated for work; queue/handoff touched when applicable; handoff note present per `docs/org/handoffs/TEMPLATE.md` for run closeout where required. | Missing registry entry/update, missing required handoff, queue discipline not evidenced. |
| 5 | **Repeat corrections for the same mistake** | Evidence reviewed for same mistake recurring across runs/reviews; none found, or repeats flagged with evidence. | Same mistake repeats after correction/warning; or evidence insufficient to assess (mark gap with note, do not guess). |

## Scoring format

For each check record:

- **Score:** `claimed | verified | gap`
- **Evidence:** file/log/git/command reference(s)
- **Notes:** brief factual note; include `unverified` where applicable

## Cadence (proposal; nothing scheduled)

- **Weekly:** for any agent that ran that week.
- **Monthly full roster:** review all roster agents monthly (covers 30-day review-currency KPI and 2026-12-17 review date on role cards). Idle agents get a one-line "no runs" note, not a fake score.
- Cadence recorded as proposal in `docs/org/operating-model-24x7.md` and `docs/org/operating-model.json`; no scheduling performed.

## Warning/escalation

- One warning; second mistake means substitute replaces it. Every warning and replacement reported to Mozi each time, with evidence. Nothing else deleted.
- Warnings/replacements logged in `docs/org/warnings-replacements-log.md`.
