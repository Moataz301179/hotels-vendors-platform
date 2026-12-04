# Front-page UI design specification — one cohesive pass

Status: design-ready for Frontend Developer. No application code in this document.
Scope: front page only, local render only. No deploy, merge, push or commit.

Source of truth: `docs/design/frontpage/00-brief-context.md` and the current code in
`components/marketing/*`. This spec resolves the design decisions so the developer does not
re-decide them.

---

## 0. Decisions locked by this pass

| # | Decision |
|---|----------|
| D1 | The hero image and hero composition at rest stay exactly as they are. Only the scroll hint copy may change. |
| D2 | The first vertical scroll flip below the hero is the executive decision view. Nothing sits between the hero and that flip. |
| D3 | `HomeSlideCarousel` is retired from the front-page composition. Its two useful moments (approve, invoice) are absorbed into stage 02 and stage 05. The file may remain unused until owner-approved cleanup. |
| D4 | The purchase-record flow is one five-stage vertical flip deck: Request → Approve → Order → Receive → Reconcile. All five stage cards use one identical frame. |
| D5 | The stage-02 dashboard's main first card changes from a bare property/amount row to a **Decision card** (see §4.3). |
| D6 | One sample dataset only: `PROPERTIES` + `LINES` in `home-hero-portfolio.tsx`. Stage mocks must use the same quantities and totals. The old `EGP 84,320` figure is removed. |
| D7 | Exactly one sample-data/integration disclosure, at the bottom (`HomeScopeNote`). All per-widget “sample data”, “not a live screen”, PARTIAL/PLANNED/Scope-review tags are removed. |
| D8 | Palette is the five HOVIN tokens only: `#262027`, `#4C404E`, `#202027`, `#A67C1E`, `#EFEAE1`, with `#C9C0B2` as muted text. No green, blue, indigo or red. |
| D9 | No pricing-mechanism wording anywhere (ruling (a)). No mention of the banned legacy title. No promised savings or guaranteed outcomes. |

---

## 1. Page composition and vertical flow

### 1.1 Final order

| # | Section | Component | Ground | Purpose | Height |
|---|---------|-----------|--------|---------|--------|
| 1 | Global nav | `site-nav.tsx` | paper | direct Hotels / Suppliers paths | 72px |
| 2 | Hero at rest | `HomeHeroPortfolio` head + cover | dark cover image | brand, two role CTAs | head auto + 100svh cover |
| 3 | **First flip: executive decision view** | `HomeHeroPortfolio` exec layer | paper panel on dark stage | CFO/GM decision, variance, VAT, approvals | sticky 100svh, 220svh book |
| 4 | **Purchase-record stage flow** | `HomeProductTour` (refactored) | dark band + paper | Request → Approve → Order → Receive → Reconcile | 5 × 78svh desktop |
| 5 | **HOVIN dock evidence** | `HomeHovinSection` | dark band + paper/dark | Barcode → Camera → Exception → Ready | 380svh desktop |
| 6 | Audience routing | `HomeAudience` | paper | For hotel teams / For supply network | auto |
| 7 | Category directory | `HomeCategoryStrip` | paper | secondary catalogue browse | auto |
| 8 | Supplier directory | `SupplierNetwork` + static supplier strip | paper | registry browse | auto |
| 9 | Scope disclosure | `HomeScopeNote` | paper | one sample-data + not-connected note | auto |
| 10 | Footer | global | dark | — | auto |

### 1.2 What moves and what is removed

- Remove `<HomeSupplierStrip>` from `HomeHeroPortfolio belowStage`. The supplier photo strip moves into §8 as a static tile strip, so it does not interrupt the hero→exec flip.
- Remove `<HomeSlideCarousel />` from `HomepageEditorial`. Do not replace it with a new horizontal band.
- Move `<HomeAudience />` after HOVIN. It is secondary routing, not part of the first decision story.
- Keep `HomeCategoryStrip`, `SupplierNetwork`, `HomeScopeNote` in that order at the bottom.
- Delete the repeated sample notes inside the exec plan panel, slide invoice, product-tour mocks and HOVIN note. The single scope note replaces them.

### 1.3 Top nav

- Requirement: clear direct paths for Hotels and Suppliers.
- `site-nav.tsx` is **outside** the allowed front-page file list. The hero already has direct CTAs to `/solutions/hotels` and `/solutions/suppliers`; those remain the guaranteed direct paths in this pass.
- If the owner approves touching global chrome, add two top-level nav links “Hotels” and “Suppliers” before the Solutions disclosure. This is an OPEN item (§11), not a blocker.

### 1.4 Visual rhythm

Dark → paper → dark band → paper cards → dark HOVIN band → paper secondary → paper scope → dark footer.
This gives the exec view and stage flow maximum contrast while secondary directory content stays quiet.

---

## 2. First scroll-flip executive decision view

### 2.1 Content model (single sample dataset)

Use `PROPERTIES` and `LINES` from `home-hero-portfolio.tsx` as the only source.

| Property | Towels 200/120/90 × EGP 168 | Linen 135/80/60 × EGP 299 | Shampoo 2,000/900/600 × EGP 12 | Plan net | Held | Net after hold | VAT 14% | Total incl. VAT |
|---|---|---|---|---|---|---|---|---|
| Hurghada Resort | 33,600 | 40,365 | 24,000 | 97,965 | 598 | 97,367 | 13,631 | 110,998 |
| Sharm Bay Hotel | 20,160 | 23,920 | 10,800 | 54,880 | 598 | 54,282 | 7,599 | 61,881 |
| Cairo Nile Suites | 15,120 | 17,940 | 7,200 | 40,260 | 598 | 39,662 | 5,553 | 45,215 |

Formulas, applied once and reused everywhere:

- `lineTotal = qty × unit`
- `planNet = Σ lineTotal`
- `held = shortQty × unit` (only linen has `short = 2`, so `held = 598`)
- `netAfterHold = planNet − held`
- `vat = Math.round(netAfterHold × 0.14)` (proportional Egyptian VAT)
- `total = netAfterHold + vat`
- `demand = Σ qty` (Hurghada 2,335; Sharm 1,100; Cairo 750)

Line status: towels = Ready, linen = Held, shampoo = Matched.

### 2.2 Desktop grid (≥1080px)

Panel width: `min(1180px, calc(100% − 48px))`.
Panel max height: `calc(100svh − 96px)` (72px nav clearance + 24px breathing).
Panel structure, top to bottom:

