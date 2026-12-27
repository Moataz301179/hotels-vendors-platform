---
name: hv-design-router
description: Use for ANY HotelsVendors visual or interface judgement — page composition, dashboard density, hierarchy, colour proportion, typography, motion, empty states, forms. Routes to the right design discipline below and enforces the 60/30/10 composition rule. Load this first when the owner says a page looks wrong, flat, generic, or "all white".
---

# Design router — HotelsVendors

Load the specific skill that matches the defect, then apply it against
`docs/DESIGN-CONTRACT.md` and `app/palette.css`. Never invent a colour.

## Diagnose before acting

| Symptom the owner reports | Load |
|---|---|
| "all white", flat, no rhythm, wrong colour balance | `visual-design` (composition, 60/30/10) |
| cluttered, noisy, competing elements, everything bold | `refactoring-ui` (hierarchy, spacing, contrast) |
| text hard to read, headings too big/small, line length | `web-typography` |
| awkward on the phone, wrong touch targets, unclear gestures | `apple-hig` |
| feels dead, abrupt state changes, no feedback | `microinteractions` |
| unclear what is interactive, feels cheap, no affordance | `tog-design` |
| too many screens for the job, research-heavy rebuilds | `lean-ux` |
| user has to think, guessing where to click | `dont-make-me-think` |
| error-prone flow, wrong mental model, hidden state | `design-everyday-things` |

## Non-negotiables for this repo

1. 60/30/10: 60% dominant ground, 30% structure, 10% accent. Accent on action and
   exception only.
2. One dark anchor per screen; at least one dark band per long page; bands alternate.
3. Text follows its ground (dark band ⇒ light text tokens).
4. Every operational screen uses `components/ops/primitives.tsx`; the design gate
   fails a hand-written record table.
5. Colour requires explicit owner approval. Composition does not — use existing tokens.
