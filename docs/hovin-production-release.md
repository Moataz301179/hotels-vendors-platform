# HOVIN production release runbook

Owner-authorized path to ship HOVIN to TestFlight / Play and enable store links on `https://www.hotelsvendors.com/hovin`.

## Verified facts (repo)

- Bundle / package: `com.hotelsvendors.hovin`
- Native projects exist under `mobile/ios` and `mobile/android`
- EAS profiles live in `mobile/eas.json` (development / preview / production)
- Reanimated is a dependency; Babel plugin only — **not** an Expo config plugin
- HOVIN Prisma migration on branch: `prisma/migrations/20261112210000_hovin_phone_evidence_and_delivery_code`
- Store badges on `/hovin` activate only when `NEXT_PUBLIC_IOS_DOWNLOAD_URL` / `NEXT_PUBLIC_ANDROID_DOWNLOAD_URL` are set

## Blockers this agent cannot finish alone

1. Expo account + `EXPO_TOKEN` (or interactive `eas login`)
2. Apple Developer team + App Store Connect app + signing
3. Google Play Console app + Play upload key
4. Explicit `APPLY_AFTER_NEON_BACKUP` after a restorable Neon production branch exists
5. Merge of PR stack to `main` and production web deploy (GitHub write merge / deploy dispatch)

## Execute — Mac simulator (owner machine)

```bash
cd mobile
git checkout cursor/hovin-motion-system-168e
npm ci
export EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_…
export EXPO_PUBLIC_HOVIN_API_ORIGIN=https://www.hotelsvendors.com
npx expo run:ios
npx expo run:android
```

Fresh native rebuild is required after Reanimated was added.

## Execute — EAS signed builds

```bash
cd mobile
npm ci
npx eas-cli login          # or EXPO_TOKEN
npx eas-cli init           # writes real expo.extra.eas.projectId
node scripts/release-readiness.mjs
npx eas-cli build --platform ios --profile production
npx eas-cli build --platform android --profile production
npx eas-cli submit --platform ios --profile production
npx eas-cli submit --platform android --profile production
```

After TestFlight / Play internal URLs exist, set on the web deploy:

```bash
NEXT_PUBLIC_IOS_DOWNLOAD_URL=https://apps.apple.com/...
NEXT_PUBLIC_ANDROID_DOWNLOAD_URL=https://play.google.com/store/apps/details?id=com.hotelsvendors.hovin
```

## Execute — production database + web

1. Merge motion PR into intelligence, then intelligence into `main` (owner merge).
2. Create/validate Neon production backup branch.
3. Reply `APPLY_AFTER_NEON_BACKUP` and run `HotelsVendors Production Deploy` from `main`.
4. Confirm `/hovin` serves brand section + live store links; health releaseId matches SHA.

## Honesty rule

Passing `release-readiness.mjs` means the **repository** is ready for EAS. It does **not** mean the app is live on the App Store or Google Play.

## Release evidence — 2026-11-15

