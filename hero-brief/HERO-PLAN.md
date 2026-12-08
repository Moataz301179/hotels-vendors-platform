# HERO-PLAN — Dark homepage hero for HotelsVendors

Status: plan only. No code changed, no build run, nothing deployed.

I read `hero-brief/BRIEF.md` in full. I also read the current hero
(`components/marketing/home-hero-collage.tsx`), its wiring
(`components/marketing/homepage-editorial.tsx`, `app/(marketing)/page.tsx`),
the supplier-mark source (`lib/registry/registry-supplier-logos.ts`), and the
seven image dimensions from the files.

One limitation stated up front: **this model cannot view images.** I could not
read `template.png`, `ref-board-dark.png`, or `ref-live-dark.png`. The
composition below is specified from the brief's words, the files' real
dimensions, and the template's 2160×1564 frame. The exact slot order and
vertical offsets are the one part that must be checked against `template.png`
at review before I build. See §5.8.

---

## 1. Style picked from awesome-design-md

**Picked style: `bugatti`.**

**DESIGN.md read:**
`/root/.config/opencode/skills/awesome-design-md/design-md/bugatti/DESIGN.md`
(also read the skill index and `references/style-selection.md`).

**Why it fits a dark, premium, hotel-procurement hero:**

- Near-black canvas (`#000000` in the library) with white type and photography
  as the only voltage. The owner's photographs are the product; Bugatti's whole
  system is built to let photography carry the page and keep chrome out of the
  way.
- Weight 400–500 only, no bold, emphasis by size and wide tracking. That gives
  a calm, engineered, expensive read rather than a generic SaaS hero.
- No shadows, no card surfaces, no gradients, no accent chrome in the library.
  The brand's depth comes from the photographs and from black space. That is the
  closest library match to "show his photographs as they are."
- Hairline dividers, 0px photo containers, and pill-only buttons. The pill is
  already the CTA shape the brief requires for Hotels / Suppliers.
- Generous section rhythm (120px) and sparse grids fit a premium hotel audience,
  not a dense admin console.

**Styles considered and rejected:** Ferrari (cinematic and near-black, but its
single voltage is racing red, which the locked palette forbids); BMW (cream
canvas, corporate blue); Tesla (light showroom, electric blue); Stripe (light
canvas, indigo gradient mesh); Apple (photography-first but light canvas and
Action Blue). Bugatti is the only library style whose dark, monochrome,
photography-first discipline survives the mandated palette without tearing.

**Required deviations from the library, because the owner's brief overrides it:**

- The library has **no accent color**; the brief mandates **gold #B6923B** for
  hairlines/dots/rules on dark only. I will use gold exactly twice in the hero:
  a 1px rule above the registry band and a 3px dot before its caption. No gold
  text, no gold pill, no gold on any light ground.
- The library uses **no gradients**; the brief requires a **shading shift only
  while a face turns** (§3). It is zero at rest and clipped to the image box.
  This is the one literal tension in the brief; see §5.2.

**Fonts:** the Bugatti Display / Text / Monospace families are not available and
I will not add a dependency. I will use the project's existing Plus Jakarta Sans
(`--font-heading`, `--font-body`) and mono (`--font-mono`), and carry Bugatti's
structure instead of its typefaces: 500 max for display, 400 for body, uppercase
wide-tracked mono captions, no bold. The three-family split becomes two: sans
for headline/body, mono for registry and small captions.

**No global theme change.** The hero is always dark and is fully scoped under
`.hvhero`. The rest of the site keeps its current tokens, theme, nav, and
footer. This is an owner-approved exception to the repo DESIGN.md's "warm paper
public hero," limited to the homepage hero.

---

## 2. The dark hero composition

All values are CSS pixels at a 1440px desktop. The hero is centered inside a
1440px max width with 24px gutters.

### Ground and rhythm