```
┌──────────────────────────────────────────────────────────────┐
│ A. Header: kicker + title + subline + status badge           │
├──────────────────────────────────────────────────────────────┤
│ B. Property selector: 3 chips, 44px each                     │
├──────────────────────────────────────────────────────────────┤
│ C. Decision inputs ribbon: 6 equal cells                     │
├───────────────────────────────┬──────────────────────────────┤
│ D. Solver plan lines          │ F. Variance ledger           │
│    (7fr, fills row 1)         │    PO · GRN · INV · Δ · Held │
│                               │    (5fr, row 1)              │
├───────────────────────────────┼──────────────────────────────┤
│ E. Why this plan              │ G. Net + VAT + ETA/Tax UUID  │
│    (7fr, row 2, max 160px)    │    (5fr, row 2)              │
├──────────────────────────────────────────────────────────────┤
│ H. Approval bar: primary + deputy + gate + one-line rule     │
└──────────────────────────────────────────────────────────────┘
```

CSS grid:

- Outer `.exec`: `display:grid; grid-template-rows:auto auto auto minmax(0,1fr) auto;`
- Main `.execBody`: `grid-template-columns: minmax(0,7fr) minmax(0,5fr); grid-template-rows:minmax(0,1fr) auto; gap:12px; min-height:0;`
- Plan panel = column 1 / row 1. Why panel = column 1 / row 2. Variance = column 2 / row 1. VAT = column 2 / row 2.
- Only `.execBody` may scroll internally, and only when the viewport is shorter than the content. The outer stage must not clip.

### 2.3 Region specifications

**A. Header**
- Kicker: `SOLVER · DECISION VIEW` / `سولفر · عرض القرار` — 10px mono, 800, letter-spacing .14em, `#4C404E`.
- Title (h2): **“The plan before spend.”** / **«الخطة قبل الإنفاق.»** — serif, `clamp(22px, 2.2vw, 30px)`, 500, line-height 1.1, `#262027`.
- Subline: “Demand, stock, calendars, budgets, credit and supplier offers resolve into one valid plan. Agents execute only after approval.” — 12.5px, `#4C404E`, max 72ch.
- Status badge: `Awaiting approval` / `في انتظار الاعتماد` — outline badge (see §7.3). This is a product state, not a data disclaimer.
- No “Solver draft” + no sample note repeated here.

**B. Property selector**
- `role="group" aria-label="Choose a property"` / `«اختر عقارًا»`.
- Three buttons, `aria-pressed`, min-height 44px, padding-inline 14px, border 1px `#C9C0B2`, radius 4px, 12px/700.
- Inactive: transparent, text `#4C404E`.
- Hover: `#F6F2EA`.
- Active: background `#262027`, text `#EFEAE1`, border `#262027`, plus a 2px `#A67C1E` bottom rule.
- Focus-visible: 2px `#262027` outline, offset 2px.
- On change: numbers crossfade 120ms (instant under reduced motion); no layout shift. Announce the new property + total via `aria-live="polite"`.

**C. Decision inputs ribbon**
- Six cells: Demand / Low stock / Due this week / Budget / Credit / Offers.
- Desktop: `grid-template-columns: repeat(6, minmax(0,1fr));` 3×2 at ≤900px; 2×3 at ≤560px.
- Cell: label 9.5px mono uppercase `#4C404E`; value 13px 800 `#262027`, tabular.
- Values: `2,335 units`, `4 lines`, `3 deliveries`, `82%`, `OK`, `6 / line`.
- “OK” is an outline badge, not green. “82%” may carry a 2px gold rule under the number, no progress bar.
- No cell is interactive; min-height 44px for rhythm.

**D. Solver plan lines**
- Panel title: “Solver plan” / `«خطة سولفر»` + property name as meta.
- Columns: Item · Qty · Unit · Lead · Line total · Status.
- Desktop template: `minmax(0,1.7fr) 48px 64px 44px 82px 72px`.
- Row = `<button aria-pressed>`; min-height 44px; 13px; border-bottom 1px `#D8D0C2`; padding-inline 8px.
- Selected row: background `#F6F2EA`; `box-shadow: inset 3px 0 0 #A67C1E` (RTL: inset -3px). Do not use a second selection colour.
- Hover: `#F6F2EA` at 60%.
- Status uses the §7.3 grammar. No green/red.
- Mobile ≤560px: two-line row. Line 1 = item + line total; line 2 = `135 × EGP 299 · 4d` + status. Keep 44px min-height.
- Row click updates the Why panel, highlights the matching ledger row and updates the live-region summary. It does **not** change the plan-level approval status.

**E. Why this plan**
- Title: “Why this plan” / `«لماذا هذه الخطة»` + selected line name.
- One sentence, max 52ch, 13px/1.5 `#4C404E`.
- Rationale per line:
  - Towels: “Lowest valid total among the compared offers inside the 5-day window; no receiving exception on this line.”
  - Linen: “Held: receiving is 2 units short of the order and invoice. EGP 598 stays out of settlement until receiving is checked.”
  - Shampoo: “Matched across purchase order, receipt and invoice; ETA fields matched.”
- Evidence strip below: `Offers compared 6` · `Inside window 3` · `Selected 1` (10px labels, 13px 800 values).
- Token chips: `Lowest valid total`, `5-day lead`, `No exception` etc. 10px, outline `#C9C0B2`.
- No “savings” word. No sample disclaimer.

**F. Variance ledger (PO · GRN · INV · Δ · Held)**
- Columns: Item · PO · GRN · INV · Δ · Held.
- Template: `minmax(0,1.6fr) 44px 44px 44px 40px 76px`.
- Row min-height 44px.
- Held row: background `#F6F2EA`; 3px `#A67C1E` inline-start rule; `Held` value in a solid ink badge (paper text).
- Δ value: `−2` in 800 ink, with a 2px gold underline. Accessible label: “short by 2 units”. No red.
- Matched rows: Δ `0`, Held `0`, no badge. They are not buttons.
- Held rows are `<button aria-expanded aria-controls>`; clicking opens the exception drawer.
- Drawer (reserved 72px below the table so the panel does not jump):
  - “GRN received 133 of 135 · short 2”
  - “Unit EGP 299 · Held EGP 598”
  - “Settlement held until receiving is checked.”
  - A 44px “Close” button.
  - Only one drawer open at a time.
