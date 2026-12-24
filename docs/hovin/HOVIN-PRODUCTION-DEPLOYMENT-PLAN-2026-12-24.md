# HOVIN — Controlled Production Deployment Plan — 2026-12-24

**Status: PREPARED — NOT EXECUTED.** Nothing in this plan has been run against production. All commands below require the owner approvals listed in §7. Production domain `https://www.hotelsvendors.com`, current production PM2 release and Neon production branch remain untouched.

## 1. Release identity

| Item | Value |
|---|---|
| Release branch | `hovin/recovery-audit-20261222` |
| Verified branch HEAD | `b904649ab` (docs/RC1 evidence only above the built commit) |
| Intended production commit | the merge commit created when the release branch lands on `main` (owner-approved PR/fast-forward). Its content equals `b904649ab`; code content equals `9715f9396` plus docs-only commits. |
| iOS build artifact | EAS build `667cf4e3-d28c-464c-b39f-d4389210715b` (build 29, profile production, distribution store, version 1.0.0, SDK 58.0.0) built from `9715f9396`; fingerprint `97cabaeedecd98ee791bdfcd338971b7c8888dcb` = current HEAD fingerprint; IPA artifact URL on EAS (`applicationArchiveUrl`) |
| Web artifact | produced by `.github/workflows/deploy-production.yml` from the green `main` SHA (standalone package `hv-release.tgz` + protected runtime env) |
| Security fix included | yes — `drizzle.config.json` (leaked Neon URL) deleted, env-driven `drizzle.config.ts` present (`9715f9396`) |
| Evidence pack | `docs/hovin/TESTFLIGHT-EVIDENCE-2026-12-24.md`, `docs/hovin/RC1-PR-SUMMARY.md` |

## 2. Prerequisite gate status (revalidated 2026-12-24)

| Gate | State | Evidence / exact blocker |
|---|---|---|
| Branch verified / clean tree | **COMPLETED — VERIFIED** | branch `hovin/recovery-audit-20261222`, HEAD `b904649ab`, `git status` 0 entries, `origin/main` `7831697b4`, 6 ahead / 0 behind |
| Full release test suite | **COMPLETED — VERIFIED** | `npx tsc --noEmit` PASS; `npm test` **250 files / 1289 tests PASS**; mobile `tsc` PASS + `vitest` **13/57 PASS**; `npm run test:mobile-source` PASS; DB integration/concurrency **9 files / 53 tests PASS**; Next production build PASS (palette guard 1980 rules) |
| Funding/security boundaries | **COMPLETED — VERIFIED** | `boundary-results-rc1.json` **13/13 PASS** (legacy guarantee 410; buyer no lender guarantee; supplier CONFIRMED/SUPPLIER_ACCEPTED/IN_TRANSIT refused; unauthorized funder assignment 409; cross-tenant order reads 404; granted-only supplier RFQ list; quote-accept retry idempotent; mobile accept guard; no new credit/lending endpoint) |
| Recovery predeploy gate | **COMPLETED — VERIFIED (web)** / deploymentReady false for future mobile/external tasks | `node scripts/recovery-gate.mjs --require-predeploy-ready` → `webPredeployOpen: []`, `webPredeployReady: true`, `deploymentReady: false` (open future/mobile/external tasks P1-MOBILE, P1-LEGACY, P0-GROK, P0-INTEGRATIONS, P1-HOVIN-EN-ONLY-RELEASE) |
| O1 push / PR / merge | **BLOCKED** | owner approval required; branch not on origin (`ls-remote` 0 refs) |
| O2 ASC/EAS linkage | **BLOCKED** | Expo GraphQL re-check: `appStoreConnectApp: null` for `9a64cbe1…`; build 29 is `FINISHED`/`STORE` and eligible once linked; submission needs owner approval |
| O3 Neon cloud staging | **BLOCKED** | stored Neon refresh re-checked once → `401 supplied credentials do not pass authentication`; guard probes PASS; procedure in TESTFLIGHT evidence §10 |
| O4 Clerk mobile acceptance | **COMPLETED — VERIFIED** (core buyer/supplier); receiving-at-device **BLOCKED** by funding/carrier gate; supplier order visibility device **NOT CONFIRMED** | §8 of TESTFLIGHT evidence; dev instance `device_trust=false`, production instance still `true` |
| O5 Sentry production/event delivery | **BLOCKED** | no `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` in env or any env file; no `~/.sentryclirc`; server boots gracefully without DSN |
| Production database rehearsal | **BLOCKED** | no authorized access to Neon production to inspect `_prisma_migrations`, take a restorable production backup branch, or rehearse; local migration path verified on disposable PostgreSQL |
| Production env/config inspection | **NOT CONFIRMED** | production secrets live in GitHub `production` environment / VPS runtime env, not accessible from this workstation. Local `.env.local` is **mixed** (production Neon `DATABASE_URL` + Clerk **test** keys `sk_test_`/`pk_test_`) and is **not** production configuration — never run local servers/tasks against it as if production |
| Procurement workflow live staging | **IN PROGRESS** | verified on staging/API/device: onboarding → catalog → RFQ → supplier visibility → quote → anonymous comparison → governed-exception acceptance → order `PENDING_APPROVAL` → buyer approval `APPROVED` → notifications/deep links. Delivery→GRN→invoice→funding: verified in the **integration suite** (53/53 on disposable PostgreSQL, incl. funder assignment/decline/accept guarantee, IN_TRANSIT, GRN, invoice, funding referral, fee invoice); on **live staging** blocked at payment-guarantee/funder boundary (no lender sandbox; no simulated funding claimed) |
| Production deployment | **NOT STARTED** | awaiting §7 approvals |

