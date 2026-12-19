# Homepage Design Audit — 2026-12-15

**Status:** Audit only. No UI code changed. Not deployed.
**Repo:** `/Users/Moatazi/hotels-vendors-new` @ `446b16a7` (pre-existing staged change `lib/marketplace/product-images.ts` left untouched).
**Route audited:** `http://localhost:3000/` (local dev, canonical repo).
**Viewports:** 1440 × 900 and 390 × 844, fresh headless Chromium (Playwright with installed Chrome).
**Router:** `.opencode/skills/hv-harness-router/SKILL.md` — Stage 1 SCAN + Stage 2 DETECT/ALIGN + Stage 3 PLAN. Stage 4/5 not started.

---

## 1. Skills routing — every point aligned to installed skills

Installed repo skills verified present:

- `.opencode/skills/hv-harness-router/SKILL.md` — router and lock table
- `.opencode/skills/code-auditor/SKILL.md` — code + rendered defect evidence
- `.opencode/skills/frontend-design/SKILL.md` — visual direction, hierarchy, anti-template
- `.opencode/skills/dzhng-loop/find-state-machines/SKILL.md` — interaction lifecycles and exits
- `.opencode/skills/dzhng-loop/write-spec/SKILL.md` — slice plan
- `.opencode/skills/dzhng-loop/implement-spec/SKILL.md` — implementation passes
- `.opencode/skills/dzhng-loop/review/SKILL.md` — shape / diff / docs closeout
- `.opencode/skills/market-researcher/SKILL.md` — claim and market-alignment rules
- `.agents/skills/hv-visual-design-system/SKILL.md` — HotelsVendors visual system + responsive checks
- Global installed: `/Users/Moatazi/.agents/skills/impeccable/SKILL.md`, `/Users/Moatazi/.agents/skills/ui-ux-pro-max/SKILL.md`

| Point raised | Routed expert skill(s) | Job |
|---|---|---|
| Router for all points | `hv-harness-router` | scan → align → plan → implement → test; no auto-deploy |
| 1 — menu primitive blocks, noisy header search, header not matching dark hero, glass header | `frontend-design`, `hv-visual-design-system`, `implement-spec`, `review` | drawer interaction/state design, header glass treatment, remove clutter |
| 2 — hero white overlays/boxes/pans too noisy, invisible subtitles, lost marketing hook | `frontend-design`, `code-auditor`, `hv-visual-design-system` | hierarchy reduction, contrast measurement, single hook |
| 3 — HOVIN narrow screen inside phone, shape/alignment, black background rejected, replace image, too dark | `frontend-design`, `hv-visual-design-system`, `find-state-machines`, `review` | phone screen geometry, palette re-band, image choice, state table |
| 4 — section after HOVIN has no boundary, colours/titles messed up, Framer Motion not applied | `code-auditor`, `frontend-design`, `implement-spec`, `review` | boundary/band design, type unification, motion audit |
| Cost-now placed like a newcomer, 4 boxes shown at once; needs explanatory title + scroll flip slides | `frontend-design`, `find-state-machines`, `impeccable` (animate playbook), `review` | narrative lead-in, scroll-driven sequence, reduced-motion fallback |
| Solver overlapping text in title area; no interactive design | `find-state-machines`, `frontend-design`, `implement-spec`, `review` | lifecycle table, fix clipping/overlap, design interactive instrument |
| Orbital supplies categories on black background rejected; colours wrong | `hv-visual-design-system`, `frontend-design`, `review` | re-band to approved palette, remove heading overlap |
| Every other homepage section | `code-auditor`, `hv-visual-design-system`, `review` | full section-by-section audit below |

---

## 2. Method / measurements

- 10 direct children in `[data-homepage]`, plus the persistent header `nav[data-public-chrome]` (outside `[data-homepage]`).
- `overflowX = 0` at 1440 and 390. After scroll-through: **0 broken images** (38 images still lazy/unloaded at time of check — not broken).
- Computed colours, font families, sizes, weights, transforms, bounding boxes, overlaps and contrast measured in Chromium. Contrast parsed for both `rgb()` and `color(srgb …)` values.
- Screenshots captured per section at both widths (`/tmp/hv-audit/`).

---