- Mobile ≤560px: stacked two-line rows. Line 1 = item + status; line 2 = `PO 135 · GRN 133 · INV 135 · Δ −2 · Held EGP 598`. Drawer expands in flow.

**G. Net, VAT and ETA/Tax UUID**
- Title: “Net, VAT and ETA” / `«الصافي والضريبة وETA»`.
- Definition list:
  - Plan net — EGP 97,965
  - Held before settlement — − EGP 598
  - Net after hold — EGP 97,367
  - VAT 14% — EGP 13,631
  - **Total incl. VAT — EGP 110,998** (18px 800, top rule)
- One line: “VAT is 14% of the net after hold.” 11px `#4C404E`.
- ETA row: label “ETA / Tax UUID” + value `ETA-2481-••••-0412` in mono, `dir="ltr"`, plus badge `Matched · ETA`.
- If a held line exists, add a second line: “Settlement held · 1 exception.” No red.
- Never call VAT “illustrative” here; the one scope note covers sample data.

**H. Approval bar**
- Three regions: Primary approver · Deputy approver · Gate.
- Desktop `grid-template-columns: minmax(0,1fr) minmax(0,1fr) auto;`
- Primary: `Hotel GM` / `المدير العام للفندق`, status `Ready`.
- Deputy: property approver name (`Finance Director` / `Group CFO`), status derived:
  - No held line → `Ready`.
  - Any held line → `Held — 1 exception` (solid ink badge).
- Gate: `Ready for approval` (outline gold) when both ready; `Exception review` (solid ink) when held.
- One line under the gate: “Agents execute only after both approvals are recorded.”
- Mobile: approvers in 2 columns, gate full width below.
- This is the only place the approval rule appears; do not repeat it in each stage card.

### 2.4 Interactive inspection states

| Trigger | Visual state | Data that changes | Accessibility |
|---|---|---|---|
| Property chip | pressed fill; 2px gold bottom rule | all quantities, plan net, held, VAT, total, deputy name, demand | `aria-pressed`; live region announces property + total |
| Plan row | selected row wash + 3px gold inline-start rule | Why panel rationale/tokens; matching ledger row highlighted | `aria-pressed`; row label includes item, qty, total, status |
| Held ledger row | expanded drawer, gold rule, 72px reserved area | selects the line; deputy reason becomes specific (“linen short 2”) | `aria-expanded` + `aria-controls`; focus stays on row |
| Matched ledger row | no expansion, no button affordance | nothing | static text |
| Close drawer | collapses, selection remains | deputy returns to plan-level “Held — 1 exception” | focus returns to the row |
| Stage tab | active step, gold top rule | scrolls to stage | `aria-current="step"`, arrow/Home/End |
| HOVIN capability | active item | phone screen changes | `aria-pressed` |

Rules:
- No modals. No page jump. No layout shift beyond the reserved drawer.
- Property change preserves the selected line id where possible.
- Approval status is plan-level, not selection-level: a matched selected line does not clear a held line elsewhere.
- All summaries use one `aria-live="polite"` region at the end of the exec panel.

### 2.5 Responsive behaviour

| Viewport | Behaviour |
|---|---|
| ≥1280 laptop | 7fr/5fr grid; full exec panel fits 1280×720 with 44px rows; no internal scroll at 800px height |
| 1080–1279 | same grid, tighter padding (12px), title 26px, ribbon 6 columns |
| 721–1079 | one column: plan → why → variance → VAT; exec panel scrolls internally; sticky flip still active |
| ≤720 mobile | no flip; static stack: hero cover 64svh, then exec panel in normal flow; property chips wrap 2-up; ribbon 2×3; plan and ledger two-line rows; approvers stack |
| ≤360 narrow | property chips full width; ribbon 1 column if needed; plan table keeps Item + Qty + Total + Status; no horizontal scroll; `overflow-wrap:anywhere` on item names |
| Short viewport (<700px height, desktop) | `.exec` gets `overflow-y:auto; scrollbar-gutter:stable`; the whole panel scrolls as one, not nested panels |

### 2.6 Copy (EN / AR)

| Key | EN | AR |
|---|---|---|
| Kicker | Solver · Decision view | سولفر · عرض القرار |
| Title | The plan before spend. | الخطة قبل الإنفاق. |
| Status | Awaiting approval | في انتظار الاعتماد |
| Property group | Choose a property | اختر عقارًا |
| Inputs | Demand / Low stock / Due this week / Budget / Credit / Offers | الطلب / مخزون منخفض / مستحق هذا الأسبوع / الميزانية / الائتمان / العروض |
| Plan | Solver plan | خطة سولفر |
| Columns | Item / Qty / Unit / Lead / Line total / Status | الصنف / الكمية / الوحدة / التسليم / إجمالي البند / الحالة |
| Why | Why this plan | لماذا هذه الخطة |
| Ledger | Variance ledger | سجل الفروق |
| VAT | Net, VAT and ETA | الصافي والضريبة وETA |
| ETA | ETA / Tax UUID | ETA / معرّف الضريبة |
| Approvers | Primary approver / Deputy approver | المعتمد الأساسي / المعتمد المشارك |
| Gate | Ready for approval / Exception review | جاهز للاعتماد / مراجعة الاستثناء |
| Rule | Agents execute only after both approvals are recorded. | لا ينفذ الوكلاء إلا بعد تسجيل الاعتمادين. |
| Held | Held — 1 exception | معلق — استثناء واحد |

---

## 3. Vertical flip mechanics

### 3.1 Hero → executive view (first flip)

Structure:

```
.hero
  .head              (preserved)
  .book              position:relative; height:220svh; overflow:visible
    .stage           position:sticky; top:0; height:100svh; perspective:1600px;
                     transform-style:preserve-3d; overflow:visible
      .execLayer     absolute inset:0; z-index:1; translateY + rotateX in
      .cover         absolute inset:0; z-index:3; transform-origin:50% 0%;
                     translateY − rotateX out
```

Scroll mapping, computed with `requestAnimationFrame` on `scroll`/`resize`:

```
p        = clamp(−bookRect.top / max(1, bookRect.height − innerHeight), 0, 1)
coverT   = easeOutCubic(clamp(p / 0.58, 0, 1))
execT    = easeOutCubic(clamp((p − 0.16) / 0.52, 0, 1))

cover.style.transform = `translate3d(0, ${−100 * coverT}%, 0) rotateX(${10 * coverT}deg)`
cover.style.opacity   = String(1 − clamp((p − 0.30) / 0.28, 0, 1))
exec.style.transform  = `translate3d(0, ${(1 − execT) * 12}%, 0) rotateX(${(1 − execT) * −6}deg)`
exec.style.opacity    = String(0.5 + 0.5 * execT)
```

