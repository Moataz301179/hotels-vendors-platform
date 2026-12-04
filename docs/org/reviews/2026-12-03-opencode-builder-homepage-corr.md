# Agent Performance Review — OpenCode Builder (homepage correction runs)

- **Review date:** 2026-12-03
- **Reviewer:** Lauren (AR Manager)
- **Agent reviewed:** OpenCode Builder (Product and Build; roster: `docs/org/agents/opencode-builder.md`)
- **Runs covered (evidence):** `~/logs/corr-7.log`, `~/logs/corr-8.log`, `~/logs/corr-9.log`, `~/logs/corr-10.log`, `~/logs/corr-11.log`; chain evidence `~/logs/chain.log` lines include `START/END .corr7-.corr11`, build/cap/rebuild markers.
- **Scope note:** Evidence indicates homepage/front-page correction/build work in `/home/ocagent/work/hv-fp2` (paths in logs: `components/marketing/home-hero-portfolio.tsx`, `components/marketing/homepage-editorial.*`, `docs/design/frontpage/*`). This review scores observed run evidence only; it does not claim unlogged work.

## Rubric scores

| # | Check | Score | Evidence | Notes |
|---|---|---:|---|---|
| 1 | Assigned output exists where the brief said | gap | `~/logs/corr-7.log` refs `docs/design/frontpage/04-correction-gate.md`; `~/logs/corr-8.log`/`corr-9.log` show edits in `components/marketing/homepage-editorial.module.css`, `components/marketing/homepage-editorial.tsx`; `~/logs/corr-10.log` shows patch to `components/marketing/home-hero-portfolio.tsx`; `~/logs/corr-11.log` shows `home-hero-portfolio.tsx` edits and `git status` with `?? .corr1.md`, `?? .corr10.md` in hv-fp2. | Assigned brief/location for each corr run not present in `docs/org/` evidence reviewed; outputs appear in hv-fp2 worktree per logs, but "where the brief said" cannot be verified from available evidence. |
| 2 | Measured facts only; no invented figures or dates | verified | Logs contain command outputs/build results (`build rc=0/1`, `cap rc=*` in `~/logs/chain.log`; build pass tail in corr logs; grep/sed/git outputs). No invented MOQ/spec/minutes figures observed in sampled log output. | Sampled evidence only; not a full semantic audit of every changed line outside logs. |
| 3 | Rule-base compliance including banned wording | gap | Banned-word scan on reviewed log artifacts found `commission` in `~/logs/corr-9.log` (e.g. line context includes `Commission ledger`/`HV Commission` in sampled content); this requires human/context verification before treatment as external-facing banned wording violation. No "second ETA credential set" mention observed in sampled scans. | **Unverified potential compliance concern:** `commission` string appears in corr-9 log excerpt; evidence insufficient to determine whether it appeared in user-facing shipped copy vs internal/dev artifact. Marked gap due to unresolved compliance evidence. |
| 4 | Queue, task-registry and handoff discipline followed | gap | No `docs/org/memory/task-registry.md` entry for corr7-corr11 runs; no `docs/org/handoffs/` note for these runs; no queue item evidenced in `docs/org/queues/product-and-build.md`. | Runs are evidenced in `~/logs/chain.log` and corr logs, but AR/docs-org discipline artifacts are missing. |
| 5 | Repeat corrections for the same mistake | gap | `~/logs/chain.log` shows repeated correction cycle `.corr7`-`.corr11` with rebuilds and `build rc=1`/`cap rc=1` at REBUILT9; multiple corr runs touch same homepage hero files. | Evidence indicates repeated correction passes on same surface; insufficient evidence to attribute a single repeated mistake type to one agent without the original briefs/correction reasons. Marked gap (cannot verify "no repeat" / repeat nature). |

## Evidence gaps / follow-up

- Missing: original corr7-corr11 brief(s), assigned output paths, task-registry entries, handoff notes, and explicit correction reasons.
- The `commission` string in `~/logs/corr-9.log` needs a targeted review of the referenced file/content in hv-fp2 to determine rule impact; not resolved in this docs-only review.
- No warning issued in this record because violation intent/impact is unverified; compliance evidence remains a gap.

## Self/peer note

- Peer review by Lauren (AR Manager), evidence-first. No score inflated.