## 3. Production environment verification (owner/operator run before dispatch)

Required by `.github/workflows/deploy-production.yml` (GitHub `production` environment / VPS runtime credential):

- `PRODUCTION_DATABASE_URL` (database target contract: PostgreSQL scheme, hostname ends `.neon.tech`, `sslmode=verify-full`).
- Live Clerk keys: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` must start `pk_live_`, `CLERK_SECRET_KEY` must start `sk_live_` (the workflow refuses test keys at upload and at activation).
- ETA: `ETA_API_URL`, `ETA_IDENTITY_URL`, `ETA_CLIENT_ID`, `ETA_CLIENT_SECRET`, `ETA_CALLBACK_API_KEY`, `ETA_REGISTRATION_NUMBER`, `ETA_ENVIRONMENT` (`preprod`|`production`), `ETA_SUBMISSION_ENABLED` (`true` only with production ETA + all credentials).
- LLM chain (optional): `GROQ_API_KEY`/`GROQ_MODEL`, `OPENROUTER_API_KEY`/`OPENROUTER_MODEL`, `XAI_API_KEY`/`XAI_MODEL`, `OLLAMA_API_KEY`/`OLLAMA_URL`/`OLLAMA_MODEL`.
- `ANA_WHATSAPP_NUMBER` (optional server-only).
- Runtime baseline from previous release `.runtime-env` (workflow copies it and appends overrides); `SESSION_SECRET` is injected by `deploy/pm2/start-protected.sh` (not by the workflow env block).
- Redis and ETA/notification queues: production topology is VPS-side (`REDIS_URL` in runtime env); verify `redis-cli ping`, `pm2 list`, ETA worker boot logs after deploy.
- Sentry: not wired into deployment env today (no DSN). Production error reporting remains **NOT CONFIRMED** until a DSN is configured.

## 4. Database migration plan

**Pending migrations in this release** (applied only when approved):

1. `20261224120000_notification_targets` — `ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "targetType" TEXT, ADD COLUMN IF NOT EXISTS "targetId" TEXT;` (additive, nullable; idempotent).
2. `20261224130000_governance_pending_approver_fix` — `CREATE OR REPLACE FUNCTION hv_assert_governance_tenant_integrity() ...` (allows same-tenant `PENDING_VERIFICATION` approvers/creators; cross-tenant still rejected — verified by transaction test).

**How production applies them:** the deploy workflow runs `run_tsx scripts/db/migrate-via-client.mjs` on the VPS with the release runtime credential, after copying the release and before preflight/activation. `scripts/db` is included in `hv-release.tar` (includes `migration-series.mjs`, `statement-splitter.mjs`, `baseline-clean-postgres.mjs` needed by the applier). On an existing database with `_prisma_migrations` history, the applier only applies pending directories; on a schema-without-history database it baselines pre-2026-11-17 migrations. `prisma/postgres-controls.sql` is not shipped (only needed for clean baseline creation, not production upgrade).

**Pre-dispatch operator checks (read-only):** on the VPS using the current release runtime env: confirm `_prisma_migrations` finished rows count, confirm the two new migration names are the only pending ones, and confirm the release tar contains `prisma/migrations/20261224120000_notification_targets` and `.../20261224130000_governance_pending_approver_fix`. If unexpected pending migrations appear, **stop** and reconcile before dispatch.

**Backup (mandatory, before migrations):** operator creates a restorable Neon production branch (Neon console or API) from the production branch and validates it (connection + schema spot-check); record branch id and timestamp as the backup reference. The workflow explicitly requires typing `APPLY_AFTER_NEON_BACKUP` in `production_migration_confirmation`.

**Migration ordering & rollback limits:**
- `20261224130000` must run on databases where the governance trigger/function exist (production has the trigger from 20261011/20261013 series; `CREATE OR REPLACE` is safe whether or not the function exists).
- `20261224120000` must precede deploying the app that selects `Notification.targetType/targetId` (the app and migration ship together in this deploy; the workflow applies migrations before activation, so order is satisfied).
- Rollback of the app does not require DB rollback (old code does not select the new columns). If DB rollback becomes necessary after app rollback:
  `ALTER TABLE "Notification" DROP COLUMN IF EXISTS "targetType", DROP COLUMN IF EXISTS "targetId";`
  and re-apply the function body from `prisma/migrations/20261013150000_fix_governance_trigger_dispatch/migration.sql`.
- Disposable-PostgreSQL rehearsal (already passed): fresh baseline + upgrade from pre-upgrade state via both `prisma migrate deploy` and `migrate-via-client`; existing row preserved (`targetType/targetId NULL`); backup `pg_dump` restore identical object counts; rollback/re-apply verified.

## 5. Deployment commands (owner-approved path — DO NOT RUN WITHOUT APPROVAL)

1. Merge the release branch into `main` (owner-approved PR) and wait for required GitHub checks on that exact `main` SHA: `build` and `chromium` both `completed success`.
2. Confirm `node scripts/recovery-gate.mjs --require-predeploy-ready` passes on that SHA (`webPredeployReady: true`).
3. Create/validate the restorable Neon production backup branch; record its id.
4. Dispatch the protected production workflow (requires `production` environment approval):

```bash
gh workflow run deploy-production.yml --ref main \
  -f production_migration_confirmation=APPLY_AFTER_NEON_BACKUP
