# FIX PASS — landing page (hv-landing-slides)

## Changes (one defect per commit)

1. Hero subheadline raw URLs — `components/marketing/home-hero-portfolio.tsx`
   - Removed parenthetical raw URLs; `HotelsVendors` and `HOVIN` remain as links.
   - Commit: bf16c993

2. Headline em-dash wrap — `components/marketing/home-hero-portfolio.tsx`
   - Inserted word joiners (`\u2060`) around the em dash so no line starts with `—`.
   - Commit: 3bb85bff

3. Bare `00` counters in sample cards — `components/marketing/home-hovin-screens.tsx`
   - HOVIN ready/exception stats no longer render `00` before the count step.
   - Commit: 8330bf31

4. Repeated per-card "Illustrative" badges — `components/marketing/home-advantages.tsx`
   - Removed 15 per-card `<i>Illustrative</i>` badges; section-level captions remain (one notice per block).
   - Commit: c888a0c2

5. Hero dashboard preview per-card badges — `components/marketing/home-hero-portfolio.tsx`
   - Removed per-card Illustrative/Scope review/Sample chips (cost, wastage, invoice scan, cost & wastage, predictive cost, approval, phone) and phone Demo data tag; kept window-header DEMO DATA tag and section-level notice.
   - Commit: 32a3249a

## Files touched
- components/marketing/home-hero-portfolio.tsx
- components/marketing/home-hovin-screens.tsx
- components/marketing/home-advantages.tsx

## Tests run
- `npx tsc --noEmit` — passed (no output/errors).
- `npx vitest run tests/p0/homepage-approved-story.spec.ts` — 4/4 passed.
- Programmatic DOM checks: hero lead text has no raw URL; HOVIN section text has no bare `00`.

## Screenshots
- hv-shots/hero-1440x900.png, hero-390x844.png
- hv-shots/hovin-1440x900.png, hovin-390x844.png
- hv-shots/hero-dashboard-preview-1440x900.png

## Unfinished / unverified
- Visual inspection of PNGs was not possible in this environment (no image-viewing tool); verification was done via DOM text and layout measurements. Screenshots are provided for human review.
- home-advantages is not rendered on the homepage (per current editorial), so its visual change is covered by unit tests rather than a live shot.
## Fix pass — hero receiving counters + solver trade-off (2026-12-01)

1. HOVIN receiving counters — `components/marketing/home-hovin-screens.tsx`
   - Counters now render `03` (Ready) and `01` (Exception) consistently with the three Ready rows and one Exception row below.
   - Removed bare `0`/`00` rendering in both animated and static states.
   - Commit: 68131670

2. Solver trade-off sentence — `components/marketing/home-slide-carousel.tsx`
   - "A is EGP -300 below the next option" → "A is EGP 300 below the next option" (no minus sign).
   - Checked all three items (towels, oil, rice) and all three priorities (cost, delivery, balanced); only the cost priority emitted a negative difference, now `Math.abs`-equivalent via reversed subtraction.
   - Commit: a0e5a746

### Tests run
- `npx tsc --noEmit` — passed (no output/errors).
- DOM verification: counters render `03`/`01`; solver sentence reads `A is EGP 300 below the next option`.

### Screenshots
- hv-shots/hero-receiving-counters-1440x900.png
- hv-shots/solver-tradeoff-1440x900.png

## Dock fix applied — HOVIN mobile preview empty-screen (2026-12-01)

Applied `home-hovin-*` changes from wt-dock (dc3984cb..fc0eff40):
- `home-hovin-camera.module.css`: splash `pointer-events: none` (auto when `data-on=1`) so the invisible splash no longer swallows clicks.
- `home-hovin-screens.module.css`: removed `text-transform: uppercase` on `.stats span`.
- `home-hovin-screens.tsx`: "NEXT HANDOFF" → "Next handoff".

### Pixel verification
- Viewports: 1440x900 and 390x844. Scrolled to "Receiving and ordering on mobile with HOVIN" section, waited 1.5s.
- Clicked each of the four feature rows (Dock receiving, Inbound queue, Product reference, Theme settings); screenshot after each click.
- Phone screen shows content in every state; no bare `00` counters (DOM text check: `03 Ready`, `01 Exception`).
- Screenshots: `hv-shots/hovin-empty-check-1440x900-*.png`, `hv-shots/hovin-empty-check-390x844-*.png`.
- `npx tsc --noEmit`: passed.
