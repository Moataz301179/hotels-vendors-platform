---
name: HotelsVendors
description: Paper and instrument. Rich black and ivory bands that alternate, stone and charcoal doing the surface work, sage for what has been approved, gold kept for the one moment it earns.
colors:
  rich-black: "#111111"
  charcoal: "#232323"
  warm-gray: "#9B9A9A"
  stone-taupe: "#B4ACA1"
  ivory: "#F2EEE8"
  sage: "#6E8A5E"
  gold: "#A67C1E"
  status-pending: "#A9761B"
  status-ready: "#4F7A5B"
  status-exception: "#9E3B2A"
typography:
  display:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontWeight: 500
    letterSpacing: "-0.03em"
  title:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontWeight: 500
    letterSpacing: "-0.02em"
  body:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.08em"
  data:
    fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
    fontWeight: 500
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  panel: "14px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "32px"
  band: "clamp(56px, 7vw, 104px)"
components:
  band-dark:
    backgroundColor: "{colors.rich-black}"
    textColor: "{colors.ivory}"
  band-light:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.rich-black}"
  band-charcoal:
    backgroundColor: "{colors.charcoal}"
    textColor: "{colors.ivory}"
  panel-on-dark:
    backgroundColor: "{colors.charcoal}"
    textColor: "{colors.ivory}"
  panel-on-light:
    backgroundColor: "{colors.stone-taupe}"
    textColor: "{colors.rich-black}"
  nav-selected:
    backgroundColor: "transparent"
    textColor: "{colors.ivory}"
    accentColor: "{colors.gold}"
---

# HotelsVendors Design System

Single source of truth for how HotelsVendors looks. The owner's colour card of 2026-12-08 is the
authority in this document; `app/palette.css` holds the same values as tokens and
`scripts/guard-colours.mjs` fails any build that paints a colour from outside this file.

## Overview

HotelsVendors is a procurement network for the Egyptian hospitality trade, and the page should read
like a well-kept ledger: dense where the numbers are, quiet between the sections, nothing decorative
that is not also information. The page is built from **bands**. Each band is one ground, one polarity,
one job. Rich black and ivory alternate down the page; charcoal and stone taupe are the surfaces
*inside* a band, and sage is the only colour allowed to say "approved".

**Key characteristics**

- Two grounds alternate: `{colors.rich-black}` and `{colors.ivory}`. Never two bands of the same
  polarity in a row, never all dark, never all light.
- Charcoal `{colors.charcoal}` and stone taupe `{colors.stone-taupe}` carry real surface: the solver
  board, the nav bar, the phone chrome, the invoice sheet, the audience band, rails and dividers.
- Sage `{colors.sage}` marks approved totals, approved numbers and accepted decisions. It is never
  decoration and never a hover.
- Gold `{colors.gold}` is the single decorative accent: the selected nav item and the nav hover.
  It is not used for the square before the wordmark, and there is no gold hairline in the page body.
- Status colour appears only where the content is showing that state: amber pending, muted green
  matched or ready, brick short or exception.
- Type is one family, Plus Jakarta Sans, with hierarchy from size and weight, not from colour.
- No gradient fades, no glass, no blur, no shadow standing in for depth. Depth is a tone step and a
  1px rule.

## Colors

### Grounds

| Token | Value | Job |
|---|---|---|
| `{colors.rich-black}` | #111111 | Dark band ground: hero, solver, HOVIN, footer. Also the ink on ivory bands. |
| `{colors.ivory}` | #F2EEE8 | Light band ground, and the text colour on every dark band. |

### Surfaces

| Token | Value | Job |
|---|---|---|
| `{colors.charcoal}` | #232323 | Panel ground inside a dark band: solver board, table head, nav bar, phone chrome, the audience band. |
| `{colors.stone-taupe}` | #B4ACA1 | Panel ground inside a light band: the invoice sheet, mockup mats, the tinted rows; also the 1px rule on light. |
| `{colors.warm-gray}` | #9B9A9A | Secondary text on dark, muted labels, the 1px rule on dark. |

### Accent and state

| Token | Value | Job |
|---|---|---|
| `{colors.sage}` | #6E8A5E | Approved totals, approved numbers, accepted decisions, the awarded supplier, the completion tick. |
| `{colors.gold}` | #A67C1E | Selected nav item and nav hover, and nothing else. |
| `{colors.status-pending}` | #A9761B | A pending state. Never a step number, never a heading. |
| `{colors.status-ready}` | #4F7A5B | A matched or ready state. |
| `{colors.status-exception}` | #9E3B2A | A short or exception state. |

The card names the three status colours but gives no hexes; these three are the values already in
`app/palette.css`. If the owner supplies hexes they change in that one file and nowhere else.

### Hairlines

One weight only: 1px. On a light band the rule is `{colors.stone-taupe}`; on a dark band it is
`{colors.warm-gray}` at 24% opacity, or a one-step tone change when the rule sits between two
surfaces. No 2px rules, no gold rules, no gradient rules.

## Bands

The order is fixed by the owner's brief. Each row states the ground, the polarity and which colours
carry it.