Settle points:

| p | State |
|---|---|
| 0 | Hero at rest. Cover full. Exec behind, inert. |
| 0.30 | Cover begins to fade; still opaque enough to read. |
| 0.58 | Cover fully out. Exec ~81% settled. |
| 0.68 | Exec fully settled (y=0, rotateX=0, opacity 1). |
| 0.68–1.00 | **Settle plateau.** The exec view holds for ~38vh of scroll. |
| 1.00 | Sticky releases; stage flow scrolls in naturally. |

Hard rules:

- `MAX_TILT = 10deg` on the cover, `−6deg` on the incoming exec. Never use `rotateX(90deg)`, `rotateY`, or a full 3D page turn.
- The cover uses `transform-origin: 50% 0%`. The exec uses `transform-origin: 50% 100%`.
- `backface-visibility:hidden` on the cover only. Never on the exec panel (text would disappear at the wrong angle).
- `overflow: visible` on `.book`, `.stage`, `.hero`. The page root may use `overflow-x: clip` to catch rotated corners. No `overflow:hidden` on the scroll container.
- No scroll-snap. No mandatory snap points. The plateau is achieved by scroll distance, not snap.
- `will-change: transform` only while the section is near the viewport; remove it on reduced motion.
- Pointer events: cover `none` after p > 0.02. Exec `inert` + `aria-hidden` until p > 0.34, then active.
- Add a focusable skip link before the hero: “Skip to decision view” → scrolls to the plateau and focuses the exec h2 (`tabIndex={-1}`).

### 3.2 Stage flow flip (Request → Reconcile)

- Section: dark band heading + paper ground.
- Track height: `5 × 78svh` desktop. Sticky viewport: `top:88px; height:calc(100svh − 88px)`.
- Cards are absolutely stacked in one grid area; all five share the same frame (§4.2).
- Motion per card: vertical translate + capped rotateX, no horizontal motion.
  - Outgoing: `translateY(0 → −105%)`, `rotateX(0 → 8deg)`, opacity `1 → 0.4`.
  - Incoming: `translateY(100% → 0)`, `rotateX(−6deg → 0)`, opacity `0.5 → 1`.
  - Clamp all transforms; never reach 90°.
- Settle: each stage holds fully for the middle 50% of its scroll segment. No mid-tilt resting state.
- Tabs 01–05 jump to a stage; they are anchors with `aria-current="step"` and arrow/Home/End keyboard support.
- Clip policy: only the inner `.stageViewport` may use `overflow: clip`, with 32px inset padding so the settled card never touches the clip edge. `.section`, `.track`, `.sticky` remain `overflow: visible`.

### 3.3 Reduced-motion fallback

Trigger: `useReducedMotion()` OR `@media (prefers-reduced-motion: reduce)`.

- Hero: `.book { height:auto }`, `.stage { position:static; height:auto; perspective:none; display:flex; flex-direction:column }`, cover 78svh relative, exec relative below it, all transforms removed, `inert`/`aria-hidden` removed.
- Stage flow: normal vertical list of five identical cards; no sticky, no transforms, no opacity animation.
- HOVIN: static; slot transitions none; no sticky scroll pinning.
- Supplier strip: static grid; no marquee.
- Smooth scrolling: `behavior:auto`.
- All `will-change` removed.

### 3.4 Viewport matrix

| Viewport | Hero flip | Stage flow | Exec panel |
|---|---|---|---|
| 1280×800 | active | sticky flip | 2-col, fits without internal scroll |
| 1280×720 | active | sticky flip | 2-col, tight but fits; 44px rows kept |
| 1024×768 | active | sticky flip | 2-col or 1-col at <1080; internal scroll allowed |
| 390×844 | static stack | normal list | 1-col, full-width, no clipping |
| 320×568 | static stack | normal list | 1-col, stacked rows, no horizontal scroll |

### 3.5 Forbidden patterns

- No horizontal carousel, no `translateX` stage transitions, no `scroll-snap-type:x`.
- No 90° tilt, no flip that rests edge-on.
- No clipping of settled text, badges or focus rings.
- No bounce/overshoot spring on the flip; use `easeOutCubic` or `cubic-bezier(.22,.61,.36,1)`.
- No repeated shine/gradient pattern behind cards. One hero photo scrim only.

---

## 4. Stage flow and card consistency

### 4.1 Five stages

| # | Stage | Title (EN) | Visual | Status |
|---|---|---|---|---|
| 01 | Request | Demand is sealed before supplier identity moves. | Request card: 3 lines, quantities, delivery window, masked supplier | Sealed demand |
| 02 | Approve | The plan is approved before any order is issued. | **Decision dashboard with the changed first card** | Ready for approval / Held — 1 exception |
| 03 | Order | The authorized order carries the approved terms. | PO-2481 card, awarded supplier released to the order record | Order issued |
| 04 | Receive | Dock evidence closes the receiving loop. | GRN-0412 card with barcode/camera/exception evidence | Receipt recorded · 1 exception |
| 05 | Reconcile | PO, GRN and invoice reconcile before settlement. | Ledger + VAT + ETA/Tax UUID | Held · 1 line / Matched · ETA |

Content rules:
- Stages 01–02 mask supplier identity. Stage 03 releases “Awarded supplier” to the order record, but do not print a supplier name on the public page. Stages 04–05 keep the same masked/awarded wording.
- All numbers come from the §2.1 dataset. Replace the old `96/96` shampoo GRN with `2,000/2,000`; replace `EGP 84,320` with the §2.1 totals.
- Remove “Illustrative invoice” as a heading; use “Invoice INV-2481”.
- Remove per-card sample notes. Keep factual one-liners such as “No order is issued until approval is recorded” only if they add information not already in the approval bar.

### 4.2 Identical StageCard frame (ruling c)

Every stage uses exactly one frame:

