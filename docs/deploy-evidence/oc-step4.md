# OC Step 4 Evidence

## Scope
- Admin control tower read-only page at `app/(app)/admin/control-tower`.
- Desktop + mobile screenshots captured.
- No commercial action, no fund movement, no external funder decision.

## Files touched
- `app/(app)/admin/control-tower/page.tsx` (new, server, `requireActorRole(['ADMIN'])`, force-dynamic)
- `components/dashboard/oc/control-tower.tsx` (new, read-only OC dashboard view)
- `lib/alerts/control-tower-data.ts` (new, read-only data aggregation)
- `tests/oc/control-tower-data.spec.ts` (new)
- `docs/deploy-evidence/oc-step4/control-tower-preview.html` (rendered evidence artifact)
- `docs/deploy-evidence/oc-step4/control-tower-desktop.png`
- `docs/deploy-evidence/oc-step4/control-tower-mobile.png`
- `docs/deploy-evidence/oc-step4.md`

## Command results
- `npx vitest run tests/oc/control-tower-data.spec.ts` PASS (1 file, 1 test)
- `npx vitest run` PASS (220 files, 2 skipped; 1068 tests, 2 skipped)
- `npx tsc --noEmit` PASS
- `next build` PASS (HV_INVOICE_MATCH_SHADOW=false, HV_ALERT_SWEEPER_ENABLED=false)

## Screenshots
- Desktop: `docs/deploy-evidence/oc-step4/control-tower-desktop.png` (1440x1100 viewport, full page)
- Mobile: `docs/deploy-evidence/oc-step4/control-tower-mobile.png` (390x844 viewport, full page)
- HTML preview source: `docs/deploy-evidence/oc-step4/control-tower-preview.html`

Screenshots were captured from a static render of `ControlTowerView` with representative data using Playwright Chromium (`chromium_headless_shell-1228`) because local app auth/runtime requires Clerk keys unavailable in this session. The actual route component is `app/(app)/admin/control-tower/page.tsx` and compiles/builds; authenticated in-app screenshot is not proven.

## Proven
- Control tower page exists at required path and is ADMIN role-gated server-side.
- Read-only sections present: orders in progress, delivered, carriers, tracking, alerts.
- Brand palette used (off-white/cream background, mauve/purple accents).
- Desktop and mobile screenshots captured.
- No write actions/buttons/forms for commercial/fund/funder decisions in component.

## Not proven
- Authenticated in-app browser screenshot of `/admin/control-tower` in running Next app (Clerk keys unavailable locally).
- Live DB-backed rendering against real tenant data in this session.
