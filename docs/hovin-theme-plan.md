# HOVIN app theme plan (light and dark)

Status: plan only. The real mobile app is not built yet. The website demo (home page HOVIN section) shows both themes with illustrative data.

## Decision
Mozi, 2026-11-27: the current HOVIN phone colours are the LIGHT theme. Add a DARK theme built from the same tokens (dark mauve / OLED ground, same purple V icon, same mauve accents). The user switches theme in account settings.

## Theme tokens
Two sets, same names, so components never hard-code colours.

| Token | Light | Dark |
|---|---|---|
| canvas (screen ground) | #F7F4F6 | #0E0C10 |
| surface (header, tab bar) | #FFFFFF | #141116 |
| elevated (cards, tiles) | #FFFFFF | #1B171E |
| border-subtle | #E6E0E8 | #2E2832 |
| text-primary | #262027 | #F4EFF5 |
| text-secondary | #6B5D6B | #A99DAC |
| accent (primary button, done check) | #4C404E | #7B5C90 |
| accent-soft (selected, pressed) | #C8BECA | #D9CFDB |
| exception (amber, status only) | #B7791F | #B7791F |

Rules: no blue, green or indigo. Amber is only for exception status. The purple V icon is the same in both. Product photos sit on elevated cards in dark. Status bar, header and tab bar follow the theme.
Dark values are the ones used in the website demo (components/marketing/home-hovin-screens.module.css and hovin-hero-phones.module.css, scoped by data-hovin-theme). They are design values, not yet confirmed as final by Mozi.

## Behaviour
1. Setting values: `system` (default), `light`, `dark`.
2. First launch: follow the device appearance setting. No prompt.
3. Settings screen: Theme row with Light / Dark (and System default). Changing it applies at once, no restart.
4. Persistence: stored per user on the server (user preference, so it follows the user across devices) and cached locally for a fast first paint. The local cache never overrides a newer server value after sign-in.
5. Signed-out screens (splash, sign-in) use the device setting.
6. Splash and app icon: purple V on dark square in both themes.

## Implementation tasks
- Define the two token sets in one theme module and expose them through a theme provider.
- Replace hard-coded colours in screens with tokens.
- Add `themePreference` (`system` | `light` | `dark`, default `system`) to the user preferences model and the user preferences API. Needs a migration, so it needs the usual review before any production change.
- Settings screen with the switch.
- Camera screen stays dark in both themes (viewfinder); overlay cards follow the theme.
- Check contrast of text and status chips in both themes (WCAG AA for body text).
- Test: first launch light and dark device, switch in settings, sign in on a second device, sign out.

## Out of scope for now
Per-screen themes, custom colours, scheduled (sunset) switching.


## Release note: feat/marketplace-rebuild

This release was fast-forwarded from role-dark-mauve without feat/marketplace-rebuild's 6 newer commits (e33e303e..ed7e2ece). Those touch homepage and marketplace files, so expect conflicts in app/(marketing)/page.tsx and the homepage components when feat is merged later.