| Property | Desktop ≥1024 | Tablet 768–1023 | Mobile ≤767 |
|---|---|---|---|
| Width | `min(1120px, calc(100% − 64px))` | `calc(100% − 48px)` | `calc(100% − 24px)` |
| Height | `clamp(560px, 68svh, 640px)` fixed | same fixed | `min-height:520px`, auto height |
| Radius | 8px | 8px | 8px |
| Border | 1px `#D8D0C2` | same | same |
| Background | `#F6F2EA` | same | same |
| Shadow | `0 18px 44px rgba(38,32,39,.10)` | same | same |
| Header bar | 40px, 3 dots, mono URL | same | same |
| Body padding | 24px | 20px | 16px |
| Body grid | `minmax(0,1.5fr) minmax(0,1fr)` | same | 1 column |
| Visual stage | min-height 300px, padding 24px | 280px | 260px |
| Copy | step number 11px, h3 clamp(20–28), body 14/1.55 | same | same |

- No card-specific height, padding, radius or shadow.
- On desktop the five cards are absolutely stacked, so the fixed height guarantees identical geometry.
- On mobile they are in normal flow; the template and min-height are identical, but content may grow. This is the only allowed deviation, because overlapping fixed-height cards on mobile would clip.
- The HOVIN phone mock is not a stage card and keeps its device proportions.

### 4.3 Dashboard main first card (ruling d)

Stage 02’s visual is a desktop dashboard, not a phone mock. Its main first card changes from the old highlighted row (“Hurghada Resort · EGP 84,320”) to:

**Decision card**
- Header: kicker `SOLVER · DECISION VIEW` · `PO-2481`; status badge `Awaiting approval` (line-level `Held — 1 exception` appears on the deputy row and footer when a line is held).
- Body 2-column micro-grid:
  - Left: `Solver plan` label; `Net EGP 97,367`; `VAT 14% EGP 13,631`; `Total EGP 110,998`.
  - Right: `Primary: Hotel GM · Ready`; `Deputy: Finance Director · Held — 1 exception`.
- Footer: `Held EGP 598 · 1 line short` + `Open variance` link.
- Style: paper raised `#F6F2EA`, 1px `#262027` border, 3px gold top rule, 8px radius, 14px padding.
- It is the visual anchor: full width of the dashboard column, above two compact secondary rows.

Secondary rows below (44px each):
- `Sharm Bay Hotel · Net EGP 54,282 · Queued`
- `Cairo Nile Suites · Net EGP 39,662 · Draft`
- No “best” highlight, no green. Queued/Draft use outline badges.

Ruling (d) is confirmed as the stage-02 dashboard’s main first card change: the Decision card above is the explicit interpretation. The exec plan-lines panel is separately redesigned by §2.3-D.

### 4.4 Tabs and keyboard

- Tabs: 01 Request · 02 Approve · 03 Order · 04 Receive · 05 Reconcile.
- Desktop: single row, 44px min-height, 13px, gap 8px, outline pill.
- Mobile: wrap into 2 rows; no horizontal scroll.
- Active: background `#262027`, text `#EFEAE1`, 2px gold top rule.
- Keyboard: Left/Right/Up/Down move focus; Home/End jump to first/last; Enter/Space activate.
- `aria-current="step"` on the active tab. Reduced motion: anchor jump only, no smooth scroll.

---

## 5. HOVIN dock evidence

Keep the dark band + split layout, but make the evidence path the primary content.

- Band heading: “Receiving and ordering on mobile with HOVIN” (existing). Subline: “Dock teams scan, record and flag exceptions on the phone; buyers approve from the same purchase record.”
- Evidence rail: an ordered list, `aria-label="Dock evidence path"`, four steps:
  1. `01 Barcode` — “Scan carton or PO line.”
  2. `02 Camera` — “Capture condition evidence.”
  3. `03 Exception` — “Flag short or damaged lines.”
  4. `04 Ready` — “Buyer sees a dock-ready record.”
- Desktop: 4 equal columns, 44px min-height each, 1px `#4C404E` rules, step number 10px mono, label 13px 700, status 11px `#C9C0B2`. Step 04 carries a gold check mark.
- Mobile: 2×2 grid.
- The rail is informational, not a tab set. The three capability buttons below remain the interactive control for the phone screens.
- Capability buttons: 44px, active = 2px gold inline-start rule + full opacity; inactive = 55% opacity.
- Phone screen slot transition: vertical 16px + opacity, not horizontal 90px. This keeps the section consistent with the vertical language.
- Palette normalization: replace `#B7791F` with `#A67C1E`; `#7B5C90` with `#4C404E`; `#C8BECA` with `#C9C0B2`; `#F7F4F6`/`#ECE8EE` with `#EFEAE1`/`#D8D0C2` where practical. The phone mock is `aria-hidden`, so micro-text contrast is not the WCAG target, but the hues must match.
- Height: `100svh`, not `100vh`; sticky top 72px; on mobile static, no pinning, no clipping.

---

## 6. Secondary sections (de-emphasised)

### 6.1 Audience routing (`HomeAudience`)

- Paper ground, max 1180px, two columns (1 column ≤720px).
- Each panel: kicker 10px mono, h2 `clamp(22px,2.2vw,30px)`, one-line body 14px, 44px text link.
- Remove the large ETA trust block from the hero area; keep a single small line “Built for Egyptian e-invoicing (ETA)” with the seal at the bottom of the audience strip, 12px `#4C404E`.
- No dark band.

### 6.2 Category strip (`HomeCategoryStrip`)

- Remove the dark band. Use paper ground with a slim heading row: h2 `clamp(24px,2.8vw,34px)`, kicker, “Browse full catalog” link.
- 3-column grid desktop, 2-column mobile; image aspect 4/3; caption 13px; 8px radius; 1px rule.
- One intro line, 14px `#4C404E`. No animation beyond a single fade-in.
- This is a directory, not a hero. Keep it visually quieter than the stage flow.

### 6.3 Supplier directory (`SupplierNetwork`)

- Remove the dark band. Paper ground, heading + registry basis line + “Browse registry” link.
- Replace the animated marquee with a static 6-column logo grid (3 columns ≤900px, 2 ≤560px). No infinite animation, no horizontal motion, no repeated shine.
- Keep one registry basis line and one ownership line. Do not repeat “Directory listed” in multiple places.
- Move `HomeSupplierStrip` here as a static 6-tile photo strip above the logo grid. No marquee, no duplicated DOM for looping.

### 6.4 Connectors / detail

- No separate connector section. SAP, Odoo, Accounting, API and Solver integration are mentioned only in the scope note (§9), with “Not connected” badges.
- This prevents the page from presenting unintegrated modules as live built-in features.

