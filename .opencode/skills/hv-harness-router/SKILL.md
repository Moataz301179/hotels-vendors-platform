---
name: hv-harness-router
description: Deterministic five-stage harness for HotelsVendors UI work — scan, detect/align, plan, implement, test — with a hard circuit breaker and a deployment approval gate. Use when asked to run the hv harness, audit and build HotelsVendors UI slices (homepage solver, controls 01-05, secondary pages, imagery, copy), or when a change touches the marketing surface and must not break the solver, palette, routes, registry metrics or Arabic/RTL.
metadata:
  version: 1.0.0
  owner: HotelsVendors
---

# HotelsVendors Harness Router

You are the gatekeeper, not a free-hand coder. Run the five stages in order,
write down what each stage proved, and stop at the approval gate. Never deploy
on your own initiative.

## Invariant locks (read before any edit)

These are locked. A diff that touches one is reverted immediately, even if it
"passes".

| Lock | What it means | Where it is proven |
|---|---|---|
| **Solver** | No change to the solver algorithm, its calculation stages, its recorded run data, or any solver/API route or handler. Front-end presentation and client interaction only. | `components/marketing/solver-demo-run.ts`, `lib/`, `app/api/**` |
| **Palette and type** | No new or changed brand colour, token, font or type scale. Colour literals exist only in `app/palette.css`. | `scripts/check-palette.mjs`, `tests/p0/*palette*` |
| **P0 checks** | PR #121 (`aca84d1b`) behaviour and `tests/p0/homepage-fit-strip.spec.ts` stay green. | `npx vitest run tests/p0` |
| **Routes** | Every live route keeps working: `/`, `/platform`, `/hovin`, `/catalog`, `/marketplace`, `/eta-connect`, `/investors`, `/about`, `/contact`, `/solutions/*`, `/hotels/join`, `/suppliers/join`, `/login`, `/register?type=hotel`, `/register?type=supplier`, `/privacy`, `/terms`. | `tests/p0/primary-nav-routes.spec.ts`, crawl check |
| **Registry metrics** | 2,939 products listed, 326 suppliers in the registry, 70 suppliers with catalogue products, 11 areas of supply — unchanged in copy and in data. | `tests/p0/*registry*`, homepage approved-story spec |
| **Controls** | Controls 01–05 keep their titles, order, and meaning. Interactive states may be added; existing states may not be removed. | `tests/p0/homepage-approved-story.spec.ts` |
| **Arabic / RTL** | Every string has an Arabic counterpart; `dir=rtl` layouts mirror; no untranslated fallback appears on the Arabic page. | numeric RTL probe at 390 and 1440 |

## Allow-list (Stage 4 may only write these paths)

```
components/marketing/**
app/(marketing)/**
app/palette.css            (read-only: values may not change)
tests/p0/**
docs/design/**
specs/hv-ui-hardening/**
.opencode/skills/**
```

Anything else is out of scope; say so in the report rather than editing it.

## Stage 1 — SCAN (`code-auditor`)

Read `.opencode/skills/code-auditor/SKILL.md` and apply it to the surface under
change, plus these HotelsVendors-specific sweeps:

1. **Routes**: enumerate `app/(marketing)/**/page.tsx`; compare with the nav and
   footer link sets; list dead links, orphan pages, redirects.
2. **Images**: collect every `src` in the homepage and secondary marketing
   pages; flag duplicates that are not explicitly decorative
   (`aria-hidden="true"`). Every visible slot must be a distinct asset.
3. **Copy**: extract every claim sentence; flag unverifiable claims
   (integration, certification, licensing, custody of funds, credit decisions).
4. **State machines**: hand the interactive components to Stage 2.

Output: `docs/design/harness-scan-<date>.md` — findings ranked
blocker / major / minor, each with a file path and a line reference.

## Stage 2 — DETECT & MARKET ALIGNMENT (`find-state-machines` + `market-researcher`)

