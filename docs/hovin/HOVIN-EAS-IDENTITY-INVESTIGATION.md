# HOVIN EAS Identity Investigation — 2026-12-24

**Read-only investigation. No identity field, project, credential, or EAS record was changed.**
Source basis: `docs/hovin/HOVIN-ENGINEERING-RECOVERY-REPORT.md` §1 (evidence I1–I11), re-checked today with read-only commands.

## 1. The two identities

| Identity | What it is | Where it is referenced | Status |
|---|---|---|---|
| `9a64cbe1-fa27-4507-bcc1-b9a48d37f506` / `@hotelsvendorsmobileapp/hotelsvendorsmobileapp` | Live Expo/EAS project, app name `HOVIN`, owner account `hotelsvendorsmobileapp` (`707a1424-bf11-4894-b4ba-052e11efaeda`, 1 app) | `mobile/app.json` `extra.eas.projectId`; `owner: hotelsvendorsmobileapp`; `slug: hotelsvendorsmobileapp`. Re-verified today: `CI=1 npx eas-cli project:info --non-interactive` → `fullName @hotelsvendorsmobileapp/hotelsvendorsmobileapp / ID 9a64cbe1-…`. | **VERIFIED — active, holds the current build lineage** |
| `ec9544d2-fb7d-4806-95b3-dae26d8893e9` / `@hotelsvendors.com/hovin` | Earlier Expo/EAS project (`slug "hovin"`, owner `hotelsvendors.com`) | Not referenced by `mobile/app.json` today. Referenced only in git history: `mobile/app.json` before commit `1a88da6e7` and in the earlier handover narrative; `docs/recovery/mobile-source-of-truth.json` still uses the old slug string `hovin-mobile`. | **VERIFIED to exist; not readable by the current session** (`app.byId` and `app.byFullName("@hotelsvendors.com/hovin")` both return the same `AppEntity[ec9544d2…]` with `UNAUTHORIZED_ERROR`) — so it is not a duplicate reachable from this account |

## 2. Which identity belongs to the shipping HOVIN application

`9a64cbe1…`. Evidence already verified and unchanged:

- All 15 observed EAS builds belong to `9a64cbe1…`, including the latest finished iOS production build 27 (`8e98bb37-7d46-4ec6-8e40-e88f9265c715`) from baseline `2dff75ee…`.
- Native identifiers bound to that project: iOS/Android `com.hotelsvendors.hovin`.
- Current account `hotelsvendors-invo` has `appCount: 0`; the app lives under `hotelsvendorsmobileapp` (`appCount: 1`).

## 3. What changed and when

Commit `1a88da6e7` ("mobile: point EAS at the hotelsvendorsmobileapp project (#149)", 2026-12-19) changed **one file, three values**: `slug` `hovin` → `hotelsvendorsmobileapp`, `owner` `hotelsvendors.com` → `hotelsvendorsmobileapp`, `projectId` `ec9544d2…` → `9a64cbe1…`.

## 4. Duplicate or obsolete?

| Question | Finding | Label |
|---|---|---|
| Is `ec9544d2…` a duplicate of the shipping project? | No — different Expo account, different app entity, different project ID. It is the predecessor project. | **VERIFIED** |
| Is it obsolete? | Cannot be proven from this session: it is not readable by `hotelsvendors-invo` or `hotelsvendorsmobileapp`. Whether a TestFlight/ASC lineage still points at it cannot be asserted. | **UNVERIFIED** |
| Is `9a64cbe1…` bound to ASC app `6835421009`? | `appStoreConnectApp` is `null` on the current project; `mobile/eas.json` still carries historical `ascAppId: "6835421009"`. Association is not proven. | **UNVERIFIED** |
| Does local configuration resolve? | `npx expo config --type public` and `CI=1 npx eas-cli config --json -e production -p ios` exit 0 with `slug: hotelsvendorsmobileapp`. | **VERIFIED** |
| Does the governance validator pass? | No: `npm run test:mobile-source` fails with *"Expo slug does not match the source-of-truth record"* (`app.json` `hotelsvendorsmobileapp` vs `mobile-source-of-truth.json` `hovin-mobile`). | **FAILED** |

## 5. Exact source-of-truth correction required (APPLIED 2026-12-24)

> **Update 2026-12-24:** The correction below was applied to `docs/recovery/mobile-source-of-truth.json` (`expoSlug`, `easOwner`, `easProjectId`) and `scripts/recovery/validate-mobile-source-of-truth.mjs` (now checks slug, owner and projectId). `npm run test:mobile-source` exits 0. A read-only Expo GraphQL query with the logged-in CLI session (`app.byId`) reconfirmed `appStoreConnectApp: null` for `9a64cbe1…`, so ASC linkage remains absent and store submission stays blocked. The original text is kept for history.

The record, not the app, is stale. Recommended correction to `docs/recovery/mobile-source-of-truth.json`:

```json
"canonical": {
  "expoSlug": "hotelsvendorsmobileapp",
  "easProjectId": "9a64cbe1-fa27-4507-bcc1-b9a48d37f506",
  "easOwner": "hotelsvendorsmobileapp",
  …
}
```

and the validator `scripts/recovery/validate-mobile-source-of-truth.mjs` should compare `mobile/app.json` `expo.slug`, `expo.owner`, and `expo.extra.eas.projectId` against those fields (today it compares only the slug string).

Do **not**:
- regenerate, replace, detach, or relink the EAS project;
- revert `mobile/app.json` to `ec9544d2…`;
- edit `mobile/eas.json` `ascAppId` until ASC linkage is proven.

## 6. Decisions required from the owner

1. Approve `9a64cbe1…` / `hotelsvendorsmobileapp` as canonical and authorize the record + validator correction above.
2. Decide whether `ec9544d2…` and ASC app `6835421009` are historical-only, to be archived, or to be re-linked.
3. Before any store submission, verify ASC linkage for the canonical project in the Apple/Expo dashboards (the current `appStoreConnectApp: null` blocks a safe submit).
