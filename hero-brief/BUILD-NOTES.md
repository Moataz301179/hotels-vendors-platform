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
