# Homepage audit — working brief

Live page: https://www.hotelsvendors.com/ (deployed `3c1d75ba`), audited at 1440×900 and 390×844.
Mode (impeccable): Persuade. Palette locked: Rich Black `#111111`, Charcoal `#232323`,
Warm Gray `#9B9A9A`, Stone Taupe `#B4ACA1`, Ivory `#F2EEE8`, Sage `#6E8A5E`, Gold `#A67C1E`
(nav selected/hover only), HOVIN purple `#7A4E9C` (HOVIN section only, `--hovin-brand`).

Skills used: `impeccable` (audit/critique), `unslop` (slop signs, passes), `ui-ux-audit`
(measured checks), `copywriting` (closest installed to marketingskills, which is not installed
under that exact name), agency agents `ui-designer` and `brand-guardian`.

Direction (unslop): Product — hotel procurement against live supplier offers, for Egyptian
hotel buyers. Character — exact, calm, institutional. World — the hotel back of house:
receiving dock, storeroom shelf, ledger line. Moments — the hero photograph; the solver
board. Signature — order, receipt and invoice matched line by line.

## Defects

Severity: P1 breaks comprehension/trust, P2 damages hierarchy, P3 polish.

| ID | Sev | Location | Defect | Fix | Skill | Result |
|----|-----|----------|--------|-----|-------|--------|
| D1 | P1 | Footer | Footer forces the ink lockup (`display:block!important`) and hides paper on `#111111`; logo ≈1.1:1, unreadable. Header forces the opposite. | Swap footer rules to paper-on-dark, matching header lockup. | brand-guardian, impeccable | Pending |
| D2a | P1 | Categories 04 | "Parts, systems & planned care" shows a grand lobby (`atelier-lobby.jpg`). No part or system in frame. | `/category-engineering-ffe.webp` (fittings, filters, tools). Rewrite alt. | brand-guardian, ui-designer | Pending |
| D2b | P1 | Categories 07 | "Fire, first aid & inspection" shows a person on a laptop (`atelier-people.webp`). | `/catalog/safety.jpg` (extinguisher + helmet). Rewrite alt. | brand-guardian, ui-designer | Pending |
| D2c | P1 | Categories 03 | "In-room supply & replenishment" shows an empty sea-view suite (`hero-clean.jpeg`), also the OG image and needed as hero plate. | `/category-guest-supplies.webp` (towels, amenities, slippers). Rewrite alt. | brand-guardian, ui-designer | Pending |
| D2d | P2 | Categories 05 | "FF&E, pool & outdoor" shows an interior designer with swatches; no pool or outdoor product. | `/poolside.jpg` (pool loungers). Rewrite alt. | brand-guardian, ui-designer | Pending |
| D2e | — | Categories 01, 02, 06, 08, 09 | Verified matching (chef/produce, housekeeping cart, storeroom team, room tablet/access point, uniformed staff). Keep. | — | ui-ux-audit | Pass (no change) |
| D3 | P1 | Solver | Static scroll-driven panel: eight hard-coded lines, no operable control; recorded totals ("Awarded total 19,770.52", "103 checks") presented as if live. A decorative chess-lobby plate (`solver-decision.jpg`) competes with the board. | Interactive solver on recorded-run data (`solver-demo-run`): quantity steppers per line, delivery-period segmented control (demand[period]), budget input, stock minimum per line (`parMin`). Live recompute of line totals at awarded unit prices, plan total, budget status with overage amount, stock-minimum status with reason. No savings claim, no live-engine claim, no "demo" label. Remove the chess plate. | ui-designer, impeccable animate | Pending |
| D4a | P2 | Deck card 1 | `buffet-line.jpg` rendered twice side-by-side (18%/82% crops of one file): visible seam, one photograph masquerading as two. Cards 2–5 have no plate; advancing the deck drops a whole photo row. | Exactly one plate per card, distinct photograph per card, same band height, no seam, no repeat inside a card. | brand-guardian, ui-designer, unslop | Pending |
| D4b | P2 | Cinema plates | `scale(1.07)` is permanent with no entering/hover/scrub state; every photograph ships pre-cropped and still. Touch/keyboard users get no motion at all. | One motion treatment: slow drift/settle on plates (transform only), paused under `prefers-reduced-motion`; hero gets a slow Ken Burns pan. | ui-designer (impeccable animate), ui-ux-audit | Pending |
| D4c | P2 | HOVIN copy column | `hovin-receiving-field.jpg` plate under the HOVIN list duplicates the phone story and competes with the product. | Remove the plate from the copy column. | ui-designer | Pending |
| D5 | P1 | HOVIN at 390px | Conflicting CSS chunks collide: stage `height:480px`, phone scaled 1.1 in a 460px well, later override forces `min-height:620px` well and 280px width, screens `overflow:visible`. The top phone renders out of frame (crop + overflow at 390). | One mobile ruleset: stage `height:auto`, well width `min(280px, calc(100vw - 40px))`, height auto, phone `position:relative; transform:none`, screen `overflow:hidden`, no fixed min-heights. Verify 390 and 320. | ui-designer, ui-ux-audit | Pending |
| D6a | P1 | Hero plate | 396px letterbox band at 900px viewport; a 720px-wide file rendered 1530px wide (2.13× upscale, soft). | Hero plate `hero-clean.jpeg` (1920×1080 native, also the OG image), responsive sizes via next/image, no `unoptimized`. | user measurement, brand-guardian | Pending |
| D6b | P1 | Hero plate | Image offset 50px left of viewport; entrance cropped on the left (narrow right-anchored ground + pointer translate). | Full-bleed ground `inset:0; width:100%`, `object-position:50% 45%`, whole subject in frame. | user measurement | Pending |
| D6c | P1 | Hero headline | H1 sits on an opaque charcoal `.titleStrip` under the image, not on the photograph. | H1 overlaid on the plate's lower third over a charcoal scrim (token colours only); strip background removed. | user measurement, impeccable | Pending |
| D6d | P2 | Hero brand | Second lockup (mark + HOTELS VENDORS + THE MARKET CHANGER) under the nav lockup: logo twice before first scroll, plus hide-nav-mark behaviour. | Delete hero brand block and its hide/show logic. One lockup on the page (nav). | user measurement, designer, brand-guardian | Pending |
| D7 | P3 | Categories | Tile image wells flash blank taupe on fast scroll (lazy images, no load priority). | First row `priority` (or eager) loading; wells keep charcoal ground. | ui-ux-audit | Pending |
| D8 | P3 | Headings | Full-stop rule applied inconsistently across H2s. | Sentence case with full stop on every heading (see copy pass). | ui-designer, copywriting | Pending |
| D9 | P3 | Footer socials | Instagram gradient stroke vs flat Facebook/LinkedIn: uneven weight on black. | Flatten all socials to one Ivory stroke (hover Taupe). | ui-designer | Pending |
| D10 | P3 | Supplier strip | Logos on transparent/white assets sit on dark ground inconsistently (dark artwork disappears, white assets render as bright rectangles). | Seat every tile on one intentional Ivory ground. | ui-designer | Pending |
| D11 | P3 | Deck nav | Dots + click-stack only; no labelled prev/next, no "Card n of 5". | 44px prev/next buttons + "Card n of 5" caption (if present in current deck, verify; fix only if absent). | ui-designer | Pending |

