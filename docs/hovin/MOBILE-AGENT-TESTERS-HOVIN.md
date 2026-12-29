# HOVIN mobile-agent-testers inputs

Skill installed: `pierridotite/mobile-agent-testers@mobile-agent-testers`
(registry Snyk rating: High — review upstream template before using).

The skill creates a separate **testers repo** in the owner's GitHub account and
runs AI personas on GitHub-hosted simulators/emulators. It does not install the
app on a physical iPhone (for that use the paired device with
`mobilebuildmcp` or `npx expo run:ios --device`).

## Inputs for the testers workflow

| Input | Value |
| --- | --- |
| `source_repo` | `Moataz301179/hotels-vendors-platform` |
| `ref` | `main` |
| `app_dir` | `mobile` |
| `app_id` | `com.hotelsvendors.hovin` |
| framework | `expo` (auto-detected) |

## Personas to enable

Select iOS/Android personas that cover: Arabic RTL, English, largest Dynamic
Type, dark mode, small phone, a receiver who denies camera/location permission,
and a supplier responding to an RFQ.

## HOVIN-specific brief notes

- Roles: HOTEL receiver, SUPPLIER, CARRIER, DESK handoff.
- Sign-in via Clerk; use Clerk test identities from the E2E test instance.
- Check: Work queue, task tap → detail transition, status change feedback,
  receive flow camera permission, Arabic RTL layout, Reduce Motion.
- Out of scope: production data, payments, ETA submission internals.
- Add analytics/API production hosts to `block_hosts` so test runs never reach
  production statistics.
