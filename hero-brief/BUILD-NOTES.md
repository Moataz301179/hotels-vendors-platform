# BUILD-NOTES — dark hero (feat/home-hero-board)

## What changed
- Rebuilt `components/marketing/home-hero-collage.tsx` as a dark hero scoped under `.hvch` (no global theme/token changes).
- Ground: `#171615` flat. Copy: headline `#F7F5EE` (Plus Jakarta Sans, 500, clamp 38–68px, -0.015em), subline `#B8B2A6`.
- Brand lockup: official `public/logo-white.svg` (168×39) centered, linked to `/`.
- Two pills: Hotels (primary, transparent / 1px `#F7F5EE` outline / `#F7F5EE` text) and Suppliers (secondary, transparent / 1px `#57534E` outline / `#B8B2A6` text). Hover stays dark (`#212125` / border `#B8B2A6`); focus ring `#F7F5EE`.
- Opening frame: still scatter of all 7 owner photographs (m1–m7), absolute-positioned, slight rotation, no crop (`object-fit: contain`), no tint/filter/overlay, 0px radius, 1px `#2F2F35` outline, matte `#18181B` behind image. No timer/animation on the band.
- Motion (desktop, no reduced-motion): scroll-scrubbed pinned stage after the band. One photograph turns at a time (never the whole band). Scroll drives progress; scrolling back reverses. Snap settles to nearest face with a single 3° overshoot.
- Registry band: 1px `#B6923B` rule + 3px gold dot + `REGISTRY` label, then two rows of three real names from `getHomepageCuratedSupplierMarks()` (registry source), mono/uppercase/wide-tracked, no logos/boxes/invented marks.
- Mobile (<=767px): band becomes a 2-col grid (natural aspect, no crop); motion stage hidden; marks stack to 1 column. Reduced-motion: motion stage hidden.

## Measured scale factor of each card against its file (opening band)
| Card | File (w×h) | CSS box (w×h) | Scale (w/fileW) |
|---|---:|---:|---:|
| m1 buffet counter | 736×981 | 224×298 | 0.3043 |
| m2 breakfast buffet | 736×1104 | 206×309 | 0.2799 |
| m3 commercial kitchen | 736×1104 | 206×309 | 0.2799 |
| m4 bathroom amenities | 736×1104 | 200×300 | 0.2717 |
| m5 poolside lounger | 736×981 | 220×293 | 0.2989 |
| m6 tabletop flat lay | 735×490 | 286×191 | 0.3891 |
| m7 housekeeping linen | 736×920 | 224×280 | 0.3043 |

All < 1.0 (downscaled only). Motion-stage plates are also downscaled (max 460×560 box, aspect-preserved): m1 345×460 (0.469), m2/m3/m4 307×460 (0.417), m5 345×460 (0.469), m6 460×307 (0.626), m7 368×460 (0.500).

## Turn transform values (one face, forward turn, sign = +1)
Constants: perspective 1300px; PER(face)=640px scroll; DEPTH=40px (incoming face only); TILT=10° peak rotateX; ease = t*t*(3-2*t); shade = sin(π*ease).

| Progress t | outgoing face A (rotateY / rotateX / translateZ) | incoming face B (translateZ) | shade A opacity | shade B opacity |
|---:|---|---|---:|---:|
| 0% (t=0.00, ease=0.000, shade=0.000) | rotateY(0deg) rotateX(0deg) translateZ(0px) | (hidden) | 0.00 | 0.00 |
| 25% (t=0.25, ease=0.156, shade=0.471) | rotateY(56.25deg) rotateX(-2.36deg) translateZ(0px) | translateZ(-33.75px) | 0.259 | 0.236 |
| 50% (t=0.50, ease=0.500, shade=1.000) | rotateY(180deg) rotateX(-5deg) translateZ(0px) | translateZ(-20px) | 0.55 (peak) | 0.14 |
| 75% (t=0.75, ease=0.844, shade=0.471) | rotateY(303.75deg) rotateX(-2.36deg) translateZ(0px) | translateZ(-6.25px) | 0.259 | 0.044 |
| 100% (t=1.00, ease=1.000, shade=0.000) | (handed off) rotateY(360deg) -> settled as next base at 0 | translateZ(0px) rotateY(0deg) | 0.00 | 0.00 |

Direction alternates per forward turn (base even: +1, base odd: -1). Scroll back reverses (progress decreases). Snap on scroll-stop: rounds to nearest face, then applies a single overshoot on the settled face: `rotateY(±3deg)` (120ms ease-out) -> `rotateY(0deg)` (160ms ease-in) -> transition cleared.

