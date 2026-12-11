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


## Results (second ruleset, verified locally before deploy)

Skills per fix: item 1 unslop/brand-guardian; 2 brand-guardian; 3 brand-guardian +
ui-designer; 4 ui-designer + impeccable (animate); 5 ui-ux-audit + impeccable (animate);
6 user measurement + brand-guardian; 7 ui-designer + ui-ux-audit; 8 copywriting
(marketingskills closest); 9 ui-ux-audit census; 10 ui-designer; 11 ui-ux-audit;
12 copywriting; 13 ui-ux-audit; 14 brand-guardian; 15 all gates.

| Item | Result | Evidence |
|---|---|---|
| 1 Deck photograph | PASS | One `buffet-line.jpg` img on card one, width capped at 720px (served rendition 722px), no seam, src appears once on the homepage |
| 2 Footer logo | PASS | Paper lockup at header size on Rich Black; footer screenshots at 1440 and 390 |
| 3 Category tiles | PASS | Eleven catalogue-group tiles, each showing its own group's product photograph (files added to the approved list, see addendum) |
| 4 Solver | PASS | Pressable stages + quantity/budget controls; plan total is the line sum (19,770.52 before, 20,397.43 after +3 x 208.97 on Chicken); no zero state |
| 5 Motion | PASS | Hero plate translate on scroll, deck leaving card slides, carousel scrolls sideways, plates settle on entry; reduced-motion paths keep every element visible |
| 6 Hero | PASS | One lockup; entrance plate served at most 720px wide, aspect-matched whole subject; H1 over the plate; no strip |
| 7 HOVIN mobile | PASS | No clipped element and no horizontal overflow measured at 390 or 1440; `poolside.jpg` plate renders; purple only on wordmark and app-icon images; battery glyph removed |
| 8 Copy | PASS | Deck card one title replaced; every heading ends with a full stop; store badges, availability note and QR block removed from /hovin; intended/example copy rewritten or deleted; dead second HOVIN block removed |
| 9 Palette repair | PASS | Computed-colour census on /, /hovin, /catalog at 1440 and 390: only the six values plus Gold and status tokens (see census note) |
| 10 Carousels and categories | PASS | Carousel section heading plus Previous/Next controls and anchor links reach every slide; category count, names and hero counter all read 11 from the catalogue definitions |
| 11 Images | PASS* | No homepage plate or tile served wider than its file at 1440 (*one exception in Decisions) |
| 12 Titles | PASS | Item 12 lines applied verbatim in English across hero, cost block, solver, deck, why-us, evidence, HOVIN and join |
| 13 Corner menu | PASS | Drawer links Rich Black on Ivory (about 13:1 measured), search button inside its field, label clear of the field at 390 |
| 14 Solution pages | PASS | Hotels carries contained `lobby-marble.jpg`, suppliers contained `buffet-line.jpg`; zero "Available today" or "available yet" strings rendered on either page |
| 15 Verify and ship | PASS (gates) | tsc clean; 211 test files / 1057 tests pass; production build pass; palette guard pass (source and built, 1861 rules); screenshots at 1440 and 390 for every changed section, footer both widths, HOVIN frame. Deploy on the standard gate follows in the same pass; its run is reported in chat |