---

## 7. Palette and status grammar

### 7.1 Front-page tokens

Define on `.page` in `homepage-editorial.module.css` (inherited by all child modules):

```
--fp-ink:        #262027;
--fp-ink-2:      #4C404E;
--fp-night:      #202027;
--fp-paper:      #EFEAE1;
--fp-paper-raised: #F6F2EA;  /* derived surface tint of #EFEAE1, not a new brand colour */
--fp-muted:      #C9C0B2;
--fp-gold:       #A67C1E;
--fp-rule:       #D8D0C2;   /* derived border tint of #EFEAE1, not a new brand colour or status */
--fp-gold-wash:  rgba(166,124,30,.10);
```

`#F6F2EA` and `#D8D0C2` are **not** HOVIN brand tokens. They are derived surface and
border tints of the cream token `#EFEAE1` — raised paper and a 1px rule respectively — and
must not be treated as new brand colours. Both already appear in the current marketing CSS
(e.g. `home-product-tour`, `home-hero-portfolio`, `homepage-editorial`, `home-hovin`), so the
`--fp-paper-raised` and `--fp-rule` aliases consume existing values rather than introducing
new ones.

Replace all `#251F28` with `#262027` (or `#202027` for the deepest band). Replace `#166534`, `#b0432f`, `#7A5C12`, `#3E5A3C`, `#8A4B2D`, `#6B5A34`, `#B7791F`, `#7B5C90`, `#C8BECA` with the tokens above.

### 7.2 Usage rules

| Token | Use | Never |
|---|---|---|
| `#202027` | deepest dark bands, stage-flow band, HOVIN band | body text on paper |
| `#262027` | headings, primary text, active chips, solid held badges | small text on `#202027` |
| `#4C404E` | secondary text on paper, rules on dark, outline badges | body text on dark |
| `#EFEAE1` | paper ground, text on dark, cover text | — |
| `#F6F2EA` | panels/cards on paper | — |
| `#C9C0B2` | secondary text on dark, decorative rules | small text on paper |
| `#A67C1E` | selection rules, key marks, borders, large numbers only | small text on paper or dark |
| `#D8D0C2` | 1px rules on paper | text |

- Gold is an accent, not a text colour. At `#A67C1E` on `#EFEAE1` contrast is 3.17:1; on `#262027` it is 4.19:1. Both pass for large text/UI, not for normal body text. Pair gold with ink text or use it as a border/mark.
- Gold coverage ≤10% of any surface.
- One shadow maximum: `0 18px 44px rgba(38,32,39,.10)` on paper; `0 18px 44px rgba(0,0,0,.35)` on dark.
- No `radial-gradient`, `repeating-linear-gradient`, metallic sheen or glossy overlay. The only gradient allowed is the hero photo scrim.

### 7.3 Status grammar without banned colours

Use shape + weight + label, never hue alone.

| State | Light ground | Dark ground | Leading mark |
|---|---|---|---|
| Ready | transparent, 1px `#4C404E`, text `#262027`, 10px/800 | transparent, 1px `#C9C0B2`, text `#EFEAE1` | 6px hollow square |
| Matched / Verified / ETA | transparent, 1px `#A67C1E`, text `#262027` | transparent, 1px `#A67C1E`, text `#EFEAE1` | gold ✓ |
| Held / Exception | solid `#262027`, text `#EFEAE1` | solid `#EFEAE1`, text `#202027` | 6px gold square |
| Blocked | solid `#202027`, 1px `#A67C1E`, text `#EFEAE1` | solid `#202027`, 1px `#A67C1E`, text `#EFEAE1` | `!` glyph |

- Held is the heaviest badge because it needs attention. Matched is quiet. Ready is a neutral outline.
- Variance numbers: ink 800 + gold underline + accessible “short by N units”. No red.
- Do not use colour alone for any state; every badge has a text label.

### 7.4 Dark theme mapping

| Token | Light | Dark |
|---|---|---|
| paper | `#EFEAE1` | `#202027` |
| raised | `#F6F2EA` | `#262027` |
| ink | `#262027` | `#EFEAE1` |
| ink-2 | `#4C404E` | `#C9C0B2` |
| rule | `#D8D0C2` | `#4C404E` |
| gold | `#A67C1E` | `#A67C1E` |

The hero photo and dark bands stay dark in both themes. Status badges invert per §7.3.

---

## 8. Typography, spacing and accessibility

### 8.1 Type scale

| Role | Size / line-height | Weight | Notes |
|---|---|---|---|
| Hero h1 | clamp(38, 5.6vw, 64) / 1.05 | 400 | serif, −0.04em, unchanged |
| Section h2 | clamp(26, 3.2vw, 38) / 1.08 | 500 | serif, −0.02em |
| Stage h3 | clamp(20, 2.2vw, 28) / 1.12 | 500 | serif, −0.015em |
| Panel title | 15 / 1.2 | 600 | serif |
| Body | 14 / 1.55 | 400 | 15/1.6 on mobile |
| Small body | 13 / 1.5 | 400 | — |
| Label | 10 / 1.2 | 800 | mono, uppercase, .08em |
| Micro | 9.5 / 1.2 | 800 | mono, uppercase, .06em, non-essential only |
| Number | 13 / 1.2 | 700 | tabular-nums |
| Total | 18–20 / 1.1 | 800 | tabular-nums |

- Essential text never below 10px. The old 8.5px ledger header is raised to 10px.
- Display font: `var(--hv-serif)` (Iowan Old Style, Baskerville, Times New Roman). UI font: existing sans. Mono: `var(--font-mono)`.
- Line length: body ≤62ch, rationale ≤52ch, scope note ≤84ch.

### 8.2 Spacing

- Base unit 4px. Scale: 4, 8, 12, 16, 24, 32, 48, 64.
- Section vertical padding: `clamp(40px, 6vw, 72px)`.
- Panel padding: 12px/16px. Card padding: 24px desktop, 20px tablet, 16px mobile.
- Grid gaps: 8px chips, 12px panels, 16px card body, 24px major columns.
- Max content width: 1180px (editorial), 1240px (directory grids).

### 8.3 Contrast (WCAG AA)