# watch the run for the exact main SHA
gh run watch "$(gh run list --workflow deploy-production.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
```

What the workflow does automatically: target-contract check → green CI check → package standalone (`hv-release.tgz`) → SSH upload + protected runtime env (live Clerk keys enforced) → verify active release + Nginx `nextjs` upstream on port 3008 → extract to `/var/www/hv-releases/github-<sha>` → run `scripts/db/migrate-via-client.mjs` → `scripts/verify-live-procurement-schema.mjs` → catalog publication script → preflight boot on port 3310 (health + CSP nonce check) → PM2 activation on port 3008 with identity verification → public health check + CSP reconciliation → rollback on any failure.

## 6. Health checks, smoke tests, logs, rollback

**Health check expectation after deploy:**
`GET https://www.hotelsvendors.com/api/health` → `ok:true`, `database:"ready"`, `authorization:"configured"`, `sourceCommit:<main-sha>`, `releaseId:"github-<main-sha>"`, `scrapedMedia:false`. CSP: exactly one header with nonce-based `script-src`, no `unsafe-inline`/`unsafe-eval`.

**Post-deploy smoke scenarios (owner/operator with live Clerk accounts; no invented credentials):**
1. Public `/api/health` + `/` CSP headers + `/hovin` page loads.
2. Web sign-in with a live test account; `/api/v2/me` identity; role workspace loads.
3. Tenant isolation spot-check with a second tenant account (cross-tenant order/RFQ reads refused).
4. Procurement smoke per role: buyer RFQ create + idempotent replay; supplier granted RFQ + quote; buyer quote compare; order approval gate; supplier dispatch gate (payment guarantee); GRN evidence upload; notification list + deep-link target.
5. `pm2 list` shows `hotels-vendors-production` online on port 3008 with expected `HV_SOURCE_SHA`; `pm2 logs` clean; Redis `PING` = PONG; ETA worker boot line present; no ETA dead-letter growth unless expected.
6. Check `/api/health` `scrapedMedia:false`; verify error reporting availability (currently no Sentry DSN → **NOT CONFIRMED** until DSN configured).
7. Mobile: after TestFlight approval/install, sign in against `https://www.hotelsvendors.com` with a live test account and repeat buyer/supplier smoke; confirm `/api/v2/mobile/*` rate limiting (429 after burst) and push/notification deep-link behavior.

