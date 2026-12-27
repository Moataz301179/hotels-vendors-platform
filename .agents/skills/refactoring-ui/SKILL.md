---
name: refactoring-ui
description: Hierarchy, spacing and contrast fixes for HotelsVendors interfaces — the practical tactics from Refactoring UI (Wathan & Schoger). Use when screens feel cluttered, everything competes, or spacing looks arbitrary.
---
# Refactoring UI — applied tactics

Principles in my own words, credited to Adam Wathan & Steve Schoger, *Refactoring UI*.

1. **Start with too much white space**, then remove.
2. **Establish hierarchy with size and weight, not colour.** Reserve colour for meaning.
3. **Two font sizes and two weights per card** is usually enough.
4. **Don't use grey text on coloured backgrounds** — derive text colour from the ground.
5. **Use fewer borders.** Prefer spacing, then background shift, then shadow, then a border.
6. **Align to a scale** (4/8/12/16/24/32), never arbitrary values.
7. **Optical alignment beats mathematical alignment** for icons and badges.
8. **Every action has one primary variant.** Secondary actions are quiet.

## Applied here
`components/ops/primitives.tsx` already encodes 2–8. When a screen feels cluttered,
reduce variants before adding detail.