- Section background: **#171615** (warm near-black, not the rejected cream).
- Top padding 44px; logo lockup; 30px; headline; 18px; subline; 28px; pills;
  48px; photo band; 44px; registry band; bottom padding 40px.
- No background image behind the copy, no gradient, no pattern, no decorative
  blob. The dark ground is flat. The only photographic surfaces are his seven
  files.

### Brand lockup

- Official white asset `public/logo-white.svg` (viewBox 91.66×21.15), rendered
  at **168×39px**, centered. It is the approved monochrome-white lockup for dark
  charcoal (repo DESIGN.md) and is not recolored. It replaces the suppressed
  `SiteNav` mark on `/`.
- `alt="HotelsVendors"`; the lockup is a link to `/`.

### Headline and subline

- Headline: the locked English string, exactly
  **"The full procurement system built for Egyptian hotels."**
  The existing Arabic string in `homepage-editorial.tsx` is preserved unchanged
  (it is existing sourced copy, not invented here).
  Type: `clamp(38px, 4.7vw, 68px)`, weight **500**, line-height **1.04**,
  letter-spacing **-0.015em**, color **#F7F5EE**, `max-width: 1080px`,
  centered, `text-wrap: balance`.
- Subline: the slogan exactly
  **"Know what you are spending before you spend it."**
  (existing Arabic preserved). Type: `clamp(16px, 1.35vw, 20px)`, weight 400,
  line-height 1.5, color **#B8B2A6**, `max-width: 560px`, centered,
  margin-top 18px.
- Mobile: headline 34–38px, subline 15–16px, max widths 340px / 320px.

### The two pills

Labels exactly **Hotels** (primary) and **Suppliers** (secondary); no arrow
glyphs, no icons, no extra copy. Links stay `/solutions/hotels` and
`/solutions/suppliers`.

- Shape: height 46px (44px mobile), padding `0 26px` (0 20px mobile),
  radius 999px, font 12px / weight 500 / uppercase / letter-spacing 0.14em
  (`--font-mono` for the label).
- Primary: transparent fill, 1px **#F7F5EE** outline, text **#F7F5EE**.
- Secondary: transparent fill, 1px **#57534E** outline, text **#B8B2A6**.
- Hover: primary background **#212125** (dark surface, not cream), text
  **#EFECE3**; secondary border **#B8B2A6**, text **#DDD7C8**.
- Focus-visible: 2px **#F7F5EE** outline, 2px offset (functional white ring,
  not gold).
- No cream pill fill: cream appears in the hero as text only, per constraint 5.

### The seven photographs as the opening band

The opening frame is **still**. The band has no rotation, no float, no hover
zoom, no timer, no animation. Cards are ordered left-to-right **m1 … m7**.

Desktop band: `display:flex; align-items:flex-start; justify-content:center;`
gap **14px**, max content width **1306px** (inside the 1440 shell), container
height **284px**. Each card is 0px radius, 1px **#2F2F35** outline drawn inside
the box (`outline-offset:-1px`), no shadow, `overflow:hidden`, matte **#18181B**
behind the image, `object-fit: contain` (full frame even under sub-pixel
rounding). No tint, no overlay, no filter.

| Card | File (w×h) | CSS width × height | Scale vs file | top offset |
|---|---|---|---|---|
| m1 buffet counter | 736×981 | 162×216 | 0.220 | 24px |
| m2 breakfast buffet | 736×1104 | 162×243 | 0.220 | 0px |
| m3 commercial kitchen | 736×1104 | 162×243 | 0.220 | 16px |
| m4 bathroom amenities | 736×1104 | 162×243 | 0.220 | 36px |
| m5 poolside lounger | 736×981 | 162×216 | 0.220 | 8px |
| m6 tabletop flat lay | 735×490 | 250×167 | 0.340 | 58px |
| m7 housekeeping linen | 736×920 | 162×202 | 0.220 | 20px |

Total card width **1222px** + 6 gaps = **1306px**; tallest bottom is m4 at
**279px** (container 284px). Every scale is below 1.00; no card is drawn at or
above its file size.