## Copy pass (shown to user before applying)

Rules: professional B2B/fintech English, British spelling, sentence-case headings with a
full stop, no em dashes, no invented claims or numbers, no fee/pricing-model wording, no
demo/sample/status labels, one idea per line, nothing read as a promise the product does
not keep. Proposed lines are tabled in chat before any copy edit is applied; applied lines
are recorded here with their reasons after approval.

## Verification gate

`tsc` clean, tests pass, production build passes, palette guard passes, screenshots at
1440 and 390 of every changed section plus footer at both widths and the HOVIN frame.
Deploy on the standard gate (green build + chromium on main, fresh restorable Neon backup,
typed `APPLY_AFTER_NEON_BACKUP`, named rollback retained).


---

## Addendum 2026-12-09 (second ruleset, items 1-15)

Superseding rules received after the first pass. Decisions taken without stopping:

- Approved photographs only: `hero-entrance.jpg` (hero), `solver-decision.jpg` (solver),
  `buffet-line.jpg` (deck card one), `poolside.jpg` (HOVIN), `lobby-marble.jpg` (where a
  lobby plate is needed). Category tiles additionally use files added to the approved list
  by this pass and reported here: the eleven catalogue product photographs chosen per
  catalogue group from `public/catalog-approved-3k/` (one per group, first by rank),
  read at build time from `data/catalog-3k.json`. `atelier-lobby.jpg` renders nowhere.
