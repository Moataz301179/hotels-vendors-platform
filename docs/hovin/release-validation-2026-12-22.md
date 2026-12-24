# HOVIN release validation — 2026-12-22

Status: **not release-ready**. This record is evidence, not a release sign-off.

## iOS launch-crash follow-up — 2026-12-23

- The real-device crash report supplied for TestFlight build **25** records an
  uncaught Objective-C exception on `com.meta.react.turbomodulemanager.queue`,
  but does not contain the exception reason text. That text therefore cannot be
  quoted from the `.ips` report.
- Source commit `37143dc14dea1bdbb5f7ad033b7aa83aea9120dd` regenerated the iOS
  pods after finding `expo-location` present in `package.json` but absent from
  the build-25 `Podfile.lock`. `ExpoLocation 58.0.24` is present in the current
  lockfile and appears as an explicit linked target in the Release dependency
  graph.
- Signed App Store build **27** (`8e98bb37-7d46-4ec6-8e40-e88f9265c715`)
  was produced from source commit
  `2dff75eec87c3446d90403d55ef0735327c9fe61` and submitted successfully to
  App Store Connect (`cbc9850a-9f80-419e-85f7-fb86aa6a95e7`). Inspection of
  the downloaded IPA confirmed `CFBundleVersion = 27`, version `1.0.0`, the
  `NSMotionUsageDescription` value, App Store distribution signing, beta-report
  entitlement, and Sign in with Apple entitlement.
- A clean local Release build on an iOS 27.2 simulator succeeded, was installed
  after uninstalling the prior app, reached a rendered first screen, and the
  process remained alive after 25 seconds. Console capture contained no uncaught
  Objective-C exception. It did expose two nonfatal Expo Router warnings for
  stale `catalog` and `orders` route declarations; those are separate from the
  build-25 native startup crash.
- Remaining acceptance gate: clean-install TestFlight build **27** on the
  owner's real iPhone and confirm that it reaches the first screen. Build 25 is
  superseded and must not be used for this acceptance check.

- Source under test: worktree `main`, HEAD `2dff75eec87c3446d90403d55ef0735327c9fe61`, plus uncommitted mobile fixes.
- Deployed web under test: `https://www.hotelsvendors.com`, release `github-47140dcbfd1ca0d63dd5216741195ca2021c01a7`.
- Tools installed and executed:
  - `agent-browser 0.45.1` (Chrome for Testing 159.0.8154.112), installed from `vercel-labs/agent-browser`.
  - `squirrel 0.0.199`, installed from `squirrelscan/skills`; offline quick audit of the live site: **67 / D**, 25 pages, 24 failed checks, 238 warnings. A separate `/hovin` audit scored **68 / D**, 18 failed checks, 240 warnings.
- Evidence directory: `/Volumes/HOVINBUILD/evidence/`.

## Tool proof

```text
$ agent-browser --version
agent-browser 0.45.1

$ agent-browser open https://www.hotelsvendors.com
✓ HotelsVendors | Hotel Suppliers & Procurement Network in Egypt
  https://www.hotelsvendors.com/

$ squirrel --version
0.0.199

$ squirrel audit https://www.hotelsvendors.com --offline --level quick --passive --format llm
Auditing  https://www.hotelsvendors.com/
✓ Audited 25 pages in 80.6s
<score overall="67" grade="D">
<summary passed="3745" warnings="238" failed="24"/>
```

## Notice table

