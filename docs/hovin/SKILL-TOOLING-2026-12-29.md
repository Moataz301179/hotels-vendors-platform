# HOVIN + Web design/quality skills installed (2026-12-29)

## Installed from GitHub

| User request | Installed skill/tool | Source | Applied to |
| --- | --- | --- | --- |
| Apple design | `apple-design` | `emilkowalski/skills` | Web + HOVIN interaction/motion guidance |
| SwiftUI pro | `swiftui-pro` | `twostraws/swiftui-agent-skill` | HOVIN native Swift review |
| Mobile build | `mobilebuildmcp` + CLI `mobilebuildmcp` 2.7.1 | `getsentry/mobilebuildmcp` | HOVIN iOS build/device workflow (MCP server via `npx mobilebuildmcp mcp`) |
| App Store screenshots | `app-store-screenshots` | `parthjadhav/app-store-screenshots` | HOVIN App Store / Play screenshot editor (installed; not scaffolded yet) |
| Greenlight | `greenlight` + CLI `greenlight` 0.2.0 | `revylai/greenlight` | HOVIN pre-submission compliance scan |

Install command: `npx skills add <source>@<skill> -y`; lock recorded in `skills-lock.json`.

## Web equivalents installed

| Mobile skill | Web equivalent |
| --- | --- |
| `apple-design` | Same `apple-design` skill (written for web) + `web-design-guidelines` (`vercel-labs/agent-skills`) |
| `swiftui-pro` | `vercel-react-best-practices` (`vercel-labs/agent-skills`) |
| `greenlight` | `accessibility` (`addyosmani/web-quality-skills`) + existing postbuild gates and Playwright suites |
| `mobile-build` | Existing Next build + CI/Browser E2E/Authenticated E2E + `walkthrough-artifacts` |
| `app-store-screenshots` | `walkthrough-artifacts` / Playwright browser screenshots |

## HOVIN Greenlight result

`cd mobile && greenlight preflight .`

- **GREENLIT — no critical issues found**
- Fixed 3 warnings in `mobile/app.json` (description + privacy policy URL) and
  `mobile/src/api/hovin.spec.ts` (`https://`).
- Remaining 2 Android warnings:
  1. targetSdk not discoverable from Gradle (comes from Expo managed config);
     confirm API 36+ at submission.
  2. SYSTEM_ALERT_WINDOW in generated AndroidManifest (Expo dev overlay);
     review/remove before Play submission if not needed.

## SwiftUI Pro review

HOVIN is Expo React Native; the only Swift files are the generated
`AppDelegate.swift` and `SceneDelegate.swift` (ExpoAppDelegate/SceneDelegate).
No SwiftUI views or deprecated SwiftUI APIs are present. The native shell is
left unchanged.

## MobileBuildMCP

Skill installed and CLI reachable through `npx --yes mobilebuildmcp`. The
interactive project-defaults wizard requires a TTY (`setup`); run it once to
write `.mobilebuildmcp/config.yaml` for HOVIN and enable device/UI workflows,
then restart the agent session so the MCP tools appear. The physical iPhone
(`MOZ`, iPhone 15 Pro Max) is paired and available.