- Hero (item 6): the entrance plate is portrait 720x900. It renders at native width
  (never above 720px served), aspect-matched so the whole subject is visible, inside a
  taller stage; the H1 sits over the plate's lower third in Ivory. One lockup (nav).
  The earlier `hero-clean.jpeg` hero placement is superseded; `hero-clean` also leaves
  the category tile it previously occupied.
- Deck (item 1): one `buffet-line.jpg` element on card one only, rendered at no more
  than its native 736px width, centred in the plate band. Cards two to five carry no
  photograph (their screens are the visual); the earlier one-plate-per-card pass is
  superseded by the approved-plates rule ("no other photograph on a brand page").
- Categories (items 3, 10, 11): the nine operating areas are replaced by the eleven
  catalogue groups, exact catalogue names, top subcategories per group, one real
  catalogue product photograph per group. Hero counter "Areas of supply" reads the same
  build-time count (11). No tile file is served wider than its 480px source at the
  380px tile size.
- Solver (item 4): the interactive solver gains five pressable stages (Requirement,
  Stock data, Supplier quotes, Checks, Awarded plan) over the recorded run, plus the
  approved `solver-decision.jpg` plate in the copy column. Quantities, budget and stock
  minimum stay live controls; the plan total is always the sum of the line totals.
  Scroll-stepping is replaced by the stage control (scroll pinning fought the controls).
- Titles (item 12): applied verbatim in English. Arabic lines are kept from the current
  translations where the ruleset supplied English only, except the new cost block and
  solver title, which carry fresh Arabic.
- Page sequence (A-G): hero, What it costs you now (new block, mechanism lines, no
  figures), solver, deck, Why us (integration + workspace under one record heading),
  Evidence (supplier strip + categories under one counted heading), carousels, HOVIN,
  join.
- HOVIN (items 7, 8): `poolside.jpg` returns as the copy-column plate; the 470px content
  floors are removed at both widths so phone content sizes to the frame; the battery
  glyph is removed; purple remains only on the HOVIN wordmark image and app icon
  (buttons, active list state, segment thumb and done markers return to Charcoal/Ivory).
  Store badges, the availability note and the QR block are removed from `/hovin` until
  a store listing exists; "intended" and "example" label copy is rewritten or deleted.
- Palette (item 9): off-palette hex literals in `app/globals.css` are mapped to the six
  values (Ivory, Rich Black, Charcoal, Stone Taupe, Warm Gray, Sage) with Gold reserved
  for the active/hovered nav item. The `--hv-serif` token already resolves to Plus
  Jakarta Sans, so no serif face renders (no type change needed).
- Drawer (item 13): drawer links and search controls are re-inked to Rich Black on the
  Ivory drawer ground; the search input flexes inside its own box.
- Solution pages (item 14): hotels hero becomes contained `lobby-marble.jpg`, suppliers
  hero becomes contained `buffet-line.jpg` (each at native width, neither full-bleed);
  the three "Available today" chips and the "What is not available yet" section are
  removed from both pages (their strings remain in the pages' unused string tables;
  nothing renders them).