| Notice | What was found | Screen | File | Endpoint / response | Screenshot / evidence |
|---|---|---|---|---|---|
| A. Sign-in must accept hotel, supplier, funder, carrier, admin; admin reaches desk | Web sign-in is one Clerk form with no role picker. Registration exposes only Hotels and Vendors. `?type=funder`, `?type=carrier`, `?type=admin` render the same generic register page. Mobile copy now names network admin first, and the server plan sends ADMIN/FACTORING/SHIPPING to the desk surface. | `/login`, `/register`, mobile sign-in | `app/(auth)/login/[[...rest]]/page.tsx`, `app/(auth)/register/page.tsx`, `mobile/src/i18n/messages.ts`, `lib/mobile/workspace.ts` | `/login` 200; `/register` 200; `/register?type=hotel` 307 → `/hotels/signup`; `?type=supplier` 307 → `/suppliers/signup`; `?type=funder|carrier|admin` 200 generic; `/api/v2/mobile/home` 401 unauthenticated | `web-login.png`, `web-register.png`, `web-register-funder.png`, `web-register-carrier.png`, `web-register-admin.png`, `mobile-first-screen-run1.png` |
| B. Hotel, supplier, funder can sign up from the app by choosing role first | There is no sign-up/register screen or control in the mobile app at all; only sign-in. Web sign-up is hotel/supplier only; funder, carrier and admin have no role-first sign-up. | Mobile sign-in; web `/register` | `mobile/app/sign-in.tsx`, `mobile/app/_layout.tsx`, `app/(auth)/register/page.tsx`, `app/(marketing)/hotels/signup/[[...rest]]/page.tsx`, `app/(marketing)/suppliers/signup/[[...rest]]/page.tsx` | Same 307/200 results as A | `mobile-first-screen-run1.png`, `web-register.png` |
| C. Every failing screen needs back, sign out, and a route to the web app | Mobile `(phone)` offline/error now shows the server reason, **Try again**, and **Use a different account**, which always routes to `/sign-in` even if sign-out fails. The desk error branch was unreachable because `!phone.home` returned loading first; that is fixed. Account has sign out and open desk; the account icon is in every tab header. Web protected routes redirect to login. Runtime proof of the failing mobile state is still blocked by the absence of a failing test identity. | Mobile error/offline; desk; account | `mobile/app/(phone)/_layout.tsx`, `mobile/app/desk.tsx`, `mobile/app/(phone)/account.tsx`, `mobile/src/components/ui.tsx`, `mobile/src/session/usePhone.tsx` | `/api/v2/mobile/home` 401; `/admin` 307 → `/login?redirect_url=%2Fadmin`; `/dashboard` 307; `/workspace` 307 | `mobile-first-screen-run1.png`; code diff is the proof for the unreachable branch |
| D. Home is a generic listing with category tiles that are not the catalogue | The public home lists 8 of the 11 catalogue categories; all tiles link to unfiltered `/catalog`, and the numbering has gaps (02, 04, 05 missing). Squirrelscan found wrong category images: Housekeeping, Kitchen equipment, Tableware and Packaging reuse engineering/guest-supplies images. `/catalog` itself is live: 2,943 products, 11 categories. Mobile catalog derives its filters from the live API, not fixtures. | Web home; `/catalog`; mobile catalog | `components/marketing/home-*`, `app/(marketing)/page.tsx`, `mobile/app/(phone)/catalog.tsx`, `mobile/src/screens/surfaces.tsx` | `/` 200; `/catalog` 200; `/api/v1/public-counts` 200 `{products:2943, areas:11}` | `web-home.png`, `web-catalog.png`; `squirrel-audit-quick.log` category-image conflicts |
| E. Five roles, one email per role, no authorization matrix | Schema has one `email @unique`, one `roleId`, one `tenantId`, plus a separate `platformRole`; the two role fields can drift. `UserPermissionGrant` still exists but RBAC deliberately ignores it. A written HOVIN boundary/permission matrix and an authority-matrix spec exist, but the document itself says multiple memberships are unsupported. Route enforcement is partial: 38 of 126 `route.ts` files call `requirePermission`; 6 call neither `requirePermission` nor `getActor` (public, health, auth, directory); the remainder call `getActor` with inline role checks. | Web login/register; no live role dashboard reached | `prisma/schema.prisma` (User, Role, UserPermissionGrant), `lib/auth/rbac.ts`, `docs/hovin/B-boundary-and-permission-matrix.md`, `docs/authority-matrix-spec.md`, `lib/auth/authority-matrix.ts` | `/api/v2/mobile/home` 401; `/api/v2/integrations` 401; no authenticated role session available to test cross-role access | `web-login.png`, `web-register-admin.png`; this is a code/security finding, not a visual one |
| F. No system integration anywhere; separate what exists, is a stub, is missing | ETA: adapter/client/XML/queue/DLQ exist; signer refuses a placeholder and requires the approved eSeal hardware; submission is gated. Inventory: REST/webhook sync with `opera`, `sap`, `generic` providers; no live credentials verified. ERP: order export file only; no ERP connector. Payments: Paymob, OLIV, Fawry and InstaPay adapters with sandbox/mock branches; production keys not verified. Shipping: corridor/dock/ETA-waybill logic; no carrier API. Clerk: live. Factoring/funding: internal ledger/risk/handoff code; no live funder API. MeDo: disabled stub. Trust score: Paymob and I-Score TODOs. | No integration console found in the public app; `/api/v2/integrations` requires auth | `lib/eta/*`, `lib/inventory/sync.ts`, `lib/erp/order-export*.ts`, `lib/payments/*`, `lib/shipping/*`, `lib/integrations/medo.ts`, `lib/integrations/trust-score.ts`, `app/api/v2/integrations` | `/api/health` 200; `/api/v2/integrations` 401 | No screenshot: no public integration UI exists to capture |
| G. Solver is endless fields; must ask minimum, default rest, return a decision | The public “solver” is a marketing simulation with Budget, Minimum quantity and five line quantities. The real `/api/v2/intelligence/solver` returns read-only briefs and accepts no form. The supplier quote form requires four empty fields (unit price, delivery fee, tax, lead time) with no defaults and no decision output. | Web home solver; mobile supplier quote | `components/marketing/home-solver-motion.tsx`, `app/api/v2/intelligence/solver/route.ts`, `mobile/app/respond/[rfqId].tsx` | `/api/v2/intelligence/solver` 401 (HOTEL/ADMIN only) | `web-home.png`; mobile quote screen not reachable without a supplier session |
| H. Launch screen looks like beginner work | Replaced with a 1.53s branded pass over the approved wordmark: the V tick is drawn along its two strokes through clip corridors (real brand purple from the asset, no stand-in mark), the HO/IN letters settle around it, one statement line fades up beneath, then the surface dissolves into Clerk. No spinner, tap or loop; a stalled session releases the surface at 8s. Reduce Motion renders the end state instantly (verified). Clerk's own prebuilt `AuthView` is the sign-in, unchanged, with no custom card, heading, paragraph, field or error. The statement is the repository's own `splash.quote` line, used verbatim. | iOS cold launch → Clerk auth | `mobile/src/components/LaunchSequence.tsx`, `mobile/src/launch/timeline.ts`, `mobile/app/_layout.tsx`, `mobile/app/sign-in.tsx`, `mobile/app.json`, `mobile/ios/HOVIN/SplashScreen.storyboard` | No endpoint | `launch/hovin-launch-cold.mov`, `launch/hovin-launch-sequence-contact.png`, `launch/hovin-launch-frame-settled.png`, `launch/hovin-launch-landing.png`, `launch/hovin-launch-reduce-motion-1.png` |
| I. Text boxes do not scroll; cannot see typed text or reach the end icon | Web login email field does scroll horizontally: a long address was filled, and OCR of the field shows the tail end of the address. The mobile sign-in field uses the shared single-line `TextInput`; no suffix icon exists there. The exact mobile field the owner used is not identified; a headless simulator cannot be clicked/typed into without a GUI. | Web login; mobile sign-in | `mobile/src/components/ui.tsx` (`Field`), `mobile/app/sign-in.tsx`, Clerk web form | `/login` 200 | `web-login-long-email.png`, `web-login-email-field.png`; mobile field not reproduced |