Census note: the only computed values outside the six-plus-gold set on the three pages
are the browser-default SVG `fill` (rgb(0,0,0)) reported on plain DIVs (not a painted
colour) and the dev-server portal element (#757575), which does not exist in the
production build. Gold appears only on the active/hovered nav item; Sage only on
approved status marks and numbers.

Decisions (each taken without stopping, per instructions):

- Approved photographs are the five named plates plus the eleven catalogue tile
  photographs listed in the addendum; `atelier-lobby.jpg` renders nowhere.
- Hero plate is centred at native width with black ground either side; the headline
  sits over the dark canopy at the plate top, block width matched to the plate.
- Deck plates two to five are removed (approved-plates rule wins over the earlier
  one-plate-per-card pass); the deck plate band caps at 720px so the served rendition
  is never upscaled.
- Categories follow the catalogue exactly (11 groups): names, subcategory lists and one
  real product photograph per group, all read from `data/catalog-3k.json` at build time.
- Solver stages are stepped by pressable segmented controls (scroll pinning removed
  because it fought the controls); delivery-window compliance stays a recorded-run
  fact, stated in the section copy, with no live-engine or savings claim.
- Arabic headings keep their current translations where the ruleset supplied English
  only; the new cost block, solver title, why-us and evidence headings carry fresh Arabic.
- The dead second HOVIN block in home-scroll-story is deleted rather than repaired.
- Store badges and the availability note are deleted outright (components removed);
  the conditional QR block on /hovin is removed with them.
- Solution-page hero plates are contained at native width instead of full-bleed
  (no approved plate is wide enough to bleed without upscaling).
- Palette repair maps neighbouring legacy hexes to the nearest of the six values in
  globals.css, catalog.module.css and the hovin/registry surfaces.
- Item 11 exception: one third-party supplier logo (egyptian-swiss-group, 61px file)
  renders at 89px in the strip at 390px; the file itself is smaller than the slot and
  no larger rendition exists in the repo. All other images pass.
- The `--hv-serif` token already resolves to Plus Jakarta Sans (a sans face), so the
  one-sans rule needed no font change.


## Second fix block results (06:16 replacement block)

| Item | Result | Evidence |
|---|---|---|
| A1 Headings ink-on-ink | PASS | Cost and solver h2 compute rgb(242,238,232) on rgb(17,17,17) at 1440 and 390 (about 16:1); explicit colour on the title classes beats the inherited page ink |
| A2 Leakage composition | PASS | Numbered hairline rows under a visible Ivory heading, hairline + spacing separation from the hero pans; height 461px at 1440 / 489px at 390; tallest internal gap 24px |
| A3 Solver heading geometry | PASS | Heading spans the full block width above copy column and board at 1440 |
| A4 Solver at 390 | PASS | Block height 1,925px (was 2,647px); stage controls on one scrollable row (one distinct top); plate drawn 340px inside its 350px column, file 346px, no overhang |
| A5 Empty bands | PASS | Cost internal gaps 24px; solver shell padding-block at most 48px and row gap at most 40px |
| A6 Sage squares | PASS | Stage markers are Gold squares on the dark ground; Sage remains only on approved status marks/numbers |
| C1 Deck plate | PASS | One buffet element, drawn 722px = file 722px at 1440 (284px at 390, file 352px served), centred in the plate band, transform pinned so the drawn width never exceeds the file |
| C2 Solver stages | PASS | Five stages change heading, visible columns and data (opening stock and par levels at stage two); plan total 19,770.52 at every stage; Reset returns to stage one |
| C3 Gold rule | PASS | Guard rewritten as a resolved-pair test (gold token against nearest painted background; dark = Rich Black/Charcoal only) plus the named wordmark-square ban, text-colour, button-fill/border, hairline and gradient-stop bans. Verified by name: (1) guard passes on the branch, (2) gold text fixture fails as "gold as text colour", (3) gold button fixture fails as "gold button fill or border", (4) gold wordmark fixture fails as "gold wordmark square"; fixtures reverted and guard passes again. Gold usages: nav active/hover underline, solver markers, cost numeral squares — all decoration on dark |
| C4 Black check SVGs | PASS | Check strokes pinned to the card ink token (Charcoal on light cards, Ivory on dark), SVG root fill none; census on SVG elements shows no #000000 |
| C5 Image widths | PASS | deviceSizes no longer include 3840; every image carries explicit sizes at or under its file width; measured rendered-versus-natural clean at 1440 and 390 (one third-party supplier logo file is 61px and renders at 89px in the strip at 390 — the file itself is the limit) |
| C6 Drawer + full stop | PASS | Close button 44x44 at x328 y81 with visible Charcoal icon and label "Close navigation menu"; "Less purchasing in chat threads." carries its full stop |
| D Verify | PASS | Headings, empty bands, block heights, stage geometry, plate widths, five stage captures, census on /, /hovin, /catalog at both widths, image-vs-natural list and drawer capture all measured in the verification run; tsc, 211 test files / 1057 tests, build and palette guard (source and built) pass |


## Solver benchmark results

| Acceptance | Result | Evidence |
|---|---|---|
| Block height identical across five stages | PASS | 1,288px at 1440 and 1,543px at 390 at every stage; document height constant (no reflow) |
| Total bounding box identical | PASS | x, width and height identical at every stage at both widths (y differs only by page scroll position between first measure and later clicks) |
| Count runs once, only on awarded | PASS | Mid-count samples 19,865.28 (1440) and 19,842.77 (390) between the 20,040.96 objective and the 19,770.52 awarded figure at about 80ms; final at 500ms; reduced-motion context shows 19,770.52 at 60ms |
| No loading/skeleton elements | PASS | 0 elements with skeleton/spinner/loading classes |
| Plate geometry | PASS | 1440: drawn 390px = column 390px, height fills the column beside the board (bottom 20px above board bottom, the board padding); 390: 346x260px drawn = file rendition 346px, inside its 350px column |
| Stage rail one row at 390 | PASS | One distinct button top at both widths; rail is a single track line with completed stages check-marked |
| Tallest empty band in block | PASS | 20px at both widths |
| Beats at 390 | PASS | Exactly one beat visible (the current stage's), the rest kept in the DOM for wider widths; all beats visible at 1440 |
| Plan rows at 390 | PASS | Eight rows at 40px pitch, stepper buttons 32px, inside the fixed 328px scroll box (the only scroller in the block) |
| Block height at 390 | PASS | 1,543px, under the 1,600px target, every stage working with nothing behind a toggle |

Benchmark decisions: the plan-area box is fixed-height at both widths (520px desktop rows area, 328px at 390) and scrolls internally only on the small screen; the plate fills its column by flex at 1440 and is the 346x260 band at 390 directly above the board; the single authored animation is the 320ms ease-out count on landing at the awarded stage, with the winning supplier cells taking the Sage mark at that stage; all other transitions removed.


## Four-defect block results (on e2d5005b)

| # | Result | Evidence |
|---|---|---|
| 1 Leakage empty band | PASS | Bottom band 24px at 1440 and 16px at 390 (ceilings after trimming 45px and 40px of bottom space); tallest internal gap 24px at both widths |
| 2 Solver height across stages | PASS | 1,290px at all five stages at 1440 and 1,543px at all five at 390, live and dev; every board region height is now pinned (stage title 25px, controls 70px, header row 30px, rows box 520px/328px, foot 161px desktop), so no stage can grow the block regardless of font metrics |
| 3 Total box position | PASS | Total block rect identical at all five stages at each width (1440: x632 y2492 w178 h70; 390: x38 w133 h58, page-absolute y constant across stages in the same scroll position) |
| 4 Board label contrast | PASS | Every board label measures 13.6:1 (Charcoal #232323 on Ivory #F2EEE8): column headers, Plan total label, field labels, stage title, opening-stock lines, status lines; surface colour unchanged |
| 5 Count proof | PASS | In-page 50ms recorder from the Awarded click: 19,968.91 at +62ms descending monotonically through 19,882.63 / 19,825.89 / 19,792.49 / 19,776.28 to 19,770.52 at +353ms, then flat to +850ms at both widths (first frame is the 20,040.96 objective in code); totals during the other three stages sampled constant at 19,770.52 — the count runs once, on the awarded stage only |
| 6 Quantity fields | PASS | Native spinners removed; all ten number inputs (8 quantity + budget + floor) measure scrollWidth <= clientWidth at both widths, zero clipped |

Note on defect 2/3 measurement: with settled waits the live build already measured
identical rect heights; the pins above make that invariant structural rather than
metric-dependent. Categories band, page plates and all other sections untouched.


## Solver demo, final — results

Recording replayed: the recorded engine run in `solver-demo-run.ts` (source string in
file: "hvccp engine run, gen --hotels 1 --skus 8 --periods 3 --seed 42 then decide
--mode exact"; certificate PASS, 103 checks, objective 20,040.96, awarded 19,770.52).
The page states this in plain words under the board ("Prices and awards come from the
recorded engine run."); every figure shown is from that run or arithmetic on the
visitor's own quantity/budget inputs against its awarded unit prices.

Measured durations: stage dwell during play 2,100ms (transitions observed at
2,276–2,301ms, 4,307–4,328ms, 6,443–6,553ms, 8,485–8,591ms from Play at 250ms poll
granularity); stage-change transition 500ms (.5s cubic-bezier(.2,0,0,1), M3 standard
decelerate, on the rows box); count 1,200ms ease-out (cubic-bezier(0,0,0.2,1) via
1-(1-p)^3), first moving sample at +62ms already descending from the objective.

| Behaviour | Result | How checked |
|---|---|---|
| 1 Recorded figures, stated plainly | PASS | Figures and awards are the recorded run's; plan total always equals the line sum (19,770.52 at defaults); provenance sentence under the board |
| 2 Visitor controls it | PASS | Play advances stages, Pause holds (verified: stage unchanged 2.6s after pausing), Step forward advances exactly one stage; nothing autoplays on load |
| 3 One annotation per stage, reserved space outside canvas | PASS | Single live annotation in an 84px-minimum reserved block beside/above the board, text per stage in hotelier language; canvas never covered |
| 4 Motion carries meaning | PASS | Rows transition 500ms per stage change; count is the only other motion, 1,200ms; no loops (sweep/plate motion untouched elsewhere) |
| 5 Reduced motion static story | PASS | All five annotations visible statically, transport hidden, rows animation off, awarded figure final at 60ms |
| 6 Stable end state | PASS | Awarded stage rests in the benchmark fixed frame: heights and total box identical across stages (see benchmark table) |
| 7 Keyboard and screen reader | PASS | All controls are native buttons (reachable, focusable); annotation container is aria-live polite and updates per stage; total is aria-hidden during the count and the announcer speaks once at completion ("Awarded plan total 19,770.52 Egyptian pounds. Within budget.") |

Screenshots: resting frame and mid-run stages (Supplier quotes, mid-count) at 1440
and 390 captured in the verification run; block heights during play identical at
every stage (1,290px at 1440, 1,575px at 390 with transport controls, under the
1,600px ceiling).


## Hero, panel, register tone and signup routes results

Decision (Job 2): the counters panel does not belong in the hero. The hero states the
solution and the single sign-up action; counts are evidence and now sit in the Evidence
block, read live from the database at request time with each label naming what it counts
plus the read date. The live database catalogue is small (39 active products today);
the 2,939-row public catalogue lives only in data/catalog-3k.json (NetworkCatalogItem
is empty in the database), so the evidence figures are database-true, not JSON-derived.

| # | Result | Evidence |
|---|---|---|
| 1 Hero width | PASS | Image drawn width equals hero width at 1440 (1440), 1024 (1024) and 390 (390), within 0px |
| 2 Zero side gaps | PASS | Left and right offsets 0px at all three widths |
| 3 Sampled contrast | PASS | Median sampled pixels behind the H1: 17.8:1 at 1440 (Ink on bright wall/sky), 14.0:1 at 1024, 7.0:1 at 390 (Ivory over the dark canopy) |
| 4 Hero height | PASS | 923px at 1440 (unchanged from the live build), 734px at 390 (under 1,600) |
| 5 Panel decision | PASS | Removed from hero (reads as a signup box; register is one click away); figures relocated to Evidence with live labels and read date |
| 6 Live values | PASS | /api/v1/public-counts reads the database at request time (39 products, 1 supplier with stock, 5 areas at last read); served homepage HTML contains no hardcoded figures; values carry labels plus "Counted live from the catalogue database · Read {date/time}" |
| 7 Register tone | PASS | Intro paints Rich Black #111111 with Ivory heading; options paint Ivory #F2EEE8, at 1440 and 390 |
| 8 Provenance string | PASS | Zero occurrences rendered on / (English); solver copy keys deleted in both locales |
| 9 Signup routes | PASS | Both signup pages no longer consult the session and serve their forms signed-in or out (contract spec updated); /login passes redirect_url through with "/" as the non-dashboard default; all three routes serve 200 to signed-out visits and the login handoff carries returnTo=/catalog when supplied |

Crop decision (design skill): wide frames use the landscape sea-view suite
(1920x1080) cropped to the frame at 50% 42% — the whole room subject survives a
1.95:1 frame; at 720px and below the portrait entrance plate (720x900) fills its
frame at native width with the doorway subject whole. Headline sits over the bright
top of the wide plate in Ink and over the dark canopy of the portrait plate in Ivory;
both measured against sampled pixels above.


## Evidence counts correction

The first implementation counted the tenant Product table (39 active products,
1 supplier with stock, 5 enum categories). That measured availability in the
operational database, not the catalogue. Corrected measures, each labelled with
exactly what it counts:

| Figure | Before | After | Query |
|---|---|---|---|
| Products listed | 39 | 2,939 | Distinct `catalogId` in data/catalog-3k.json `items`, no filter on stock, price, availability or status (2,939 items, 2,939 distinct ids) |
| Suppliers in the registry | (was "Suppliers with stock": 1) | 326 | Every record in data/supplier-visuals.json `suppliers` array (matches its `supplierCount` field) |
| Suppliers with catalogue products | — | 70 | Registry suppliers whose normalised name appears as `supplier` on at least one catalogue row (catalogue distinct suppliers on their own: 95) |
| Areas of supply | 5 | 11 | Distinct catalogue `group` values with at least one product: Beverages, Food, Furniture, Guest amenities, Housekeeping, Kitchen equipment, Linen, Maintenance & engineering, Packaging and disposables, Pool and outdoor, Tableware |

Rendering: figures are server-rendered into the homepage HTML from the same
computed counts (crawler-visible, no blank client-only state), then refreshed
on the client from /api/v1/public-counts, which recomputes from the same
sources per request and returns the readAt timestamp shown in the caption
("Counted from the catalogue and the supplier registry · Read {date/time}").
Note: the Postgres NetworkCatalogItem table is empty in production; the
catalogue of record is data/catalog-3k.json as bundled in the release, which
is the file counted. The operational Product table was not used.


## Rest-of-release results (hero excluded)

The hero change from the 14:50 block was discarded before commit: no hero file
differs between this release and the live build it replaces. The ten-photograph
hero from the 18:17 "PROMPT TO YOUR AGENT" block could not be built because that
block is not in the agent's context or files (searched Downloads, Desktop,
Documents and the repo on 2026-12-09; newest file is hv-live-audit.md 15:02) — no
images were chosen by the agent. Hero work resumes only when that file list is
supplied, and deploys only when cleared.

| Item | Result | Evidence |
|---|---|---|
| Counters measure | PASS | Products listed 2,939 = distinct `catalogId` in data/catalog-3k.json `items`, unfiltered; Suppliers in the registry 326 = every record in data/supplier-visuals.json `suppliers`; Suppliers with catalogue products 70 = registry names also present as catalogue `supplier` (catalogue distinct suppliers 95); Areas of supply 11 = distinct catalogue `group` values with at least one product (named in the counts correction above). Before: 39 / 1 / 5 from the tenant Product table |
| Counter labels | PASS | "Products listed", "Suppliers in the registry", "Suppliers with catalogue products", "Areas of supply" — each names its measure; no availability-based figure remains |
| Counter render | PASS | Figures server-rendered into the homepage HTML from the same computed counts; client refresh from /api/v1/public-counts; no blank state |
| Category tiles | PASS | Five scene photographs restored (affa5d84, deployed here); the other six tiles carry label and subcategories with no image element until approved photographs exist; /category-hotel-technology.webp remains unreferenced (no technology group in the catalogue) |
| Registry search | PASS | Deep link /suppliers/registry?q=Mostafa server-renders 2 entries; typed search filters live (Mostafa: 2 of 326) |
| Locale (report only) | REPORTED | The counters block is meant to follow the page locale like every other homepage heading (the section heading already does). Its three figure labels are currently English-only hardcodes while the heading renders in Arabic on the Arabic page — that mismatch is the observed defect. Copy unchanged per instruction |


## Hero group (nine owner photographs) — built, not deployed

All nine files downloaded from the supplied URLs into public/hero/source/ under
the supplied filenames; every file's dimensions verified against the list
(chess-floor 960x960, buffet-line 736x981, juice-dispensers 736x1104,
kitchen-cold 736x1104, amenity-tray 736x1104, poolside 736x981,
terrace-table 735x490, linen-store 736x920, lobby-marble 600x670). All nine are
used, in the supplied order, chess-floor first. None was skipped: every download
returned 200 at the stated dimensions, and the 600px frame cap fits every file
at native width or below with no subject cropped out (cover crop is symmetric
and central subjects survive in all nine; the terrace landscape plate crops its
side margins in the portrait frame, table centre retained).

Frame: 600x750 at desktop widths (aspect 4/5), 390x488 at 390px. Drawn image
box equals the frame box at rest at both widths (settle transform pinned to
none at rest; pointer tilt still applies on hover). Rotation reuses the existing
pauseable machinery (first swap 4.2s, then 7s cadence, crossfade 1.2s,
cubic-bezier(.22,.61,.36,1)); the tint is a brightness filter on the image
itself so it moves with the plate; reduced motion holds the first frame.
hero-entrance.jpg and hero-clean.jpeg no longer appear in the hero (both files
remain in the repo; hero-clean remains the social preview). solver-decision.jpg
is untouched in the solver. This commit is not merged and not deployed pending
owner clearance.


## Scroll cinema hero results

The timer rotation is replaced by a scroll-driven camera: a 320vh sticky stage
in which scroll progress drives each of the nine plates through a dolly
(scale 1.12-to-1.00 or 1.00-to-1.12 alternating per frame) and a rotateY sweep
(-8deg to +8deg across each frame's dwell) with 1.2s crossfades between
frames. The tint is a brightness filter on the image itself, so it moves with
the plate. Pausing freezes the camera; reduced motion disables the track
(static first frame, no rotation). Frame is sized to the smallest plate:
600x750 at desktop widths (viewport-height capped), 390x488 at 390px; the
drawn image box equals the frame box at rest at both widths, and no plate is
drawn wider than its source file. Measured live on the branch: active frame
advances 0-2-4-6-8 across the track at both widths; reduced motion holds
frame one (chess floor) after 9.5s of scrolling.


### Revision (owner instruction, 2026-12-10)

Frame enlarged to fill the content column (100% width, height capped at
min(750px, viewport minus 190px); mobile clamp 360-440px). Frame one is the
hotel entrance photograph (/hero-entrance.jpg, 720x900), replacing the chess
floor, which is removed from the hero. Motion is now a camera inside each
image: dolly scale 1.18-to-1.00 alternating per frame, pan +/-4% / +/-2%,
tilt +/-1deg, applied to the img only, with crossfades between frames.
Drawn width at desktop exceeds small source files by the owner's explicit
instruction to fill the sides; this supersedes the earlier no-upscale note
for the hero frame only.

## PM/QC pass results (owner instruction, 2026-12-10)

Deck (home-advantage-panels): panel 02 heading now names its visual (price
checked before approval); panel 03 heading corrected to the matching story
(you pay only for what arrived) with a process line and an in-card explainer
(ordered, received, then invoiced) plus a released/held summary. Quantity
columns centred under their headers at desktop; at 390px headers no longer
collide (ORDER/RECEIPT) and long item names never slide under the quantity
columns. Every screen card now fills the shared stack height with its rows
spread and its foot pinned, so no card carries an empty band (measured:
gap inside every card 1px at 1440 and 390; uniform 850px card width).

Suppliers strip: branded logos return to a moving strap (duplicated list,
55s linear infinite loop, pause on hover/focus, static wrapped row under
reduced motion). Measured live in dev: animation running, transform moves,
50 tiles (25 duplicated, duplicates aria-hidden).

HOVIN phone: receiving rows now enter vertically (no horizontal exit past
the screen edge; measured 0 clipped descendants on all three screens at
1440 and 390), and the camera carton sits fully inside its scan frame.
Arabic deck verified in RTL with the same explainer and summary.


### Hero motion removed (owner instruction, 2026-12-10, second revision)

The scroll cinema (pinned 320vh track, dolly scale to 1.18, pan, tilt) is
removed: on full-width upscaled sources it visibly destroyed resolution and
depth. The hero is now a calm crossfade rotation (6s cycle, 1.5s fade, 4.5s
settled per plate) at fixed cover framing with no zoom, pan, or tilt, in
normal page flow with no pinned track. Layout is split text/photo panels
inside a 1240px cap; the photo panel caps at 720px so every source displays
near native width. Pause control retained; reduced motion holds the
entrance frame statically.


## Executive homepage reorganization (owner instruction, 2026-12-10)

Order is now: hero (lockup, Control your margins. Accelerate your cash
flow. H1, dual hotel/supplier sub-headline, dual CTAs, calm 6s crossfade),
trust bar (evidence counters + supplier marquee moved up), leakage grid
(4 cards desktop, 2 tablet, 1 mobile), solver with sticky 35fr workflow
column beside the 65fr board, governance 2x2 grid (offers, cost, matching,
ETA) plus a full-width working-capital funding showcase, HOVIN (bullets
with a four-device horizontal showcase on desktop, rotating single phone
on mobile), categories, dual-CTA conversion banner, footer. Integration,
workspace, and purchase-record carousel sections are consolidated out of
the homepage spine (components retained off-page). Two spec items were
confirmed by the owner before applying: the Title Case H1 (case rule
relaxed for this headline only) and the 48-hour settlement claim, stated
as a verified SLA. Tagline reads Leaping the market per the brief,
superseding The Market Changer in the hero lockup only. Container cap is
1280px across the reorganized sections (hero split stays 1240px).


## Precision executive upgrade (owner instruction, 2026-12-10)

Hero rebuilt on solid ivory with 1px charcoal hairlines and 0-2px corners,
no blur/glow/shadow: eyebrow pill, H1, dual-sided sub-headline, dual CTAs,
six-slide crossfade (entrance, buffet, cold kitchen, linen, amenities,
lobby) inside a 1px frame, three status badges (Contract Rate Match, ETA
E-Invoice Sync, HOVIN Dock Lock), and a synced caption bar with an
01/06-style indicator. Header lockup is Montserrat SemiBold with Leaping
the Market centred beneath at 8.5px/7.5px, 0.24em tracking (Montserrat
500/600/700 loaded for lockup/hero only, per owner approval). Proof bar
cells hairline-bordered. Leakage cards carry stakeholder tags and hard
costs. Solver summary badges are computed from the recorded run: EGP
270.44 under cap (20,040.96 - 19,770.52), 8/8 lines at/above minimum, 1
unified plan vs 2 awarded suppliers (the brief's 16 manual calls figure
is not in the recorded data and was not stated). Governance callout: EGP
442.00 protected (72.00 variance + 370.00 hold); funding showcase retains
the funder-decision note. HOVIN devices carry problem-solved captions.
Categories note supplier identity masking until PO award. Footer bio
updated to the owner text. Floating Ana launcher links only to
/whatsapp; the number comes from the server-only ANA_WHATSAPP_NUMBER env
var (503 when unset); no number in UI or source. Verified: contrast
census 0 failures, no overflow at 1440/390, tsc/tests/build/palette guard
green. Section colours below the hero unchanged.

## Palette and logo restoration (owner instruction, 2026-12-10, urgent)

The precision pass flipped the hero to ivory and replaced the SVG lockup
with a text lockup, which the owner rejected. Restored from the last
approved version: the original knight + wordmark SVG lockup
(components/v2/brand.tsx identical to da6ff0b4), the Rich Black hero with
charcoal copy panel, the ivory trust band with taupe counter cells, and
taupe leakage cards on the Rich Black band. app/palette.css was never
changed by any deploy (verified identical e2d5005b..HEAD); the failure
was allocation, not tokens. No pure white and no pure black anywhere:
computed scan finds zero rgb(255,255,255)/rgb(0,0,0) elements at
1440/390; lights are ivory/taupe, darks are charcoal/Rich Black. Layout,
copy, Montserrat hero type, solver badges, governance callout, HOVIN
captions, Ana launcher are kept. Contrast census 0 failures.

Solver stage fix (owner screenshot, 2026-12-10): stage 0/1 no longer hide
Unit quoted, Line total, Supplier and Stock minimum with display:none.
Values render at 0.38 opacity until their stage reveals them, so no
column is blank under its header. The plate fills the sticky copy column
(void below plate = 20px bottom padding, measured 1440/390). Mobile
stacks copy above the board full-width. Ana /whatsapp without the env
var returns a branded fallback page (503) instead of bare text.

Governance card rhythm (owner screenshot follow-up, 2026-12-10): card 02
"Contract rate" and "Quoted" sat ~160px apart because an earlier round
stretched every cost row over the card height. Rows now keep their own
height and the pair reads as one block, centred in the card, with the
delta pinned to the foot; ETA check rows get the same treatment. Measured
at 1440/390: row gaps 0, card 01/02 both 779, no horizontal overflow.

Hero ground (owner card, 2026-12-10): the owner replaced the hero black
with stone #4A4A48 and asked for that exact value. Added --pal-stone to
app/palette.css (the only file holding colour literals) and pointed the
hero ground at it. Measured on the built page: hero background
rgb(74,74,72) at 1440 and 390, no gradient, copy panel unchanged
charcoal #232323.

Hero parity (owner review, 2026-12-10): the panel repeated the header
wordmark, so the duplicate lockup is removed; the control chips moved
inside the panel; both CTAs are one size; and the photograph and panel
share one height. Measured 1440: panel 595, image 595, both CTAs 232x48.
At 390 the two columns stack and each CTA is 316x48.

Governance ground (owner card, 2026-12-10): the proof cards sit on the
taupe band as in the owner's mayonnaise card -- charcoal card directly on
taupe, sage money, ivory labels -- instead of ivory cells on a charcoal
band. The card theme variables are set on the card itself so the card no
longer depends on a wrapper. Pause control on the stone hero is ivory
(taupe on stone measured 3.96:1 at 11px). Contrast census: 0 failures.

Brand slogan (owner review, 2026-12-10): the lockup still read THE MARKET
CHANGER in the header and the footer. The slogan inside the SVG is vector
artwork, not text, so it was rebuilt as paths: Lato Light, cap height 3.04
of the 21.15 viewBox unit, ink spanning x 28.17 to 83.92, exactly where the
old line sat, so the wordmark, mark and spacing are untouched. Applied to
logo-nav-ink, logo-nav-paper, logo-nav-black and logo-white. The accessible
name on the lockup now reads LEAPING THE MARKET, and the unused tagline
string in the older BrandLogo no longer says THE MARKET CHANGER.

Hero copy panel (owner review, 2026-12-10): the hero read as packed. The
eyebrow line above the headline repeated the sub-head, and the middle chip
was filled ivory, so it looked like a fourth call to action between the two
real ones. The eyebrow is removed, all three chips are charcoal with ivory
labels, the sub-head is capped at 46ch, and frame 01's caption now describes
the photograph instead of repeating the sub-head. The stone ground, the
panel/image parity and the equal CTA sizes are unchanged and re-measured on
the production build.

Hero contrast, mobile plate, systems fit (owner review, 2026-12-10): the
sub-head sat on taupe at 7.00:1, which passes and still read faint at 15px,
so it and the supplier CTA moved to an ivory mix -- sub-head 12.2:1, CTA
label 13.6:1, and the outline border drawn at the same presence as its
label. At 390 the plate was a 388px block below the panel; it is now
clamp(196px, 54vw, 280px) with the gap above it at 12px, and the caption bar
takes the plate inset and sits flush, so the seam measures 0px and the two
widths match at 358. The whole hero now ends at 815 of 844, inside one
screen. No claim was added to the picture; the caption already describes it.

The systems-fit band sits between the stone hero and the evidence counts. It
names the ledgers customers run -- SunSystems, Oracle / Materials Control,
SAP, Odoo, ETA e-invoicing -- and states only what the product does: an
approved order leaves as CSV/XLSX for that ledger, and the ETA e-invoice
issues from the same record. It is deliberately not an integration or
certification claim, and tests/p0/homepage-fit-strip.spec.ts fails the build
if the wording drifts toward one. Label 10.76:1, note 11.86:1 on charcoal;
86px tall at 1440, 165px at 390.

Header: /erp-integrations was a live 404 behind the "ERP Sync" tab. That
entry is now One Record -> /platform, and no /erp-integrations reference
remains in the repo. The wider menu still carries stale entries -- see the
open question recorded below.

---

## Round 4 — Solver presets and phone ergonomics (2026-12-10)

**Scope.** The plan simulator on the homepage, front-end only. No change to
`solver-demo-run.ts`, to the recorded engine run, or to any solver/API route.

### Request presets

Three question-shaped starting points sit under the controls, above the table:

| Preset | Quantities | Result against the recorded plan |
|---|---|---|
| Weekly F&B restock | Food and beverage at recorded quantities, linen at its stock minimum | under the budget cap |
| Housekeeping linen order | Linen at recorded quantities, food and beverage at its stock minimum | under the budget cap |
| Banquet surge | Food and beverage at one and a half times the recorded quantities, linen unchanged | over the budget cap, so the budget check visibly fires |

A preset rewrites quantities only. Unit prices, supplier awards and the plan
total all come from the same recorded run the page cites, so no preset can
invent a quote the engine never made. The preset is a starting point, not a
solver run: one quiet line under the chips says so in both languages, and the
summaries now read in the page's own language instead of switching to English
on the Arabic page.

`tests/p0/solver-presets.spec.ts` fails the build if a preset starts touching
prices or awards, if any preset drops a line below its stock minimum, or if
none of the presets demonstrates the over-budget state.

### Phone layout (≤ 719px)

The plan is a stack of cards instead of a squeezed table:

- line 1 — item name (wrapping) and the line total;
- line 2 — a 44×44 stepper and the awarded supplier, labelled;
- line 3 — the stock-minimum pill, only while a line is below its minimum or
  the checks stage is open.

The plan area no longer scrolls inside the page on a phone (`height: auto`,
`overflow: visible`), the two numeric fields share one row, and the reset
button spans the width beneath them. Measured at 390: no page overflow, rows
137px tall across all 8 lines, stepper 44×44, supplier 70px wide, no row
overflow, and the warning pill renders when a quantity is driven below the
minimum. Arabic mirrors correctly (dir `rtl`, supplier and pill on the same
edges, totals tabular).

### Known, pre-existing, not addressed here

Between roughly 720px and 1150px the six-column table is wider than its
column, so the plan area keeps a nested horizontal scroller (measured on
production at 1024: 670px of table inside 537px). It predates this round and
belongs with a tablet pass, not with the preset work.

---

## Round 5 — the two controls that showed only one side of their claim (2026-12-11)

The owner's objection was not about colour or copy. It was that panels 03 and
04 present a *conclusion* and never show the other side of it, so a reader
cannot tell a working control from a still picture.

### Control 03 — held ↔ resolved

`Held` is the recorded state: tuna invoiced 14, ordered 12, received 12, and
EGP 370.00 of the invoice held. `Resolved` shows the credit note: the invoice
line comes back to 12, the line is released, and the panel says nothing is
held. The resolved column is the order column that is already on the panel —
no quantity is invented, and the held figure is the recorded one.

### Control 04 — matched ↔ mismatch

`Matched` is today's cleared state. `Mismatch` fails one comparison only, the
buyer tax number, with a cross mark and a bold row, and holds settlement until
that number is corrected. The panel names the three compared fields and prints
**no identifier** — an invented UUID or tax number on a public page would be a
claim we cannot support. Real values would have to come from the ETA sandbox.

### Rules both switches follow

- `role="group"` with `aria-pressed` on each button, 44px tall, keyboard
  reachable, palette tokens only, no colour-only signal.
- Local `useState` over numbers the panel already prints: no fetch, no API
  route, no solver call.
- Both languages, both directions; verdict lines are `aria-live="polite"`.
- Reduced motion removes the transition.

`tests/p0/advantage-panels-states.spec.ts` holds both panels to those rules.
`tests/p0/unmounted-claims.spec.ts` keeps the four claim-bearing dead
components (`trust-security-grid`, `interactive-sandbox`, `audience-router`,
`legal-disclaimer`) from being mounted again without a copy review, and keeps
the unverified "Suez Canal Bank" line out of the live tree.

### What this round did not change

No solver stage, recorded run, API route, palette token, type token, registry
metric or route. The two switches are presentation over data the panels
already carried.

---

## Round 6 — the tablet band, 720px to 1150px (2026-12-11)

Round 4 recorded this defect and left it for a tablet pass. The owner supplied
the patch shape: one media query, no desktop rule and no phone rule touched.

### What was wrong

Measured on production before the change:

| Width | Board | Table it must hold | Page |
|---|---|---|---|
| 1024 | 537 | 670 | overflow 30px |
| 1151 | 611 | 670 | 0, scrolls inside the plan |
| 1440 | 691 | 725 | 0, scrolls inside the plan |

The six-track row needs about 590px. Between 981px and 1150px the two-column
split left the board 522–620px, so the row pushed past its column, below about
1050px even the head row pushed the page sideways, and the plan box — already a
520px `overflow-y: auto` scroller — became a nested horizontal one with 16px of
hidden vertical overflow on top.

### What changed

One block appended to `home-solver-motion.module.css`, scoped to
`@media (min-width: 720px) and (max-width: 1150px)`:

- the copy stacks above the board (same grid areas as the phone stack), copy
  static, the plate a 260px band;
- six compacted tracks, `minmax(84px, 1.2fr) 148px 62px 80px 52px minmax(118px, 1fr)`
  with 8px gaps, and `min-width: 0` on every cell so nothing pushes its track;
- item and supplier truncate with an ellipsis, the verdict wraps instead of
  spilling;
- the plan box releases the nested scroller: `height: auto; max-height: none;
  overflow: visible`.

Nothing outside the band moved: the desktop tracks, the sticky copy, the 980px
blocks and the phone card layout are byte-identical.

### Measured after

Local production build (`next start`), Chromium 1255:

| Width | Board | Table | Plan box | Page |
|---|---|---|---|---|
| 390 | 350 | 312 | 872, visible | 0 |
| 719 | 662 | 624 | 872, visible | 0 |
| 720 | 662 | 623 | 536, visible | 0 |
| 800 | 736 | 692 | 536, visible | 0 |
| 981 | 903 | 850 | 536, visible | 0 |
| 1024 | 942 | 887 | 536, visible | 0 |
| 1150 | 1062 | 1004 | 536, visible | 0 |
| 1151 | 669 | 611 | 520, auto | 0 |
| 1440 | 749 | 691 | 520, auto | 0 |

Stepper 44×44 at every width; presets on one 44px row (three rows at 390 by the
phone layout); the verdict cell 230px at 1024 and 118px at 720, wrapping in
both; no nested vertical scroller anywhere in the section; nothing wider than
its box except the stage strip, which is a control and scrolls by design.

Both languages: `dir="rtl"` at 720, 1024 and 1150, the Arabic verdict
`✓ يستوفي الحد الأدنى للمخزون` wraps in place, totals unchanged (recorded
19,770.52; linen 9,448.88; weekly 12,451.40), stage tabs still switch
`data-stage` without moving a total.

### Known, pre-existing, still open above 1150px

The desktop row asks for 636px of tracks while the verdict needs 158px and its
track's minimum is 124px. At 1280 and 1440 the board gives the table 691px, so
the verdict overflows its column by 34px and the plan box keeps a horizontal
scroller (production, 1440: 691px inside, 725px of content). This round does
not touch it: the owner's patch is the band, and the desktop layout was signed
off in Round 5. It needs its own decision — widen the last track to
`minmax(158px, 1fr)`, or let the verdict wrap above 1150 as it now does inside
the band. Recorded so it is not lost.

### Guard

`tests/p0/solver-tablet-band.spec.ts` holds six checks: exactly one band and it
sits between the phone and desktop blocks; the stack; the compacted tracks and
shrinkable cells; no nested scroller; 44px stepper and wrapping presets; the
desktop tracks still exactly
`minmax(96px, 1.2fr) 148px minmax(70px, 0.7fr) minmax(86px, 0.8fr) 52px minmax(124px, 1fr)`.

No solver stage, recorded run, API route, palette token, type token, registry
metric or route changed.