- Canonical source and project identity were merged to `main` in PR #89 (merge commit `513c7219e2a3534ed7b9967e89226245127cec72`). The app records `@hotelsvendors.com/hovin`, EAS project `ec9544d2-fb7d-4806-95b3-dae26d8893e9`, and bundle/package `com.hotelsvendors.hovin`.
- The iOS production build from source commit `7c3b76834397db8a684b47a4a23e327a581361fc` finished successfully in EAS as build number 8. This replaced the earlier SDK 58 CocoaPods failure after the native iOS project was regenerated.
- The Android preview APK from source commit `d8628a0d323d80039c8ac152abc51b1567dd91f9` finished successfully in EAS. Both artifacts belong to the canonical EAS project above.
- Local validation on the release branch passed `npm run typecheck` and `npm run release:check`. GitHub Actions jobs for PR #89 failed before executing any steps; their infrastructure/account cause remains separate from source validation.
- Do not submit these artifacts to TestFlight or Play as a production acceptance claim. The mobile production checklist still has open controlled-receiving, durable offline synchronization, evidence-upload, and real-device acceptance gates. Clerk hosted-auth return configuration and a provisioned active production user also remain required before signed-in acceptance.
- Production runtime trace (2026-11-15): PM2 service `hotels-vendors-production` is online from `/var/www/hv-releases/github-16ed08e82b659c6e971e585c87bc5ce959e7d6fd` with live Clerk credentials. The production Clerk instance is `ins_3KKUPsCmYzXdeALCABgRxRPNBHS`.
- The Android native hosted-auth callback `clerk://com.hotelsvendors.hovin.hosted-callback` was added to that production instance through its Backend API and read-back verification succeeded. The iOS callback `com.hotelsvendors.hovin://callback` was already allowlisted.
- `hotelsvendors.mobile@gmail.com` is an ACTIVE HOTEL user bound to the production Clerk instance. Under direct owner authorization, it was changed to `RECEIVING_CLERK` and assigned the tenant-scoped `HOVIN_RECEIVING_CLERK` role with exactly `order:read` and `order:update`; it does not have `order:create`. The action is recorded as owner-authorized console activity in audit record `128b5e5b-b177-4e61-920a-fe7497a608bd`; the full production audit chain (264 entries) verified intact immediately afterward.
- `moziclaw@gmail.com` remains an ACTIVE `DEPARTMENT_HEAD` account, unchanged. It is in a different hotel workspace from the receiving-clerk account.
- Hosted Clerk sign-in is not suitable for HOVIN’s native auth session because the hosted custom domain can be challenged by Cloudflare. Commit `3b3601ce` replaces that dependency with Clerk’s current Expo email-code API and the matching native Clerk module. HOVIN now targets iOS 17, opens its own email and six-digit-code screens, and does not open the hosted sign-in domain. In the signed iOS simulator build, the request for `hotelsvendors.mobile@gmail.com` reached Clerk and advanced to the verification screen.
- Final mobile source for this release is commit `8c8c729a71f39612ac0350f04894afeccf574246` on `main`. It includes the native sign-in plus the animated HOVIN launch lockup. HOVIN Mobile, full CI, and Browser E2E all passed on that commit in runs `43675195180`, `43675195168`, and `43675195191`. A simulator recording confirmed the logo entrance, signature, cobalt trace, and transition to sign-in.
- Android production build 8 is `https://expo.dev/artifacts/eas/9irlE-6WvwXDhKyjnY0ffUHkdPS_lD4NU--ViE2Ss0U.apk` (SHA-256 `cff3758ae36cb1aaf84ea25c1dd8017466d82af766cb1beb26e8b63433d0f35f`). Its APK contains the `ClerkExpo` native module.
- iOS App Store build 15 is `https://expo.dev/artifacts/eas/D8JSPHtrbRIjLrgEy66Nw-r1wVvy-_ldWYW6fIvHG7s.ipa` (SHA-256 `204d842c7b8c0c6c94aa6add65535a62826b24949b7c50ce70053a4480518f3a`). Verification: bundle `com.hotelsvendors.hovin`, version `1.0.0 (15)`, minimum iOS `17.0`, native ClerkKit/ClerkExpo symbols present, Sign in with Apple entitlement present, beta reports active, and distribution signing by team `U878WYYFKW`.
- Earlier builds 7, 11, 12, and 13 are superseded because they predate the merged native intro or native Clerk module. The only signed-in acceptance step not automated here is submitting the six-digit code delivered to the mailbox; the code request and verification screen were both exercised successfully.
- Predeployment database backup `predeploy-20261115-0630` (`br-ancient-voice-b51toe7w`) was created from production LSN `0/1E824478`, reached `ready`, and was verified to contain the populated `public` and `neon_auth` schemas.
- Production deploy run `43685465892` completed successfully from `main` commit `c047c4f7766a86da945c70f8f8a09706754b3306`. Live `/api/health` returns that exact `sourceCommit` and `releaseId`, with database `ready` and authorization `configured`. The deployed homepage contains the new `Network entry` section twice in serialized markup, no longer contains the rejected section heading, and contains the uppercase `HOTELSVENDORS` brand.