## Launch proof

- Build: Release, simulator `iPhone 17 Pro` `4CBD0195-D1A9-4975-8AA0-68522E086168`, `BUILD SUCCEEDED`.
- Cold launch: uninstall, install, start the recorder, launch once.
- Recording: `launch/hovin-launch-cold.mov` (H.264). Its sequence contact sheet is
  `launch/hovin-launch-sequence-contact.png` (5 fps, row-major: home → splash →
  tick drawing → letters settling → statement → dissolve).
- Sequence strip: `launch/hovin-launch-sequence-strip.png` (tick start → letters → statement → hold).
- Settled mark: `launch/hovin-launch-frame-settled.png`.
- Landing: `launch/hovin-launch-landing.png` — Clerk's own `AuthView`
  (`Continue to HOTELSVENDORS / Welcome! Sign in to continue / Enter your email
  or username / Continue with Apple / Continue with Google / Secured by Clerk`).
  No custom card, heading, paragraph, field or error was written.
- Reduce Motion: `launch/hovin-launch-reduce-motion-1.png` shows the finished mark
  and statement 1.2s after launch with no motion; the second frame is the landing.
- Timing: the sequence timeline is asserted in `mobile/src/launch/timeline.spec.ts`
  (sequence 1.26s, handover 1.53s, both inside the 1.2–1.8s budget).
- The process stayed alive and no `*HOVIN*` crash report was written.

## Autopilot and team

No product autopilot exists in this repository. `rg -i autopilot` over the working tree returns nothing. The only things close are:

- `docs/hovin-autonomous-catalog-flow.md` — a design document, explicitly “no application code changed”.
- the generic `autopilot` agent skill — a PR/CI merge-readiness helper, not a HOVIN runtime feature.

The durable validation surface is this document plus the installed `agent-browser` and `squirrelscan` skills. A persistent team or autopilot should not be claimed until a runtime, schedule and owner are actually wired and verified.

## Verdict

- H is fixed and proven on the simulator.
- A, B, C, D, E, F, G and I are **not release-ready**.
- Blockers before an EAS build: role-first sign-up for all five roles, one-account/one-role enforcement and a written permission matrix applied to every route, live integration status per partner, and a solver/quote flow that defaults and decides.
- Build number was set to **28** only after the three-launch proof; no EAS build has been run.
