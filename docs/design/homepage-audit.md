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
