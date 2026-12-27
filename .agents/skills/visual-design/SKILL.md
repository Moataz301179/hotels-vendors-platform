---
name: visual-design
description: Composition and colour proportion for HotelsVendors pages — 60/30/10 balance, section rhythm, dominant ground, dark anchors, visual weight. Use when a page reads flat, pale, or unbalanced even though it is structurally correct.
---
# Visual design — proportion before decoration

Distilled from classical composition practice (Kandinsky's point/line/plane,
Itten's colour theory) and applied to this codebase.

## The failure this fixes
A page can satisfy every structural rule — one header, numbered rows, tokens only —
and still look like a blank document, because nothing governed **proportion**.

## Rules
1. **60/30/10.** Dominant ground ≈60% of the viewport; structure (bands, cards,
   rules) ≈30%; accent ≈10% and only on action or exception.
2. **One dark anchor per screen.** The eye needs a place to land. On long pages,
   at least one full-width dark band.
3. **Alternate bands.** dark → light → dark → light. Adjacent sections do not
   share a ground unless they are one section.
4. **Weight follows meaning.** The most important element is the largest or the
   most isolated — not the most colourful.
5. **Whitespace is structure.** Increase space *between* groups, decrease it
   *within* them.
6. **Nothing decorative competes with the action.**

## Checklist before saying done
- [ ] Squint test: is there a clear dominant, a secondary, an accent?
- [ ] Does at least one band break the pale run?
- [ ] Does any accent appear outside action/exception?
- [ ] Would the page survive greyscale?
