# HotelsVendors Motion System — implementation note

Branch: `cursor/hovin-motion-system-168e` (based on `cursor/hovin-intelligence-168e`).

## Packages

| Package | Where | Notes |
| --- | --- | --- |
| `react-native-reanimated` ~4.1.1 | `mobile/` | Native UI motion (Expo SDK 54) |
| `react-native-worklets` ~0.5.1 | `mobile/` | Reanimated 4 peer |
| `react-native-gesture-handler` ~2.28.0 | `mobile/` | Required peer / entry import |
| `gsap` ^3.15.0 | repo root (existing) | Web DOM motion only |
| `@gsap/react` ^2.1.2 | repo root (existing) | Available; Flip used via `gsap/Flip` |

## Files changed / added

### Mobile

- `mobile/babel.config.js` — Reanimated Babel plugin
- `mobile/app.json` — unchanged plugin list (Reanimated uses Babel + autolinking only; do not list it under `expo.plugins`)
- `mobile/app/_layout.tsx` — gesture-handler import; shared `useReduceMotion`
- `mobile/src/motion/*` — tokens, checkpoint helpers, `MotionEnter`, `CheckpointRail`, `ProcurementStageRail`, `FieldHighlight`, README
- `mobile/src/screens/surfaces.tsx` — tracking rail, list/empty enter, receive/respond progressive reveal
- `mobile/src/components/CommodityStrap.tsx` — pause decorative loop under reduce-motion
- `mobile/src/i18n/messages.ts` — delayed / exception labels
- `mobile/package.json` / lockfile — Reanimated stack

### Web

- `lib/hovin-motion/*` — GSAP tokens, reduce-motion, Flip/enter/progress helpers, README
- `components/marketing/hovin-receiving-preview.tsx` — Flip step panel + progress rail
- `components/marketing/hovin-receiving-preview.module.css` — progress track
- `tsconfig.json` — include motion lib + preview

### Tests / docs

- `mobile/src/motion/checkpoint.spec.ts`
- `tests/p0/hovin-motion-tokens.spec.ts`
- This note

## How to test

### Automated

```bash
cd mobile && npx tsc --noEmit
cd mobile && npx vitest run src/motion/checkpoint.spec.ts src/api/hovin.spec.ts
npx vitest run tests/p0/hovin-motion-tokens.spec.ts
```

### iOS / Android (device or simulator)

1. Enable **Reduce Motion** in system accessibility → rails/lists still update immediately; commodity strap does not scroll; stack uses fade.
2. Disable Reduce Motion → open an in-transit order: checkpoint rail fill and markers animate ≤240ms; no bounce.
3. Catalog / orders filter or empty state: subtle enter only; scroll remains native.
4. Receive / respond: fields reveal progressively; validation/`Notice` errors appear immediately (no shake).
5. Confirm delivery code / submit receipt: actions are not delayed by motion.

### Web

1. Open `/hovin` receiving preview.
2. Switch steps: task panel uses Flip (no large jump); progress bar eases to the known step fraction.
3. Toggle OS **prefers-reduced-motion**: Flip/enter no-op; final step content still correct.
4. Confirm no ScrollTrigger / marketing scroll effects were added to operational dashboards.

## Explicit non-claims

- Not deployed. No EAS build. No production verification.
- No fabricated live GPS tracking — progress is checkpoint-based only.
- Business rules, RBAC, tenant isolation, payment-guarantee gates, and ETA boundaries are unchanged.

## 2026-12-29 — Whole-app transition pass (web workspace + public pages + mobile)

### Web
- `components/motion/motion-director.tsx` mounted once per shell
  (`app/(app)`, `app/(marketing)`, `app/(auth)`). On every pathname change it
  restarts a 220ms fade + 8px rise on `[data-route-root]` without remounting
  the shell; top-level `<section>` elements reveal as they enter the viewport
  (`data-hv-reveal="true"` → `"visible"`), including sections that arrive
  after `app/(app)/loading.tsx` resolves.
- `app/(app)/loading.tsx` gives workspace route changes a skeleton handoff.
- Motion CSS lives at the end of `app/globals.css`: `hv-route-in`,
  section reveal, status/row/skeleton feedback. Tokens mirror the mobile/web
  motion budget; no colours, typography or layout were changed.
- `prefers-reduced-motion: reduce` disables route/section/skeleton motion and
  shows all content immediately. Without JS, no section is hidden.
- Verified in headless Chromium on `/`: route class applied, hero visible
  immediately, next section reveals on scroll, reduced-motion page shows all
  sections at opacity 1.

### Mobile
- `Page` now enters with `MotionEnter` (`flex: 1`) so every screen shares one
  page transition; `WorkSurface` tasks and open-work rows are staggered with
  capped `MotionEnter`; `ActionCard` adds press opacity/scale feedback.
- Phone tabs use a 200ms fade (`animation: "none"` under reduce motion);
  stack keeps native slide/fade.
- `TrackingSurface` re-enters the status pill and procurement stage rail when
  the order status/stage changes; `CheckpointRail` continues to animate its
  progress fill.

### Tests
- `tests/p0/motion-system.spec.ts` locks the tokens, reduced-motion guard,
  shell mounting and mobile tab/page/work transition wiring.
- `npx tsc --noEmit`, web vitest (all files), mobile `tsc --noEmit` and mobile
  vitest pass; production build + postbuild gates pass.

## 2026-12-29 — Scroll, cursor, media and micro-interaction pass

- **Scroll progress:** `MotionDirector` renders a fixed 2px `.hv-scroll-progress`
  line driven by `--hv-scroll-progress` via rAF on window scroll (RTL origin
  supported; uses existing accent token only).
- **Scroll reveal:** every top-level `<section>` gets `data-hv-reveal="true"`
  then `"visible"` via IntersectionObserver as it enters the viewport; sections
  arriving after a loading boundary are picked up by MutationObserver.
  Reduced motion renders all visible immediately.
- **Cursor interactions:** on fine pointers (`(hover: hover) and (pointer: fine)`)
  `MotionDirector` delegates pointer movement to:
  - `.btn` / `[data-hv-magnetic]`: capped 4px/3px magnetic pull via
    `--hv-pull-x/y` with pressed scale feedback;
  - `[data-hv-tilt]`: capped ±1.6deg pointer tilt.
- **Media showcase:** `[data-hv-media]` gains capped pointer tilt and a
  scroll-linked ±12px parallax (`--hv-media-parallax`); applied to the HOVIN
  phone showcase (`HovinHeroPhones`). Existing homepage hero photos keep their
  owner-instructed fixed framing (no zoom/pan/tilt).
- **Micro-interactions:** hover lift on workspace cards and metrics, chip
  press scale, row/chip/status colour transitions, skeleton pulse; all gated
  by `prefers-reduced-motion: no-preference` and disabled under reduce motion.
- Verified in headless Chromium: scroll progress advances (`0` → `0.148`),
  sections reveal on scroll, `/hovin` button magnetic pull (`2.4px / -1.2px`)
  and media tilt/parallax transform apply, reduced motion shows all sections.