Below 1360px the band scales as a band through `--k` (width, height, gap and
offsets all multiply by `--k`), using media-query steps so nothing overflows:

| Viewport | `--k` | band width |
|---|---|---|
| ≥1360 | 1.00 | 1306px |
| 1200–1359 | 0.88 | 1149px |
| 1024–1199 | 0.74 | 966px |
| 900–1023 | 0.65 | 849px |
| 768–899 | 0.54 | 705px |
| ≤767 | grid, no `--k` | see below |

At ≤767px the band becomes a 2-column grid, each photo at its own natural
aspect (`width:100%; height:auto`, no crop, no fixed frame), 7 photos over 4
rows. The desktop band composition is not preserved on phones; no horizontal
scroll, no crop, no truncation.

Alt text for the band uses the brief's own descriptions ("Buffet counter",
"Breakfast buffet", "Commercial kitchen", "Bathroom amenities", "Poolside
lounger", "Tabletop flat lay", "Housekeeping linen") — these are given, not
invented. The motion stage is `aria-hidden="true"` with empty alt on its
duplicates.

### Where the registry band sits

Directly under the hero's motion stage (or directly under the still band when
motion is off), still inside the dark `.hvhero` section. Not a separate light
section; not a row of logo boxes.

- Top rule: 1px **#B6923B** gold, max-width 1120px, centered.
- Caption row: 3px gold dot + **REGISTRY** in 11px mono / 0.14em tracking /
  **#EFECE3**, centered, 20px below the rule.
- Marks: two rows of three, real names from
  `getHomepageCuratedSupplierMarks()`, first six only:
  **SinaCola Soft Drinks Company · Taiba Farms / Taiba Chicken ·
  Dainty Foods (Al-Tawheed Poultry Products) · Al-Arabia Co. (Farm Freez) ·
  Foodina (Ismailia Food Industries Co.) · El Marwa for Food Industries.**
- Type: 11px mono / uppercase / 0.12em tracking / **#B8B2A6**, centered,
  `white-space:nowrap` on desktop. Grid columns are `max-content` so no name is
  truncated and no two names can overlap. Row gap 10px, column gap 40px.
- No logos, no logo boxes, no placeholders, no invented marks. If the live
  source returns fewer than six, show only the real ones; never pad.
- Responsive: 2 columns at ≤900px, 1 column at ≤620px; below 620px names may
  wrap onto two lines instead of truncating. No ellipsis, no overlap.
- No supplier claim text in the hero. The existing directory-listing basis note
  stays in the `SupplierNetwork` section further down the page.

---

## 3. How the 360° turn is implemented

### Architecture

- The band in §2 is the **still opening frame**; it never rotates.
- After it, a separate pinned stage carries the motion. The band scrolls away
  normally; the stage is `position: sticky` at `top: 0` inside a tall pin. This
  is "after it, the motion turns one photograph at a time" and keeps "never the
  whole band at once."
- The **only driver is scroll position.** The existing timer-based interval and
  the duplicate `is-on`/`is-out` class path in the current file are removed.
- The stage exists only when motion is allowed: not `prefers-reduced-motion`,
  and viewport ≥768px. Below 768px, and under reduced motion, only the still
  band renders (it already shows all seven full frames). See §5.7.

### Constants

| Constant | Value |
|---|---|
| Perspective on the stage parent | **1300px**, `perspective-origin: 50% 50%` |
| Scroll distance per full turn (`PER`) | **640px** (≈900ms at ~700px/s normal scroll) |
| Incoming-face Z depth | **40px** |
| Lay-back rotateX peak | **10°** (within 8–12) |
| Turn direction | alternates per forward turn: +1, −1, +1, … |
| Pin height | `7 × 640px + 92vh` on desktop |
| Stage height | `100vh`; plate max width `min(460px × fw/fh, 100vw − 48px)` |