**Rollback commands (operator, VPS):** the workflow automatically restores the previous release if `verify_process_identity`/health/CSP fails. Manual rollback if a post-activation regression is found:
```bash
# on VPS, as the deploy user:
pm2 delete hotels-vendors-production
PREV=/var/www/hv-releases/github-<previous-sha>
HV_RUNTIME_ENV_FILE="$PREV/.runtime-env" HV_RELEASE_ID="github-<previous-sha>" \
HV_SOURCE_SHA="<previous-sha>" PORT=3008 NODE_ENV=production \
  pm2 start "$PREV/deploy/pm2/start-protected.sh" --interpreter bash \
  --name hotels-vendors-production --cwd "$PREV" --time
pm2 save
# verify:
node /tmp/hv-verify-pm2-<sha>.mjs --phase rollback --release-root /var/www/hv-releases --port 3008 --expected-sha <previous-sha>
curl -fsS https://www.hotelsvendors.com/api/health
# nginx CSP backup if needed: $RELEASE/nginx-csp-before-<sha>.conf → restore, nginx -t, systemctl reload nginx
```
**Recovery conditions (stop rollout / roll back):** health not `ok:true`/`database:ready`/`authorization:configured`; `sourceCommit` mismatch; CSP check failure; PM2 identity mismatch; migration failure or unexpected pending migration; smoke test failure on auth/tenant isolation/funding boundary; elevated 5xx in logs.

## 7. Exact approvals required (owner)

1. **Source control:** authorize push of `hovin/recovery-audit-20261222` (`b904649ab`, 6 commits ahead of `origin/main` `7831697b4`) and merge/PR into `main`.
2. **Production migration & deploy:** after merging to `main` and green CI, create a restorable Neon production backup branch, then authorize dispatch of `deploy-production.yml` with `APPLY_AFTER_NEON_BACKUP`. (No owner authorization exists yet → status **NOT STARTED**.)
3. **TestFlight:** link App Store Connect app `6835421009` to EAS project `9a64cbe1…`, then explicitly approve `eas submit` of build 29.
4. **Neon cloud staging (O3):** renew Neon credentials to run the isolated staging procedure (not required for production deploy; staging currently runs locally).
5. **Sentry (O5):** supply DSN + alert routing.
6. **Clerk dev setting:** decide whether to keep `device_trust=false` on dev instance `ins_3JvrYAeTnQDVGhsrkeIE8qXYmT4` or restore it (production instance untouched).