| # | Band | Ground | Polarity | Surfaces inside it |
|---|---|---|---|---|
| 1 | Header / nav | `{colors.charcoal}` | dark | gold underline on the selected item, gold on hover |
| 2 | Hero | `{colors.rich-black}` | dark | the photograph; ivory title over it; warm gray meta |
| 3 | Invoicing (ETA) | `{colors.ivory}` | light | invoice sheet on `{colors.stone-taupe}`; ink text |
| 4 | Solver | `{colors.rich-black}` | dark | board on `{colors.charcoal}`; sage on the approved total |
| 5 | Suppliers | `{colors.ivory}` | light | logo plate; taupe rules between rows |
| 6 | Audience | `{colors.charcoal}` | dark | open rows, no cards, warm gray rules |
| 7 | Categories | `{colors.ivory}` | light | photographs; taupe captions; ink titles |
| 8 | HOVIN | `{colors.rich-black}` | dark | phone chrome in `{colors.charcoal}`, screen in ivory |
| 9 | Help line | `{colors.ivory}` | light | one line, ink text, gold link underline on hover |
| 10 | Footer | `{colors.rich-black}` | dark | warm gray secondary text |

Rules that follow from the table:

- No band of one polarity touches a band of the same polarity. Where two darks would meet, an ivory
  band goes between them (the help line exists for exactly this).
- Two dark bands of different values never touch, so `{colors.charcoal}` is never a band directly
  against a `{colors.rich-black}` band.
- A surface inside a band may be the other polarity's ground only as a panel, never as a band.

## Typography

### Font family
Plus Jakarta Sans for everything, Cairo for Arabic. No serif, no synthesised italic. Tabular figures
for every number in a table, total or price.

### Hierarchy

| Token | Size | Weight | Line height | Tracking | Use |
|---|---|---|---|---|---|
| `{typography.display}` | clamp(34px, 4.2vw, 60px) | 500 | 1.06 | -0.03em | Hero title, band titles |
| `{typography.title}` | clamp(24px, 2.4vw, 34px) | 500 | 1.12 | -0.02em | Section and card titles |
| `{typography.lead}` | 17px | 400 | 1.55 | 0 | The one line under a band title |
| `{typography.body}` | 15px | 400 | 1.6 | 0 | Paragraphs, rows, list copy |
| `{typography.label}` | 11px | 600 | 1.2 | 0.08em, uppercase | Column heads, chips, nav meta |
| `{typography.data}` | 13px mono | 500 | 1.35 | 0 | Figures in the solver board and the invoice sheet |

Floors: no functional text below 11px, no body copy below 14px on mobile, no label tracking above
0.12em. Inside a phone mockup the mockup's own scale applies, but the smallest *readable* label in a
mockup is 8px and any label that carries meaning (a status chip, a button) is 9px or larger.

### Principles
The owner reads a page as one object, so the hierarchy has to be visible from arm's length: one
display size per band, one lead line, one label size. Never two headings at nearly the same size in
one band, and never a heading that is smaller than the body next to it. Titles on a dark band are
`{colors.ivory}` at full strength, never a muted tone.

## Layout

- Container 1320px, gutters `clamp(20px, 5vw, 64px)`.
- Band padding `{spacing.band}` top and bottom, tightened to `clamp(40px, 5vw, 72px)` on mobile.
- Space above a band title is larger than the space below it.
- Grid: 12 columns on desktop, 6 on tablet, 1 on mobile. Tables and ledger rows are not cards.
- Photographs keep a fixed aspect ratio per band so the page does not jump; the hero plate is
  portrait, never wider than 736px.

### Responsive strategy

| Name | Width | Change |
|---|---|---|
| Wide | ≥1440px | Full container, two-column bands |
| Desktop | 1120–1439px | Container narrows, columns keep ratio |
| Tablet | 768–1119px | Two-column bands become stacked, nav collapses to a menu |
| Mobile | ≤767px | One column, band padding tightens, tables scroll inside their own frame |

Touch targets ≥44px. No horizontal page scroll at any width; a wide table scrolls inside its frame.

## Motion

One authored moment per band at most: an opacity and 8px rise, 240ms, ease-out, from an already
visible default. Numbers may count up once when they enter. Nothing loops. Reduced motion turns all
of it off and leaves the final state visible.

## Do's and don'ts

**Do**
- Give every band one job and one ground, and let the ground change as the story changes.
- Let charcoal and taupe do surface work so the page is not two colours pretending to be a system.
- Put sage on the number that has been approved, and only that number.
- Use one 1px rule weight everywhere.

**Don't**
- Don't paint a second cream, a second black, or any indigo, blue, navy, teal, cyan, purple, mauve,
  lavender or plum.
- Don't use plain white (#FFFFFF) or plain black (#000000).
- Don't put gold on the wordmark square, in the page body, or on a button.
- Don't use amber, brick or muted green as anything but a state.
- Don't add gradient fades, glass, blur, or a shadow where a tone step would do.
- Don't add an eyebrow above a heading, a section number, or a card for something that is a row.