| Pair | Ratio | Use |
|---|---|---|
| `#262027` on `#EFEAE1` | 13.29:1 | body/headings |
| `#4C404E` on `#EFEAE1` | 8.15:1 | secondary text |
| `#262027` on `#F6F2EA` | 14.27:1 | panel text |
| `#4C404E` on `#F6F2EA` | 8.74:1 | panel secondary |
| `#EFEAE1` on `#202027` | 13.51:1 | dark band text |
| `#C9C0B2` on `#202027` | 8.99:1 | dark secondary |
| `#A67C1E` on `#EFEAE1` | 3.17:1 | large text/UI only |
| `#A67C1E` on `#262027` | 4.19:1 | large text/UI only |

Gold small text is banned. Use ink text with gold border/mark instead.

### 8.4 Targets, focus and keyboard

- All interactive elements: min 44×44px. Property chips, plan rows, ledger exception rows, tabs, HOVIN buttons, text links, close button.
- Focus-visible: 2px solid `#262027` with 2px offset on light; 2px solid `#EFEAE1` on dark. Inside panels use `outline-offset:-2px` to avoid clipping.
- Never `outline:none` without a replacement.
- Keyboard map:
  - Property group: Tab to each chip, Enter/Space select.
  - Plan rows: Tab, Enter/Space select.
  - Exception rows: Tab, Enter/Space expand/collapse; focus stays on the row; Close returns focus to the row.
  - Stage tabs: Arrow keys move, Home/End jump, Enter/Space activate.
  - HOVIN capability buttons: Tab, Enter/Space.
- No focus trap, no custom modal.
- ARIA: `aria-pressed` for toggles, `aria-expanded`/`aria-controls` for the exception drawer, `aria-current="step"` for stage tabs, `role="group"` for the property selector, one `aria-live="polite"` summary per interactive region.
- Hidden exec panel: `inert` + `aria-hidden="true"` until revealed. Reduced motion removes both.
- Heading order: h1 hero → h2 exec → h3 panels → h2 stage flow → h3 cards → h2 HOVIN → h2 secondary sections. No skipped levels.

### 8.5 Reduced motion

- Honor both `useReducedMotion()` and the CSS media query.
- Hero: static stack, no transforms, no sticky.
- Stage flow: normal list, no transforms.
- HOVIN: static, no pinning, no slot transitions.
- Supplier strip: static grid, no marquee.
- Smooth scroll off. All `will-change` removed.

### 8.6 Arabic RTL

- Use logical properties everywhere: `margin-inline`, `padding-inline`, `inset-inline-start`, `border-inline-start`, `text-align:start/end`.
- Mirror the exec grid automatically under `dir="rtl"`: plan on the right, variance on the left. Do not hard-code `left/right`.
- Numbers, currency, document IDs and Tax UUID: wrap in `<bdi dir="ltr">`.
- Flip motion is vertical; no direction-dependent horizontal transform.
- HOVIN slot motion: vertical, so no RTL sign change needed. If any horizontal arrow remains, mirror it.
- The app hardcodes `lang="en"` initially; verify RTL by pixels with `hv_locale=ar`, not by DOM lang alone.
- Test 390px RTL and 1280px RTL. Check that the gold selection rule moves to the inline-start side and that table headers align to start/end correctly.

---

## 9. Scope disclosure and not-connected modules

Exactly one block, `HomeScopeNote`, immediately before the footer.

Layout:
- Max 1180px, paper ground, top rule `#D8D0C2`, padding 24px/40px.
- h2: “Data and integration scope” / `«نطاق البيانات والتكامل»` — 13px mono uppercase, 800, `#4C404E`.
- Two columns desktop (1 column ≤720px):
  - **What this page shows**: “Illustrative procurement screens using sample data. Property names, document numbers, totals, VAT, ETA and Tax UUID values are examples, not live records.”
  - **Not connected yet**: `Solver engine integration`, `SAP`, `Odoo`, `Accounting`, `API connectors`. Each with a “Not connected” outline badge. One line: “The Solver view illustrates decision logic; the production solver and its scope are not integrated on this page.”
- This is the only place sample data and unintegrated modules are mentioned. No other widget repeats a sample note.

Remove:
- `panelNote` in the exec plan panel.
- “Illustrative invoice” wording.
- “Sample data · not a live screen” banners.
- PARTIAL / PLANNED / Scope review tags.
- “ETA fields are shown as a sample match” and similar per-widget caveats.
- The `SupplierNetwork` repeated “Status: Directory listed” if it appears more than once.

Keep:
- One registry basis line and one ownership line in the supplier section (not sample-data disclaimers).
- The single scope note.

---

## 10. Content guardrails

- **Ruling (a): pricing-mechanism language.** Remove any pricing-mechanism wording from front-page copy; do not add a sentence describing how the product is priced.
- **No banned legacy title.** Use “The plan before spend.” or “Decision view”.
- **No promised savings or guaranteed outcomes.** Do not say “save”, “savings”, “guaranteed settlement”, “cheapest”. Use “lowest valid total among the compared sample offers within the 5-day window” and “matched”, “held”, “ready”.
- **Vendor identity**: masked in Request and Approve. Released only as “Awarded supplier” at Order. No supplier name printed on the public front page.
- **ETA**: show “Matched · ETA” and a Tax UUID sample; never imply settlement has occurred.
- **Approval**: “Agents execute only after both approvals are recorded.” No implication that the page can approve on its own.
- **No shiny repeated pattern**: flat fills, 1px rules, one shadow. No decorative gradients.

---

## 11. Assumptions and OPEN items

### Assumptions

- A1. “The dashboard’s main first card” means the stage-02 dashboard’s first card. The exec plan-lines panel is separately redesigned by §2.
- A2. The five HOVIN tokens are the complete front-page palette; `#F6F2EA` and `#D8D0C2` are derived surface/border tints of the cream token `#EFEAE1`, not new brand colours, and already appear in the current CSS.
- A3. All figures are sample data; no production Solver output is available in this pass.
- A4. The front page supports the existing `data-theme` dark mode; the mapping in §7.4 is required.
- A5. Arabic strings in §2.6 are draft copy and need a native review.
- A6. The hero image `/atelier-lobby.jpg`, its crop and the head composition stay unchanged.

### OPEN