Each stage plate is sized from its own file aspect ratio with
`aspect-ratio: fw / fh` and a width cap, so the full frame shows and every plate
is downscaled:

| Face | File | Stage plate (w×h at 460 cap) | Scale |
|---|---|---|---|
| m1 | 736×981 | 345×460 | 0.469 |
| m2 | 736×1104 | 307×460 | 0.417 |
| m3 | 736×1104 | 307×460 | 0.417 |
| m4 | 736×1104 | 307×460 | 0.417 |
| m5 | 736×981 | 345×460 | 0.469 |
| m6 | 735×490 | 690×460 | 0.939 |
| m7 | 736×920 | 368×460 | 0.500 |

Each face wrapper fills the stage, centers its plate, and has
`transform-origin: 50% 50%`; because the plate is centered, its own vertical
centre is the rotation axis. `backface-visibility: visible` so the back of the
full-frame image reads as the back of the turning page (no painted backside, no
tint).

### Transform values through one +1 turn (t = 0, .25, .50, .75, 1)

Order is `rotateX(...) rotateY(...)` so the face spins on its own vertical axis
and the whole surface lays back in the parent frame.

| t | Outgoing face transform | Incoming face transform | Shade opacity |
|---|---|---|---|
| 0.00 | `rotateX(0deg) rotateY(0deg) translateZ(0)` | `rotateX(0) rotateY(0) translateZ(-40px)` | 0.00 |
| 0.25 | `rotateX(-7.07deg) rotateY(90deg) translateZ(0)` | `translateZ(-30px)` | 0.39 |
| 0.50 | `rotateX(-10deg) rotateY(180deg) translateZ(0)` | `translateZ(-20px)` | 0.55 |
| 0.75 | `rotateX(-7.07deg) rotateY(270deg) translateZ(0)` | `translateZ(-10px)` | 0.39 |
| 1.00 | `rotateX(0deg) rotateY(360deg) translateZ(0)` | `translateZ(0)` | 0.00 |

- The `rotateX` value is `-10° × sin(π·t)`: flat at rest, maximum lay-back at
  the halfway point, flat again at the end.
- Only the **incoming** face carries Z: `translateZ(-40px × (1−t))`, coming
  forward as the turn completes. The outgoing face stays on the plane
  (`translateZ(0)`); the depth belongs to the incoming face.
- Direction −1 negates every `rotateY` angle and mirrors the shade sweep;
  `rotateX` is unchanged.
- At t=1 the outgoing face is back on the plane and the incoming is at Z=0. The
  active/incoming flags swap on the snap, with the outgoing hidden, so the next
  photo "takes its place."

### Shading element and clipping

- One `<span aria-hidden>` **inside each outgoing plate**, absolutely
  `inset:0`, so it is clipped by the plate's `overflow:hidden` to the image box.
  It is never painted across the section width.
- It is a soft specular band, not a tint:
  `linear-gradient(90deg, rgba(247,245,238,0) 0%, rgba(247,245,238,.22) 50%, rgba(247,245,238,0) 100%)`,
  `background-size: 220% 100%`.
- Sweep: `background-position` moves from `-120% 0` at t=0 to `220% 0` at t=1;
  direction follows the turn sign.
- Element opacity is `0.55 × sin(π·t)` (peaks at mid-turn) and is exactly 0 at
  rest. No persistent overlay, no filter, no tint.
- The incoming face gets no shade.

### Scroll, settle, snap, overshoot

- Cache `pin.offsetTop`, `innerHeight` and `PER`; on passive scroll compute
  `progress = clamp((scrollY − pinTop) / PER, 0, 7)`, write transforms in a
  single `requestAnimationFrame`. No layout reads per frame. Recompute the cache
  on resize. Clean up listeners on unmount.
- Turn index is `floor(progress)`; sign is `+1` for even indices, `−1` for odd.
  Scrolling back scrubs the same turn backward at scroll speed.