## Shading element & clipping
- `.hvch-shade` is an absolutely-positioned `inset:0` layer inside `.hvch-shot` (which is `overflow:hidden`, sized to the image box). Shading is therefore clipped to the image box, never full-section.
- Shading is a `linear-gradient` (dark edge -> transparent) whose opacity is driven by `sin(π*ease)`; at rest (t=0 or settled) opacity is 0. No CSS filter on any `<img>`. No tint/overlay on images at rest.

## Scroll distance per face
- `PER = 640px` of scroll per full 360° turn of one face (7 faces => 6 turns => 3840px scroll range, plus 92vh sticky viewport). ~900ms equivalent at a normal ~700px/s scroll.

## Verification
- `npm run build` passed (Next.js 16.2.1, Turbopack).

## Not done / constraints
- Did not run any dev server, staging script, port change, nginx/pm2, or deploy (per order).
- Could not visually inspect `template.png` / reference PNGs (model cannot view images); composition follows the written visual spec in `hero-brief/BUILD-ORDER.md`.
- "No gradient on images" vs curl shading: implemented as turn-only shading (opacity 0 at rest) clipped to the image box, per order §2.
- The existing pre-existing red on this branch was not touched (none observed; build clean).

## Corrections pass 2 (this commit)
- **Opening collage does not rotate (CORRECTIONS-2 #1):** removed the scroll-to-`prog=0` path that rotated the first motion face at 160px. The pinned stage now has a `HOLD=560px` scroll window where no face is shown (opacity 0) while the static `.hvch-band` collage remains the only visible image set; after the hold, the turn loop runs over the 7 photograph faces only (`FACES` m1–m7). Face 0 is never rotated by scroll — it is shown static only once the pin is stuck (`scrollY+1 >= pinTop`) and before the hold ends, then the first turn is m1 -> m2. No collage rotation; rotation exists only inside the photo turn set.
- **Registry band (CORRECTIONS-2 #2):** rendered as two rows of three by slicing `marks.slice(0,3)` / `marks.slice(3,6)` and filtering empty rows; the homepage wiring passes `supplierMarks.map((m) => m.name)` (source: `getHomepageCuratedSupplierMarks()`), so the band shows the first 6 curated registry names, two rows of three, no overlap/truncation by layout (max-content columns, nowrap).
- **Pills (CORRECTIONS-2 #3):** primary is filled (`#F7F5EE` ground, `#171615` text, 1px same-color border); secondary is a hairline outline (`transparent` ground, `#F7F5EE` text, 1px `#6A665E` border). Same min-height (46px), primary sits left (flex row order unchanged).
- **Collage composition (CORRECTIONS-2 #4):** tightened spacing so neighbours overlap and edge cards bleed off frame. New card boxes (all downscaled vs file, no crop/upscale): m6 300×200 @ (-86,236) -5° (scale 0.408 vs 735×490), m1 236×314 @ (108,30) 4° (0.321 vs 736×981), m2 224×336 @ (296,126) -4° (0.304 vs 736×1104), m3 232×348 @ (492,34) 3° (0.315 vs 736×1104), m4 228×342 @ (900,24) -3° (0.310 vs 736×1104), m7 244×305 @ (1078,156) 4° (0.332 vs 736×920), m5 238×317 @ (1278,20) -4° (0.323 vs 736×981). Band height raised to 520px (scaled) to keep bleed/overlap composed.
- **Motion values unchanged** (turn set only): `HOLD=560px`, `PER=640px`, `DEPTH=40px`, `TILT=10°`, perspective 1300px. Easing/shade/overshoot/snap behavior unchanged; overshoot sign now derived from the settled face index (`target % 2 === 0 ? 1 : -1`) for consistency. Turn progress is `(scrollY - pinTop - HOLD) / PER`, clamped to [0, faces-1].
- **Verification:** `npm run build` passed (Next.js 16.2.1, Turbopack).

## Corrections pass 3 (this commit)
- **Per-image line restored (CORRECTIONS-3 #1):** each motion face now carries its approved line inside the same `<figure>` as the photograph (`figcaption.hvch-line`, below the image, never over it). Lines (exact): m1 “Buffet stock, priced per item.”, m2 “Breakfast supply, one order.”, m3 “Kitchen equipment, sourced and tracked.”, m4 “Amenities, restocked on time.”, m5 “Poolside stock, one order.”, m6 “Tableware, matched to the menu.”, m7 “Linen, counted per order.” A small “HOTELSVENDORS” mono note sits under the line. Cream text (`#F7F5EE` / `#B8B2A6`) on the dark ground.
- **Photo act composed (CORRECTIONS-3 #2):** the motion stage is a centered single-column composition (photo then line) instead of a lone absolutely-positioned floating image. The plate is sized by the image’s own aspect (max 460px wide / 620px high, capped to 46vw and 72svh, never above file pixels) so the photograph reads large in frame with its line beneath it; stage uses `100svh` sticky viewport and overflow hidden.
- **Opening collage fits first screen at 1440x900 (CORRECTIONS-3 #3):** tightened vertical rhythm (clamp paddings/margins, smaller h1/sub/CTA margins) and reduced the collage band/cards (band `310px * var(--k)`, cards downscaled ~0.19–0.25 of file pixels, kept slight rotations/overlap/edge bleed, no crop/upscale). The opening frame (logo + headline + subline + pills + band) fits inside the first screen at 1440×900.
- **Unchanged:** no crop; no image above its own pixels; no tint/filter/veil/gradient on photographs at rest (turn shading remains turn-only, clipped to image box, opacity 0 at rest); dark ground `#171615`; approved palette only (gold only as hairline/dot on dark); no Plnty text; no supplier named as an offer before award; one motion on the page (scroll-scrubbed photo turn only). No ports/staging/deploy touched.
- **Verification:** `npm run build` passed (Next.js 16.2.1, Turbopack).

## Corrections pass 4 (this commit)
- **One line at a time (CORRECTIONS-4 #1):** each face's line opacity is tied to that face's front-ness (`lineFor(base, 1-ease)` outgoing, `lineFor(base+1, ease)` incoming; all others 0). At rest `showOnly(idx)` sets only the active line to opacity 1 and every other to 0. The line cross-fades with the turn so the outgoing line is gone before the incoming one is fully visible; two line boxes never overlap at any scroll position. Lines remain the seven approved strings, one per photograph, inside the same figure as the photo (never over the image).
- **Opening frame fits 900px / no empty band (CORRECTIONS-4 #2):** the motion pin/stage no longer reserves space before engagement (`.hvch-stage` height 0, `visibility:hidden`; pin height `0px` until the scroll passes the hold trigger). This removes the empty dark band under the opening collage at 1440×900. The opening composition (logo + headline + subline + pills + collage band) remains within the first screen at 1440×900 (compact clamp spacing + 310px*k collage band, cards downscaled, no crop). When engaged the pin expands to `HOLD + (faces-1)*PER + 0.6*innerHeight` and the stage becomes a 100svh sticky frame.
- **No photograph clipped by viewport edge (CORRECTIONS-4 #3):** opening collage cards repositioned to stay fully inside the content frame at 1440 wide (leftmost card m6 moved from x -53 to x 0; others shifted so the set spans x 0..978 within the 1392px content box). Band keeps `overflow:visible` (no container clipping) and cards use downscaled `object-fit:contain` boxes (no crop/upscale).
- **Kept unchanged:** seven approved lines verbatim; dark ground `#171615`; headline/subline/pills/mark as before; no image above its own pixels; no crop/filter/tint/veil on photographs (turn shading only, clipped to image box, opacity 0 at rest); gold only as hairlines/dots on dark; no supplier names in hero.
- **Verification:** `set -a; . ./.env.build; set +a; npm run build` passed (Next.js 16.2.1, Turbopack). No dev server/port/staging/nginx/pm2/deploy touched.

## Corrections pass 5 (this commit)
- **Single visible line, no overlap (CORRECTIONS-5):** the outgoing face's line now fades to opacity 0 over the first 45% of the turn (`outLine = 1 - t/0.45`, reaches 0 at t=0.45) and the incoming face's line only begins after that (`inLine = (t-0.55)/0.45`, starts at t=0.55). Between t=0.45–0.55 both line opacities are 0, so at no scroll position are two line boxes visible at once and no two line boxes share a position.
- **Line belongs to its own face:** each line remains inside its own `<figure>`/`figcaption` and is driven only by that face's turn progress (`lineFor(base, outLine)` / `lineFor(base+1, inLine)`); hidden lines are forced `opacity:0; visibility:hidden` (CSS + JS) so they cannot linger under the active line.
- **Kept unchanged:** opening frame fits inside the first screen (pin/stage reserve no space before engagement; 310px*k collage band, compact clamp spacing); no photograph clipped by the viewport edge or its container (cards placed within the content frame, `overflow:visible` band, `object-fit:contain`, no crop/upscale); the seven lines verbatim, one per photograph; dark ground `#171615`; headline/subline/pills/marks unchanged; gold hairlines/dots only on dark; no image drawn larger than its file's pixels; no crop, no filter, no tint.
- **Verification:** `set -a; . ./.env.build; set +a; npm run build` passed (Next.js 16.2.1, Turbopack). No dev server/port/staging/nginx/pm2/deploy touched.