## 3. Systemic (whole-page) defects

### D1 · P0 · Type system conflicts with DESIGN.md and the router's Palette-and-type lock

`components/marketing/home-premium.css:7-19` forces every homepage `h2` (and supplier-strip `h3`) to `font-family: Montserrat; font-weight: 700; text-transform: uppercase` with `!important`. `DESIGN.md` locks **Plus Jakarta Sans** as the only heading/body family (display/title weight 500), and `app/palette.css` comments repeat the same.

Measured heading sample (1440):

| Heading | Family | Weight | Size | Transform |
|---|---|---|---|---|
| Hero H1 | Montserrat | 700 | 80px | uppercase |
| HOVIN intro H2 | Montserrat | 700 | 34px | uppercase |
| Solver-explainer H2 | Montserrat | 700 | 44px | uppercase |
| **Solver H2** | **Plus Jakarta Sans** | **500** | 44px | **none** |
| Solver stage H3 | Montserrat | 700 | 28px | uppercase |
| Cost-now H2 | Montserrat | 700 | 44px | uppercase |
| Advantage H2 | Montserrat | 700 | 40px | uppercase |
| Advantage H3 ×5 | Plus Jakarta Sans | 600 | 27px | none |
| Evidence H2 | Montserrat | 700 | 44px | uppercase |
| Supplier strip H3 | Montserrat | 700 | 40px | uppercase |
| Orbit H2 | Montserrat | 700 | 60px | uppercase |

Result: two competing heading systems are visible back-to-back (solver-explainer → solver), and the supplier/category headings use sizes outside the DESIGN.md ramp (`60px`, `40px`). **Route:** `hv-visual-design-system`, `frontend-design`.

### D2 · P0 · Palette and band rhythm violations — black grounds owner-rejected

`DESIGN.md` / `app/palette.css` jobs: bands alternate dark and light, and **two dark bands of different values never touch**; gold is allowed only for the selected nav item and nav hover; black/ivory/charcoal/taupe/sage are the working tokens.

Measured violations:

1. **HOVIN wrap** `components/marketing/home-hovin.module.css:4-5` — `--hv-ground: var(--pal-black); background: var(--hv-ground)` (#111111). Owner explicitly rejects black background for this section. Whole section reads too dark.
2. **Category orbit** `components/marketing/home-category-orbit.module.css:10-12` — `.root { background: var(--pal-black); color: var(--pal-ivory) }`. Owner explicitly rejects this black background as wrong colour use.
3. **Fit strip** `components/marketing/home-hero-portfolio.module.css:1302` — `background: var(--pal-charcoal)` (#232323) sits directly under the hero's `--pal-black` (#111111): two dark bands of different values touching.
4. **Cost-now** `components/marketing/home-cost-now.module.css:56` — `.num::before { background: var(--pal-gold) }` rendered 4×. Gold is reserved for nav selected/hover only.
5. **Solver-explainer** is transparent over the page's `--pal-black`, directly touching the black HOVIN wrap — no separation at all.

### D3 · P0 · Solver-explainer copy is invisible (black on black)

`components/marketing/homepage-editorial.tsx:387-396` renders two `<p className={styles.lead}>` paragraphs. There is no `.lead` definition in `homepage-editorial.module.css`; `.page` sets `--home-ink: var(--pal-black)` (line 4) and `color: var(--home-ink)` (line 10) on a `--pal-black` background.

Measured at 1440: both lead paragraphs `color: rgb(17,17,17)` on `rgb(17,17,17)` → **contrast 1.00:1**. Screenshot of section 4 confirms only the heading and the `LIVE SOLVER SHOWCASE` chip are visible; the explanation sentences are gone.

### D4 · P0 · `ScrollHeading` translates headings into the next line (overlap)

`components/marketing/scroll-heading.tsx:23-26` maps scroll progress to `y: 40 → 0` and `opacity: 0.35 → 1`. Because the transform does not reserve space, the heading overlaps following content.

Measured on the category orbit at section entry (1440):
- H2 bottom `5203px`, lead top `5163px` → **40px vertical overlap**
- H2 opacity `0.35`, transform `matrix(1,0,0,1,0,40)`
- After wait, still `y = 8.3`, overlap `8px` at the sampled scroll position

This is visible in the section-9 screenshot: the grey title sits across the lead line. Heading appears grey/disabled until late in scroll.

### D5 · P1 · Header is solid charcoal, not glass; desktop search crowds it

`components/marketing/public-nav.module.css:956` — `.nav { background: var(--pal-charcoal) !important; color: var(--pal-ivory) !important; border-bottom: 1px solid var(--pal-taupe) !important; }`. Computed at 1440: background `rgb(35,35,35)`, `backdrop-filter: none`, height 64px. It never varies over the dark hero.

- Inline `.searchForm` `width: clamp(190px, 18vw, 300px)` (`public-nav.module.css:389-400`) sits between nav links and actions, adding a big bordered search field to the header ("noise with the search space there").
- At ≤1180px the desktop nav and search form are hidden; search icon, language and menu toggle remain.

### D6 · P1 · Mobile drawer menu is a stack of primitive blocks

At 390px, clicking the menu opens `.mobile` with:
- charcoal drawer, ivory link rows 335 × 48px each, background `rgb(242,238,232)`, 1px taupe separators (`public-nav.module.css:761-789, 1014-1021`);
- mono 11px section labels; no hover/active transition defined on the links;
- fixed 440px drawer inside `inset-block: 64px 0`;
- at 390 the bottom language/action buttons collide with the floating chat widget (screenshot evidence).

No smooth hover tab treatment exists; it is a bordered list of blocks.

### D7 · P1 · Hero is overloaded; all-white overlay layers

`components/marketing/home-cinematic-hero.tsx` / `.module.css`:
- Height measured **1152px at 1440×900** and **967px at 390×844** (viewport is 900 / 844).
- Stacked layers all ivory/white: pill eyebrow (`THE PROCUREMENT NETWORK FOR EGYPTIAN HOSPITALITY`), 80px uppercase H1 with a manual `<br>`, lead, two CTAs, three proof chips, frame dots (44×3px) + Pause pill, scroll cue line + "SCROLL TO EXPLORE".
- Mobile: H1 wraps to 4 lines, proof chips wrap awkwardly, chat widget covers the HOVIN Dock Lock chip; lead line is fine contrast (15.21:1) but the stacked density loses the single marketing hook.
- Title uses Montserrat 700 uppercase (also D1).

### D8 · P1 · Evidence caption fails contrast

`components/marketing/home-evidence-counts.module.css:59` — `.caption { color: var(--pal-charcoal) }` on the black band (#111111): measured **contrast 1.33:1** (needs ≥4.5:1). In the section-9 screenshot the "Counted from the catalogue …" line is barely visible.

### D9 · P2 · Arabic parity gap

`components/marketing/home-hovin.tsx:194-202` — `HomeHelpLine` returns `null` when `isArabic`. The help line disappears in Arabic, violating the router's Arabic/RTL "every string has an Arabic counterpart" lock.

---

## 4. Section-by-section verdict

| # | Section (DOM child) | Height 1440 / 390 | Verdict | Key findings |
|---|---|---|---|---|
| 1 | Header `SiteNav` | 64 / 64 | **FAIL** | D5 glass/charcoal, inline search noise; D6 drawer blocks |
| 2 | Hero `HomeCinematicHero` | 1152 / 967 | **FAIL** | D7 overloaded layers; D1 Montserrat |
| 3 | Fit strip `HomeFitStrip` (ASIDE) | 86 / 165 | **FAIL** | D2 charcoal below black; no heading/identity; reads as orphan legal strip, cramped at 390 |
| 4 | HOVIN intro band `.band` | 192 / 179 | **PARTIAL** | Ivory band readable, but H2 Montserrat 700 uppercase (D1); band is separate from body, boundary unclear |
| 5 | HOVIN body `section.wrap` | 953 / 1553 | **FAIL** | D2 black rejected; **D10 phone screen geometry** (below); D8 image; too dark |
| 6 | Solver explainer `div[data-section="solver-explainer"]` | 454 / 482 | **FAIL** | D3 lead copy invisible; no boundary from black HOVIN; D4 ScrollHeading; D1 heading |
| 7 | Solver `HomeSolverMotion` | 1490 / 2517 | **FAIL** | D11 title clipped/overlapped; D12 no interactive design; mobile stage tabs cut off |
| 8 | Cost-now `HomeCostNow` | 804 / 1225 | **FAIL** | D13 static 4-box grid; no explainer; gold misuse; D1 heading |
| 9 | Advantage panels `five-cards` | 2209 / 3954 | **FAIL** | D14 nested card-in-card; enormous scroll length; type conflict; duplicated CTA |
| 10 | Help line `P.help` | 103 / 93 | **PARTIAL** | Readable ivory strip; D9 null in Arabic |
| 11 | Registry finale `div[data-section="registry-finale"]` (evidence counts → supplier strip → audience → orbit) | 2425 / 2145 | **FAIL** | D8 caption contrast; D2 orbit black rejected; D4 heading overlap; D15 band sandwich |

### D10 · P1 · HOVIN phone: narrow screen inside the phone frame

Measured visible phone in `HomeHovinSection` at 1440:
- phone frame **264 × 560**, inner `.screen` **199 × 552**
- **32px empty gap on left and 32px on right**; screen fills only **75%** of the phone width
- computed: `.phone { display: flex }`; `.screen { flex: 0 1 auto }` with no `width: 100%` or `flex: 1` — so the screen shrink-wraps its content instead of filling the bezel
- content is designed at 15px inside a 199px viewport, giving cramped/clipped UI; the single phone sits in a 480px-wide `stageCol` with large empty space

Source: `components/marketing/hovin-hero-phones.module.css:38-59` and `:605-606`; `components/marketing/home-hovin.module.css:18-25,143-185`.

**Image:** `components/marketing/home-hovin.tsx:132` uses `/poolside.jpg` (736×981, poolside drinks) for a dock-receiving section — unrelated photograph. Candidate related assets present in `public`: `/hovin-receiving-field.jpg` (1774×887), `/hovin-delivery-verification.png` (1586×992). Check the P0 image allowlist before choosing (existing `homepage-approved-story.spec.ts` has exclusions).

**Palette:** owner rejects `--pal-black` background. Use approved tokens only: ivory/stone-taupe/charcoal/warm-gray; HOVIN purple stays wordmark-only.

### D11 · P1 · Solver title clipping/overlap + mobile tab cutoff

- `components/marketing/home-solver-motion.module.css:358-367` sets `.stageTitle` font-size `clamp(20px, 2.5vw, 28px)`; `:459` overrides `.stageTitle { height: 25px }`.
- At 1440 the box is 25px high while the text line is ~31px; the next `.stages` row is `position: sticky; top: 72px; z-index: 5; background: var(--pal-ivory)` (`:428`), so the stage title is visibly cut by the tab row ("THE REQUIREMENT" shows only partial glyphs).
- At 390 `.stages { flex-wrap: nowrap; overflow-x: auto }` cuts "Supplier quotes / Checks / Awarded plan" off-screen with no visible scroll affordance.

### D12 · P1 · Solver has functionality but no interactive design

The controls exist and work (Play, Step forward, Reset, budget, minimum qty, 3 presets, 8 steppers, 5 stage buttons) — but visually they are unstyled bordered HTML controls; buttons have `transition: none`; stage changes only fade the clipped stage title; no progress/playback state, no motion choreography, no visual affordance that this is a live instrument. The solver's own heading is the only PJS 500 heading (D1), making it look like a different product from the section above. Route: `find-state-machines` lifecycle table → `frontend-design` interactive instrument design → `implement-spec` / `review`.

### D13 · P1 · Cost-now: static 4-box grid, no explanation, no scroll motion

`components/marketing/home-cost-now.module.css:88-92` uses `grid-template-columns: repeat(4, 1fr)` so all four taupe boxes are shown at once (desktop). `components/marketing/home-cost-now.tsx` has no scrollytelling hook beyond `ScrollHeading` on the title; no `useScroll`/`useMotionValueEvent`/slides. The title `What it costs you now.` gives no explanation of where the section sits in the story and what it leads to; gold markers misuse palette (D2). Requested direction: explanatory title/lede + four boxes as scroll-driven flip slides (sticky stage, one slide per scroll step), with reduced-motion static fallback.

### D14 · P2 · Advantage panels: nested cards, density, length

`HomeAdvantagePanels` on ivory band with a stone-taupe ground block, 2×2 panels each containing a dark UI board (panel 05 full-width) — cards inside cards inside cards. Height **2209px at 1440 / 3954px at 390**. Panel headings PJS 600 sentence case clash with section H2 Montserrat uppercase; panel 05 repeats a `Create account` CTA; small illustrative numbers are not labelled illustrative/recorded. Consolidate surfaces, reduce height, unify type and CTA.

### D15 · P2 · Finale band sequence and supplier strip

`div[data-section="registry-finale"]` stacks: black evidence-counts area → ivory supplier strip (`home-hero-portfolio.module.css:1208`) → charcoal audience `infoGrid` inside the ivory strip → black category orbit. The band rhythm is hard to follow and the owner has rejected the final black orbit ground. The supplier strip heading is 40px uppercase Montserrat; logo tiles are bordered boxes of differing visual weight. The orbit's H2 also inherits D4 overlap and D1 type.

---

## 5. What is working (keep)

- No horizontal overflow at 1440 or 390 (`scrollWidth === clientWidth`).
- No broken images after lazy scroll-through (73 `<img>`, 0 broken).
- Evidence counts are server-rendered and live (`2,943 / 326 / 70 / 11` at audit time).
- Solver is functionally operable (Play / Step / Reset / presets / steppers) on recorded data; solver algorithm and data were not touched.
- Hero crossfade is pausable and reduced-motion gated; `@starting-style` entrance is visible with JS off.
- Phone demo transport has viewport/hover gating and reduced-motion end state.
- Palette guard passes on current build (`PASS, 1952 rules`).

---

## 6. Proposed implementation slices (pending approval — not started)

| Slice | Scope | Pass/fail checkpoint | Skill |
|---|---|---|---|
| S1 | Unify typography: remove `home-premium.css` Montserrat/uppercase `!important`; align hero/H2/H3 to DESIGN.md PJS ramp; fix `.lead` colour (contrast ≥4.5:1); fix evidence caption; remove gold from cost-now | computed contrast ≥4.5, heading families all PJS, palette guard + build green | hv-visual-design-system, frontend-design |
| S2 | Re-band HOVIN + orbit to approved non-black grounds; redefine band sequence (hero → fit strip → HOVIN → solver explainer → solver → cost-now → advantage → finale) with visible separators | screenshots 1440/390 show clear section boundaries; palette guard green | hv-visual-design-system |
| S3 | Header: translucent glass treatment from tokens (backdrop-filter + charcoal mix) with ivory logo/text; reduce/remove inline search noise; redesign drawer as animated sliding/hover tab list | header over hero reads glass, logo/text contrast ≥4.5; drawer links have hover/focus/active transitions; 390 screenshot clean | frontend-design, hv-visual |
| S4 | Hero declutter: one hook, fewer overlays, remove redundant proof/pill layers, fix mobile proportions | hero ≤ 1 viewport at 1440 & 390; single primary hook; contrast fine | frontend-design |
| S5 | HOVIN: fix `.screen` fill (flex/width 100%), verify phone at 360/390/768/1440; replace `/poolside.jpg` with approved related image; light palette; state table for demo | phone screen fill ≥96% bezel, no clipping; 390/1440 screenshots | frontend-design, find-state-machines, review |
| S6 | Solver explainer boundary + solver stage title auto-height/no sticky overlap + mobile tabs wrap/scroll affordance + interactive instrument styling (motion on state change, reduced-motion) | no title/tab overlap rect; controls states visible; tests + build green | find-state-machines, frontend-design, implement-spec |
| S7 | Cost-now: explanatory title/lede + scroll-driven flip slide deck (sticky, one card per scroll step, reduced-motion fallback) | scroll flip works in browser; 1440/390; no layout shift | frontend-design, impeccable animate |
| S8 | Orbit/finale: approved ground colours; fix ScrollHeading overlap (no translate into next line); recheck evidence / supplier strip layout | overlap = 0 at all scroll positions; caption contrast fix; palette guard | hv-visual-design-system, frontend-design |

**Next action:** owner approval on S1–S8 ordering and palette direction for HOVIN and the orbit section before Stage 4 code edits.