- On scroll idle for **150ms**, settle: animate `progress` to
  `Math.round(progress)` over **260ms** with
  `cubic-bezier(.16,1,.3,1)` (ease-out), then write the exact integer
  transform. This guarantees it never rests half-turned.
- Then one overshoot: **3°** past the resting angle in the settle direction over
  **90ms** ease-out, back to 0 over **130ms** ease-in-out. Once only; no second
  bounce. Any new scroll cancels the settle and the overshoot and resumes scrub.
- At progress 7 the last face rests; further scroll releases the pin. Scrolling
  back reverses through the same faces.
- No timer, no autoplay, no keyframes, no other animated element inside the
  hero. The only other transitions are the pill hover/focus states and the
  settle/overshoot itself.
- Reduced motion: no pin, no scroll listener, no stage; the still band is the
  final presentation. This satisfies the repo's accessibility rule without
  competing with the owner's motion when motion is allowed.

---

## 4. Files changed and exact palette mapping

### Files

| File | Change |
|---|---|
| `components/marketing/home-hero-collage.tsx` | Rewrite the hero internals: dark ground, still band, scroll-scrubbed 360° stage, registry band, reduced-motion fallback. Keep the same exported component name and props so no caller changes. Remove the timer effect and the invented `LINES` captions; keep the inline scoped `<style>` pattern already used by the file. |
| `hero-brief/HERO-PLAN.md` | This plan. |
| `components/marketing/homepage-editorial.tsx` | **No change required.** It already passes `headline`, `subline`, `primary`, `secondary`, `marks`, and `belowStage`; the hero slices the first six real marks. |
| `components/marketing/hide-on-home.tsx` | **No change.** `SiteNav` stays suppressed on `/`; the hero's own white lockup replaces it. |
| `app/globals.css` / theme tokens | **No change.** No global palette or theme flip; the hero is isolated and dark regardless of the site theme. |

No new dependency, no new font, no new image asset, no new route. The seven
photographs stay at `public/hv-hero/m1…m7.jpeg`.

### Palette tokens (exact approved hex only, no substitutes)

Scoped under `.hvhero`:

| Token | Hex | Role in the hero | Limits |
|---|---|---|---|
| `--hv-hero-ground` | **#171615** | Section ground, flat dark canvas | Never a light surface |
| `--hv-hero-surface` | **#18181B** | Photo matte behind `contain`; no visible card fill | Small surface only |
| `--hv-hero-surface-2` | **#212125** | Primary pill hover fill; stage plate matte | Small surface only |
| `--hv-hero-line` | **#2F2F35** | Photo outline, stage hairline, dividers | Non-text only |
| `--hv-hero-line-2` | **#57534E** | Secondary pill outline; faint non-text rule if needed | **Never body text** (≈2.8:1 on #171615) |
| `--hv-hero-ink` | **#F7F5EE** | Headline, primary pill text/border, logo-equivalent, focus ring | Text/small chrome |
| `--hv-hero-ink-strong` | **#EFECE3** | Registry caption, primary pill hover text | Text |
| `--hv-hero-ink-muted` | **#DDD7C8** | Secondary pill hover text, secondary captions | Text |
| `--hv-hero-ink-soft` | **#B8B2A6** | Subline, secondary pill text, registry names | Text |
| `--hv-hero-gold` | **#B6923B** | 1px rule above registry; 3px registry dot | **Decorative only**, dark ground only; never text, never on light |

Contrast checks: #F7F5EE on #171615 ≈ 16:1; #B8B2A6 ≈ 8:1; #DDD7C8 ≈ 12:1;
gold ≈ 5.5:1 but used only as a hairline/dot, not text. No color-only state is
used for meaning.

The existing `homepage-editorial.tsx` Arabic headline/subline are preserved as
they are; only the English locked strings are asserted here.

---

## 5. What I believe cannot be met, stated plainly before building