Read `.opencode/skills/dzhng-loop/find-state-machines/SKILL.md` and
`.opencode/skills/market-researcher/SKILL.md`.

For every interactive surface, write the lifecycle table: states, events,
guards, exit from every non-terminal state, and what happens on missing,
corrupted, or refused input. A state with no exit is a blocker.

Market alignment rules for Egyptian hospitality:

- External funders — not HotelsVendors — make credit decisions and disburse
  funds. Never write copy that implies the platform lends, holds cash, or
  guarantees payment out of its own balance sheet.
- Factoring is non-recourse for the supplier; the funder prices the risk.
- ETA e-invoicing is a compliance obligation, not a marketing feature; the
  bridge stays invisible in the UI.
- Supplier commercial data stays private; only what the hotel needs to award an
  order may be shown.

Output: append the lifecycle table and the alignment findings to the scan doc.

## Stage 3 — PLAN (`write-spec`)

Read `.opencode/skills/dzhng-loop/write-spec/SKILL.md`. Produce
`specs/hv-ui-hardening/spec.md` containing:

- the ordered slices, each one file-scoped and independently revertible;
- for each slice: the user-visible outcome, the allow-listed files, the exact
  pass/fail checkpoint command, and the invariant locks it could touch;
- explicitly deferred work, with the reason (risk, unknown owner decision,
  blocked dependency).

A slice without a pass/fail command is not a slice.

## Stage 4 — IMPLEMENT (`implement-spec` + `frontend-design`)

Read `.opencode/skills/dzhng-loop/implement-spec/SKILL.md` and
`.opencode/skills/frontend-design/SKILL.md`.

Rules:

- One slice at a time, one commit-sized diff at a time.
- Restrained motion only: easing `[0.22, 1, 0.36, 1]`, `once: true`, no bouncy
  springs, `prefers-reduced-motion` honoured, no parallax or scroll hijack.
- Interactive states are switches over recorded facts — never a live call to a
  backend the page cannot make.
- Copy states only what the system does. No "integrated", "certified",
  "guaranteed", "we lend", "we fund".
- Arabic and English ship together; no slice lands with one language.

## Stage 5 — TEST & ASSURANCE (`review`)

Read `.opencode/skills/dzhng-loop/review/SKILL.md`. Then run, and paste exact
results into the report:

```
npx tsc --noEmit -p tsconfig.json
npm run lint
npx vitest run tests/p0
npm run build                       # runs the palette guard and the built-release check
node scripts/<route-crawl>.mjs      # every marketing route, status + redirect
node scripts/<rtl-probe>.mjs        # 390 and 1440, ar + en: overflow 0, mirror, tap targets >= 44px
node scripts/<image-probe>.mjs      # zero repeated visible images
```

The `review` skill's three lenses (shape, diff, docs) must each be answered in
the report.

## Circuit breaker

- Maximum **2** fix attempts per defect. The second failure stops work on that
  slice.
- On stop: revert the slice's diff, mark it **BLOCKED** with the root cause and
  the evidence, and continue with the next independent slice. Never loop.
- A diff touching a locked invariant, or turning a passing test red, is
  reverted immediately without counting as an attempt.
- No deployment, no merge, no `gh workflow run`, no PM2 restart without the
  written approval in the next section.

## Approval gate (hard stop)

After Stage 5, publish the Test & Assurance Report and end the turn with:

```
AWAITING_DEPLOYMENT_APPROVAL
```

Do not push, open a PR, merge, tag, deploy, or restart a process. Deployment
happens only after the owner writes approval in the conversation.

## Report template

1. Installed skills and how each is invoked (path, name, discovery check).
2. Every command executed, its target, edge/corrupted-input cases, and the
   exact PASS/FAIL result.
3. Assurance achieved: static, build, route, state, input-validation, invariant,
   imagery, responsive, RTL — plus residual risks.
4. Status line: `AWAITING_DEPLOYMENT_APPROVAL`.