1. **Top nav direct links.** `site-nav.tsx` is outside the allowed file list. Add direct Hotels/Suppliers top-level links only with owner approval; otherwise the hero CTAs are the direct paths.
2. **Retire `HomeSlideCarousel`.** This spec removes it from the page and absorbs its moments into stages 02/05. Confirm the owner does not want a separate two-card band. If retained, it must use the identical StageCard frame and vertical flip, never a horizontal carousel.
3. **Real Solver data.** If real output becomes available, replace the sample totals and remove the “illustrative” wording from the scope note. Do not add savings claims.
4. **Ruling (d) — confirmed.** The stage-02 dashboard’s main first card is the Decision card (§4.3); no alternative interpretation remains.
5. **Dark theme.** Confirm the front page must render under `data-theme="dark"`; if not, the dark mapping can be deferred.
6. **Arabic review.** Native review of the new labels, especially “Held — 1 exception”, “Exception review” and the scope note.
7. **Supplier identity.** Confirm that stages 01–02 must mask supplier identity and stage 03 may show “Awarded supplier” without a name.
8. **ETA/Tax UUID format.** Confirm the production format before showing any non-sample value.
9. **Supplier network heading.** The current “biggest supplier network” claim is unverified; consider “The supplier network for Egyptian hospitality”. Not required by the brief, but flagged.
10. **Global chrome.** Any nav/footer change beyond the front-page files is out of scope for this pass.

---

## 12. Handoff checklist

### Files to change

| File | Work |
|---|---|
| `components/marketing/homepage-editorial.tsx` | Remove `HomeSlideCarousel` import/render. Remove `belowStage={<HomeSupplierStrip …/>}`. Reorder: hero → stage flow → HOVIN → audience → category strip → supplier network → scope note. Rewrite `HomeScopeNote` as the single two-column disclosure. Move `HomeSupplierStrip` into `SupplierNetwork`. |
| `components/marketing/home-hero-portfolio.tsx` | Replace the banned legacy title with “The plan before spend.” Remove the plan-panel sample note. Add subline, property selector, ribbon, plan table, why panel, variance ledger with exception drawer, net/VAT/ETA panel, approval bar. Use the §2.1 formulas. Remove `#166534`/`#b0432f` status classes. Add skip link/focus target. Keep hero head and image unchanged. |
| `components/marketing/home-hero-portfolio.module.css` | Add `--fp-*` tokens or consume them from `.page`. Implement the 7fr/5fr grid, 44px rows, status grammar, 1280/1024/390/320 breakpoints, short-viewport internal scroll, reduced-motion static stack, flip transforms. Remove old green/red/held tokens. |
| `components/marketing/home-product-tour.tsx` | Refactor to the five-stage vertical flip deck. Use one StageCard frame. Replace mocks: stage 01 request, stage 02 Decision dashboard with the changed first card, stage 03 order, stage 04 GRN, stage 05 reconcile. Use the §2.1 dataset. Mask supplier in 01–02. Remove sample notes and green/brown tones. Add tab keyboard map. Reduced-motion list. |
| `components/marketing/home-product-tour.module.css` | Implement the identical StageCard frame, dark band + paper ground, vertical translate/rotateX (capped), sticky viewport, 1280/1024/390/320 breakpoints, reduced-motion list. Remove old `data-tone` green/brown styles. |
| `components/marketing/home-slide-carousel.tsx` + `.module.css` | Remove from the page composition. Leave the files unused or delete only after owner approval. If retained, refactor to StageCard + vertical flip and change the dashboard first card per §4.3. |
| `components/marketing/home-hovin.tsx` + `.module.css` | Add the four-step evidence rail (Barcode/Camera/Exception/Ready). Normalize palette. Use `100svh`. Replace horizontal phone-slot motion with vertical 16px + opacity. Mobile 2×2 rail. Keep the three capability buttons. |
| `components/marketing/home-hovin-screens.tsx`, `home-hovin-camera.tsx` + CSS | Palette normalization only if the screens still use `#B7791F`, `#7B5C90`, `#C8BECA` or other off-token hues. No structural change unless a front-page defect requires it. |
| `components/marketing/home-scroll-story.tsx` + `.module.css` | De-emphasise the category strip: remove the dark band, smaller heading, paper ground, 3/2-column grid, one intro line, single fade. No other structural change. |
| `components/marketing/homepage-editorial.module.css` | Add page-level `--fp-*` tokens. Restyle `HomeAudience`, `SupplierNetwork`, `HomeScopeNote`, category strip support, supplier static grid. Remove repeated sample-note styles. |
| `app/globals.css` | Only if a front-page-scoped selector is needed (e.g. `html:has(.page) { overflow-x: clip; }`). Do not add global palette overrides. |
| `app/(marketing)/page.tsx` | No change expected. Verify props still match after the supplier strip move. |
| `components/marketing/site-nav.tsx` | **OPEN** — do not touch without owner approval. |

### QA acceptance checklist

- [ ] 1280×800, 1280×720, 1024×768, 390×844, 320×568 all render without horizontal scroll.
- [ ] Hero image and head composition unchanged at rest.
- [ ] First scroll below the hero flips vertically into the executive view; no section in between.
- [ ] Exec view settles fully; never rests at 90°; no clipped text, badges or focus rings.
- [ ] Reduced motion: hero and stage flow are static stacks; no sticky, no transforms.
- [ ] Stage cards 01–05 share identical desktop size, padding, radius, header bar and body grid.
- [ ] Stage-02 dashboard first card is the Decision card, not the old property/amount row.
- [ ] Property, line and exception interactions update the rationale, variance and approval status as specified.
- [ ] 44px targets everywhere; focus-visible visible; full keyboard operation; no focus trap.
- [ ] WCAG AA contrast; gold never used for small text.
- [ ] No green, blue, indigo or red anywhere on the front page.
- [ ] No `#251F28`; palette is the five tokens plus `#C9C0B2`/derived neutrals.
- [ ] No shiny/repeated gradient pattern; flat fills, 1px rules, one shadow.
- [ ] HOVIN rail reads Barcode → Camera → Exception → Ready; phone screens still switch.
- [ ] One consolidated scope note; no repeated sample-data banners or PARTIAL/PLANNED tags.
- [ ] SAP, Odoo, Accounting, API and Solver integration appear only as “Not connected” in the scope note.
- [ ] No pricing-mechanism wording anywhere (ruling (a)).
- [ ] No banned legacy title string.
- [ ] No savings promise, “cheapest” claim or guaranteed settlement.
- [ ] Supplier identity masked in Request/Approve; “Awarded supplier” only from Order.
- [ ] Arabic RTL mirrored correctly at 390 and 1280; numbers/IDs remain LTR.
- [ ] Native Arabic copy review completed.
