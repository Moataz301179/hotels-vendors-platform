# HOVIN launch surface

Status: implemented, iOS Release build verified (see evidence below).
Scope: the app's cold-launch surface only. Home, catalogue, error states and the
account menu are unchanged.

## What the receiver sees

1. Charcoal ground. The V tick of the approved HOVIN wordmark is drawn along its
   two strokes — first the shoulder down to the apex, then the apex up to the tip,
   with the dot arriving last.
2. The `HO` and `IN` letters settle in around the drawn tick (10 px rise, 0.98 →
   1 opacity ramp, no fade-only entrance).
3. One statement line fades up beneath the settled wordmark.
4. The surface dissolves into the destination the session decided: Clerk's own
   prebuilt `AuthView` when signed out, home when a session already exists.

No tap, no spinner, no loop. A stalled Clerk session releases the surface after
8 s to the existing recovery state instead of trapping the user on the logo.

## Timing

All values live in `mobile/src/launch/timeline.ts`; nothing else may invent launch
durations.

| Phase | Start | Duration |
|---|---|---|
| Tick stroke 1 (shoulder → apex) | 40 ms | 280 ms |
| Tick stroke 2 (apex → tip) | 250 ms | 420 ms |
| Letters settle | 380 ms | 420 ms |
| Lockup settle (1.014 → 1) | 380 ms | 840 ms |
| Statement fade-up | 940 ms | 300 ms |
| Hold on the finished mark | 1260 ms | 90 ms |
| Dissolve | 1350 ms | 180 ms |

Sequence ends at **1.53 s**, inside the 1.2–1.8 s budget. `timeline.spec.ts` asserts
that budget, the draw-then-letters-then-statement order, and the Reduce Motion path.

## How the tick is drawn

The wordmark is the approved `mobile/assets/hovin-wordmark.png` (900 × 276),
sliced into `HO | V | IN` windows inside one lockup. The V window has no flat
image: it renders only through two clip corridors, so the purple that appears
during the draw is the brand purple from the asset — nothing is recoloured or
redrawn.

Each corridor is the stroke's own clip window. It is anchored at the stroke's
first point, rotated to the stroke's angle, and its width grows with the stroke;
inside it sits an un-rotated copy of the wordmark (`transformOrigin` on the inner
view cancels the parent rotation). Because a corridor reveals only inside its own
band, the other arm is never covered or cut. Geometry is measured on the asset:
apex (515, 271), left shoulder (461.5, 150), dot edge (678, 2) in asset pixels;
the corridor starts 10 px behind its stroke and ends 6 px past it.

## Colour and type

- Ground: `colors.paper` (`#303030`), the app token.
- V tick and dot: the brand purple inside the wordmark asset (`#7A4E9C` family).
- Letters: the off-white inside the wordmark asset.
- Statement: `colors.muted` (`#c4c4c4`), Plus Jakarta Sans 400, 13/18, one line
  (`numberOfLines={1}` with `adjustsFontSizeToFit`).

No new colour, no gradient, no theme token changed.

## The statement line

`mobile/src/i18n/messages.ts` → `splash.quote`:

> Where technology is reimagined for hotel procurement.

This is the line the repository already carries for this surface, in English and
Arabic (`حيث تُعاد التقنية ابتكارًا لشراء الفنادق.`). It is used exactly as written via
the existing i18n key — no new tagline was written for this build. If the owner has
a different canonical line, it is a one-key change in `messages.ts`.

## Reduce Motion

`useReduceMotionPreference()` returns `null` until the platform answers, so the
sequence never starts motion that Reduce Motion forbids. When enabled: the finished
lockup and statement are shown at once, held 420 ms, then dissolved in 120 ms.

## Native launch

`expo-splash-screen` now paints the ground only (`backgroundColor: #303234`, no
image), and `ios/HOVIN/SplashScreen.storyboard` matches. This removes the old
static-logo flash so the mark is built once on screen instead of appearing twice.
No colour value was changed.

## Verification

- `npx vitest run src/launch` — timing contract (1.26s sequence, 1.53s handover).
- `npx vitest run` — the full mobile suite (11 files / 52 tests on 2026-12-24) still passes.
- `npx tsc --noEmit`.
- iOS Release build, simulator `iPhone 17 Pro` (iOS 26.5): uninstall, install,
  start the recorder, launch once.
  - `evidence-2026-12-22/launch/hovin-launch-cold.mov` — cold launch recording.
  - `.../hovin-launch-sequence-contact.png` — 5 fps contact sheet of the sequence.
  - `.../hovin-launch-sequence-strip.png` — the tick drawing, letters, statement and hold.
  - `.../hovin-launch-frame-settled.png` — settled mark and statement.
  - `.../hovin-launch-landing.png` — where it lands: Clerk's own `AuthView`.
  - `.../hovin-launch-reduce-motion-1.png` — Reduce Motion end state at 1.2s.

## Scope boundaries

Only the cold-launch surface changed. `app/(phone)` (home), the catalogue, the
error/offline states and the account menu were not touched. The session branch
(`isSignedIn` → home) is the existing `app/index.tsx` redirect; the launch surface
only holds until Clerk reports `isLoaded`, so it does not alter that decision.
It was not re-proven with a live session because no test credentials were available.