1. **The images were not visually inspected.** This model has no image input.
   I could not verify `template.png`, `ref-board-dark.png` or `ref-live-dark.png`
   by eye. The composition in §2 is concrete but derived from the brief's words
   and the files' dimensions, not from seeing the template. **The slot order and
   offsets must be checked against `template.png` at review; if they differ, I
   adjust the band table before building, not after.**
2. **"No overlay/gradient on his photographs" vs. the required turn shading.**
   Constraint 4 forbids any gradient on the photographs; the motion section
   requires "a light shift across the face as it turns, clipped to the image
   box." I resolve this as: the gradient exists **only while a face turns**, is
   clipped to the plate, and is exactly zero at rest. If the owner means no
   gradient at any moment, the turn cannot have its curl shading and I will
   remove it; the 360° rotation alone will look flatter.
3. **"Registry band with real supplier names" vs. "buyer-facing surfaces never
   name a supplier before an award."** These conflict on their face. I treat the
   public homepage registry band as a **public directory listing**, not a live
   requirement/quote surface, and keep the existing "directory listed, not a
   partnership" basis note further down the page. If constraint 10 is meant to
   cover the public homepage too, the hero cannot name suppliers and constraint
   8 cannot be met; the owner must choose.
4. **"Two rows of three" cannot hold at phone widths** without truncating or
   overlapping names. Desktop is exactly 2×3; at ≤900px it becomes 2 columns,
   at ≤620px 1 column with wrapping. Names are never truncated or overlapped.
5. **"Only one motion on the page" cannot literally hold** because other
   homepage sections already animate (`HomeSolverDemo`, `HomeSlideCarousel`,
   `HomeDecisionView`, `HomeProductTour`, `HomeCategoryStrip`, `HomeHovinSection`).
   I interpret it as **one motion inside the hero**: the band, copy, pills and
   registry are still; the only hero animation is the scroll turn. If the owner
   means the whole page, that is a separate change to those sections and is
   outside this hero brief.
6. **Bugatti's typefaces and pure-black canvas are not usable as written.** The
   Bugatti Display/Text/Mono families are unavailable; adding them is a new
   dependency and the repo DESIGN.md names Plus Jakarta Sans. I adapt the
   structure (weights, tracking, uppercase mono captions, photography-first
   chrome) to the existing fonts and to the mandated #171615 ground. This is an
   adaptation, not a failure of the brief.
7. **Mobile motion is an assumption.** The 360° pinned stage runs at ≥768px.
   Below 768px and under `prefers-reduced-motion` the still band is shown. This
   avoids a sticky 3D stage on small phones and respects accessibility. If the
   owner wants the turn on phones too, I can enable it, but it will cost scroll
   length and smoothness. Please confirm.
8. **The template arrangement is unverified** (see 1). The band's 1306px width,
   per-card sizes and top offsets are a balanced default from the files'
   aspect ratios. They are not a claim to have matched the screenshot
   pixel-for-pixel.
9. **"Drawn size" is interpreted as CSS pixels.** Every band card and every
   stage plate is below its file's CSS pixel width/height at 1×. On a 2× display
   the device pixels can exceed the file for the largest plate (e.g. m6 at
   690×460 CSS becomes 1380×920 device pixels vs 735×490 file pixels). If the
   owner means device pixels at 2×, the stage must be roughly halved and the
   hero loses its large-photo presence; that is a different design. Please
   confirm the intended measurement.
10. **The exact "brand title" reading is an assumption.** I read "brand title
    big" as the locked headline at hero scale, with the official white lockup
    above it as the brand mark. If "brand title" was meant to be a large
    HOTELSVENDORS wordmark and the locked sentence smaller, that is a different
    hierarchy; say so before build.
11. **Live registry data can change.** The band takes the first six real names
    from `getHomepageCuratedSupplierMarks()`. If the source returns fewer than
    six with the current data, the band shows fewer; it will never invent or
    pad a name.

Build nothing until this plan is reviewed.
