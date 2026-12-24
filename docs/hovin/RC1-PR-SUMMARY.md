# HOVIN RC1 — Release Branch PR Summary

**Branch:** `hovin/recovery-audit-20261222` (local only — **not pushed**)
**Base:** `origin/main` at `7831697b4c26b73cafed5b9cfaf61117fe4c646c`
**Head at preparation:** `c4b24afcf9a8ca77c4f0935b41e42c1ba347c751`
**Divergence:** branch is **5 commits ahead / 0 behind** `origin/main` at verification start (plus the RC1 documentation commit produced by this turn); `origin/main` has not moved since.

## Commits (oldest → newest)

| Commit | Date | Summary |
|---|---|---|
| `949d53e98` | 2026-12-24 | `feat(hovin): complete HOVIN production release implementation` — mobile engine fixes, notification deep-link persistence + migration, quote-acceptance safeguards, rate limiting on every `/api/v2/mobile/*` route, RTL clipping fix, PostgreSQL migration compatibility tooling (`scripts/db/baseline-clean-postgres.mjs`, `prisma/postgres-controls.sql`, statement splitter/applier fixes), governance trigger forward-fix migration `20261224130000_governance_pending_approver_fix`, evidence docs |
| `9715f9396` | 2026-12-24 | merge of `origin/main` security fix — removes the committed Neon connection URL from `drizzle.config.json` (replaced by env-driven `drizzle.config.ts`) |
| `8d86e95df` | 2026-12-24 | staging release execution log + authenticated E2E results JSON + staging device screenshots |
| `843db6381` | 2026-12-24 | TestFlight evidence pack — build reconciliation proof, boundary results, device automation evidence |
| `c4b24afcf` | 2026-12-24 | fingerprint-parity confirmation at latest HEAD |
| *(this turn)* | 2026-12-24 | RC1 acceptance update to the evidence pack, PR summary, RC1 boundary regression results, device-acceptance screenshots |

**Total diff vs `origin/main`:** 151 files (+~4.3k lines) covering `app/`, `lib/`, `mobile/`, `prisma/`, `scripts/db/`, `tests/`, `docs/`, `drizzle.config.*`, `vitest.integration.config.ts`.

## Security / hygiene audit (branch diff vs origin/main)

- **Secret pattern scan over all 151 changed files:** 0 hits (`sk_live_`/`sk_test_`/`pk_live_`/`gsk_`/`xai-`/`npg_`/postgres credentials/private keys/JWTs/AWS keys).
- **Tracked env files:** only `.env.example` (placeholders only). `.env`, `.env.local`, `mobile/.env`, `.env.staging` are gitignored and **not tracked** (checked with `git ls-files` + `git check-ignore`).
- **Generated artifacts:** none tracked from `node_modules/`, `.next/`, DerivedData, `.DS_Store`, `xcuserdata`, or signing profiles. `mobile/android/app/debug.keystore` is the standard Android debug keystore already present on `origin/main`.
- **Security fix retained:** `drizzle.config.json` (leaked URL) is deleted and env-driven `drizzle.config.ts` exists in the branch; verified via merge commit `9715f9396`.
- **Test accounts:** only synthetic `@staging.hvin.example.com` addresses appear in docs; no passwords/tokens are committed anywhere (device test passwords live only in the session temp directory, not the repo).

## Release test evidence (post-merge, re-run 2026-12-24)

| Suite | Command | Result |
|---|---|---|
| Root TypeScript | `npx tsc --noEmit -p tsconfig.json` | PASS |
| Root tests | `npm test` | **250 files / 1289 tests PASS** |
| Mobile TypeScript | `cd mobile && npx tsc --noEmit` | PASS |
| Mobile tests | `cd mobile && npx vitest run` | **13 files / 57 tests PASS** |
| Mobile source-of-truth | `npm run test:mobile-source` | PASS |
| Mobile release readiness | `cd mobile && node scripts/release-readiness.mjs` | PASS (5 env warnings: EXPO_TOKEN/Clerk key/API origin/store URLs unset in shell) |
| DB integration/concurrency | `HV_RUN_DB_INTEGRATION=1 npx vitest run --config vitest.integration.config.ts` | **9 files / 53 tests PASS** (fresh migration-built scratch PostgreSQL) |
| Production build | `SESSION_SECRET=<ephemeral> npm run build` | PASS (palette guard PASS 1980 rules) |
| Funding/security boundaries | RC1 boundary regression | **13/13 PASS** (`staging-2026-12-24/boundary-results-rc1.json`) |
| Build fingerprint parity | `eas-cli fingerprint:generate --platform ios` | `97cabaeedecd98ee791bdfcd338971b7c8888dcb` = build 29 fingerprint |

## Rollback approach

1. **Source:** branch is unpushed; rollback is simply not merging/pushing it, or reverting the merge/squash commit on `main` — `origin/main` itself is untouched (`7831697b4`). No force-push, rebase, or history rewrite needed.
2. **Database (staging/production when authorized):** the two new migrations are additive/forward-only:
   - `20261224120000_notification_targets` adds two nullable columns (`Notification.targetType`, `targetId`); rollback = drop the columns after rolling back application code (old code does not select them).
   - `20261224130000_governance_pending_approver_fix` replaces function `hv_assert_governance_tenant_integrity()`; rollback = re-run the function body from `prisma/migrations/20261013150000_fix_governance_trigger_dispatch/migration.sql`.
   - Verified backup/restore/rollback rehearsal on disposable PostgreSQL (`HOVIN-PRODUCTION-EXECUTION-2026-12-24.md` §2: `pg_dump` → restore → identical object counts; drop columns → 0 → reapply → 2).
3. **Mobile:** build 29 (IPA `667cf4e3…`) is independent of the docs commits; previous build 27/26 remain available in EAS as rollback candidates; no submission has occurred.
4. **Web deploy:** previous release remains deployable; revert the app commit and redeploy — no destructive schema step required.

## Owner actions required before publication

1. Approve **push** of `hovin/recovery-audit-20261222` and PR/merge into `main` (this summary is the PR body).
2. TestFlight: link ASC app `6835421009` to EAS project `9a64cbe1…`, then explicitly approve submission of build 29.
3. (Optional) Renew Neon credentials to run the prepared cloud staging procedure (`HOVIN-STAGING-RELEASE-2026-12-24.md` + RC1 evidence §O3).
4. Provide Sentry DSN and alert routing (O5).
