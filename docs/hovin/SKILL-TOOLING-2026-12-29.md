# HOVIN + Web design/quality skills installed (2026-12-29)

## Installed from GitHub

| User request | Installed skill/tool | Source | Applied to |
| --- | --- | --- | --- |
| Apple design | `apple-design` | `emilkowalski/skills` | Web + HOVIN interaction/motion guidance |
| SwiftUI pro | `swiftui-pro` | `twostraws/swiftui-agent-skill` | HOVIN native Swift review |
| Mobile build | `mobilebuildmcp` + CLI `mobilebuildmcp` 2.7.1 | `getsentry/mobilebuildmcp` | HOVIN iOS build/device workflow (MCP server via `npx mobilebuildmcp mcp`) |
| App Store screenshots | `app-store-screenshots` | `parthjadhav/app-store-screenshots` | HOVIN App Store / Play screenshot editor (installed; not scaffolded yet) |
| Greenlight | `greenlight` + CLI `greenlight` 0.2.0 | `revylai/greenlight` | **FINAL** compliance gate after all HOVIN edits, never first |
| Mobile agent testers | `mobile-agent-testers` | `pierridotite/mobile-agent-testers` | Separate testers repo; HOVIN brief prepared |

Install command: `npx skills add <source>@<skill> -y`; lock recorded in `skills-lock.json`.

## Application order (owner rule)

Greenlight is the **last** check in every HOVIN change cycle, not the first:

1. Apply design/build/test skills and make all edits.
2. Run typecheck, tests, build, and device verification.
3. **Then** run `cd mobile && greenlight preflight .` on the final tree.
4. If it reports any finding, fix it and **re-run Greenlight last again**.
5. Never report Greenlight as evidence of code written before it ran.

## Web equivalents installed

| Mobile skill | Web equivalent |
| --- | --- |
| `apple-design` | Same `apple-design` skill (written for web) + `web-design-guidelines` (`vercel-labs/agent-skills`) |
| `swiftui-pro` | `vercel-react-best-practices` (`vercel-labs/agent-skills`) |
| `greenlight` | `accessibility` (`addyosmani/web-quality-skills`) + existing postbuild gates and Playwright suites |
| `mobile-build` | Existing Next build + CI/Browser E2E/Authenticated E2E + `walkthrough-artifacts` |
| `app-store-screenshots` | `walkthrough-artifacts` / Playwright browser screenshots |

## SwiftUI Pro review

HOVIN is Expo React Native; the only Swift files are the generated
`AppDelegate.swift` and `SceneDelegate.swift` (ExpoAppDelegate/SceneDelegate).
No SwiftUI views or deprecated SwiftUI APIs are present. The native shell is
left unchanged.

## MobileBuildMCP applied to HOVIN

- Project config written at `.mobilebuildmcp/config.yaml`:
  workspace `mobile/ios/HOVIN.xcworkspace`, scheme `HOVIN`, Release,
  device `00008130-001154642E2A001C`, bundle `com.hotelsvendors.hovin`;
  workflows enabled: session-management, project-discovery, simulator,
  simulator-management, device, ui-automation, utilities, debugging.
- `npx --yes mobilebuildmcp tools` now lists 72 device/UI/simulator tools.
- The physical iPhone (`MOZ`, iPhone 15 Pro Max) is paired and available.

## mobile-agent-testers

- Skill: `pierridotite/mobile-agent-testers@mobile-agent-testers`
  (Snyk install rating: High / 4 issues — upstream template needs review).
- It is NOT a local iPhone installer: it creates a separate testers repo and
  runs parallel AI personas on GitHub-hosted iOS Simulators / Android
  emulators. The testers repo must be created by the owner with the upstream
  Quick Start (`setup.sh` handles the Claude sign-in and encryption keys).
- HOVIN inputs and persona brief are prepared in
  `docs/hovin/MOBILE-AGENT-TESTERS-HOVIN.md`.
- Physical iPhone install uses the paired device (`MOZ`) with
  `npx expo run:ios --device 00008130-001154642E2A001C` or
  `mobilebuildmcp` (`device build-and-run`).

## HOVIN compliance fixes made before the final gate

- `mobile/app.json`: added `description` and `privacyPolicyUrl`.
- `mobile/android/app/src/main/AndroidManifest.xml`: removed
  `SYSTEM_ALERT_WINDOW` from the main manifest.

## Greenlight — FINAL gate (run after all edits)

`cd mobile && greenlight preflight .` → **GREENLIT — no critical issues found**.
Remaining 2 warnings:
1. `[codescan] §1.6 Insecure HTTP URL` — intentional `http://` in
   `mobile/src/api/hovin.spec.ts` fail-closed test fixture.
2. `[playscan] Target API level` — `targetSdk` not discoverable from Gradle
   (Expo managed config); confirm API 36+ at submission.
