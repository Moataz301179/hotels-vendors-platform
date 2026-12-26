# HOVIN — Production Execution Log — 2026-12-24

Execution record for the production-release mandate. No production deploy, migration, push, store submission, or production infrastructure change was performed.

## 1. Source control

- Repository: `/Users/Moatazi/hotels-vendors-new`, branch `hovin/recovery-audit-20261222`, HEAD `2dff75eec87c3446d90403d55ef0735327c9fe61`.
- Working tree preserved (96 entries at end of this phase; no reset/clean/stash/branch switch).
- `git fetch origin main` showed `main` advanced by one commit:
  - `7831697b4 chore(security): remove the committed Neon connection URL from drizzle config` (3 files)
  - Zero overlap with the dirty files (`comm` intersection empty). No conflict.
- `hovin/recovery-audit-20261222` is not published on origin (0 refs). No commit or push made: the source-of-truth record names canonical branch `main`, and publishing/merging this work still needs owner approval and a decision on landing it via the local branch/PR.

## 2. PostgreSQL migration blocker — RESOLVED locally (verified on disposable PostgreSQL)

### Root cause (verified)
- `prisma/schema.prisma` is PostgreSQL; the migration history starts as SQLite-era SQL.
- `20260501082822_init` uses `DATETIME` (invalid in PostgreSQL) and four early migrations use SQLite `PRAGMA ...` lines; `20260501121709` / `20260501133850` / `20260501161123` / `20260501203253` use the SQLite "redefine table" drop/rename pattern which PostgreSQL rejects while inbound FKs reference the table.
- `20260502000000_add_tenant_rbac_schema` is a full-schema replacement that also creates tables already created by `init` (and one historical file begins with a captured CLI banner line). The chain is therefore not linearly replayable on PostgreSQL.
- The estate was built with `prisma db push`; the VPS applier (`scripts/db/migrate-via-client.mjs`) baselines pre-2026-11-17 migrations. Historical migration bytes are checksummed in `docs/recovery/applied-migration-checksums.json` and remain untouched.

### Repair strategy (forward-compatible, preserves history)
- **Clean PostgreSQL baseline** `scripts/db/baseline-clean-postgres.mjs`:
  - refuses non-empty databases (existing installations keep their history/upgrade path);
  - applies current schema SQL (`prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`);
  - applies `prisma/postgres-controls.sql` (SQL-only controls Prisma cannot express: 5 partial unique indexes, governance tenant-integrity function + 4 triggers, 15 CHECK constraints, AuditLog append-only trigger, NetworkTransactionEvent append-only trigger);
  - records all historical migrations in `_prisma_migrations` with original file SHA-256 checksums.
- `scripts/db/migrate-via-client.mjs`: on an empty database delegates to the clean baseline; on an existing schema without history baselines pre-series migrations; applies pending migrations with PostgreSQL normalization (`DATETIME`→`TIMESTAMP(3)`, skip `PRAGMA`, strip captured CLI banner) and FK-safe table rebuilds. `scripts/db/statement-splitter.mjs` splits statements respecting dollar quotes and SQL comments.
- `scripts/setup-test-db.sh` now builds integration-test databases through `migrate-via-client.mjs` (clean baseline on empty DB).

### Defect found and fixed while verifying migration parity
- The governance trigger rejected onboarding: the onboarding route creates the first `ProcurementApprovalPolicy` while the owner is `PENDING_VERIFICATION`, but the historical trigger required `ACTIVE`.
- New forward migration `prisma/migrations/20261224130000_governance_pending_approver_fix/migration.sql` replaces `hv_assert_governance_tenant_integrity()` so `PENDING_VERIFICATION` same-tenant members are accepted as approvers/creators while tenant isolation remains enforced. `prisma/postgres-controls.sql` carries the same fixed function for clean baselines.
- Also fixed the integration harness: `vitest.integration.config.ts` now sets `fileParallelism: false` because files race on shared scratch-DB permission upserts (reproduced 409 on fresh DB; stable after fix).

### Verification executed (PostgreSQL 16.16, local disposable cluster, loopback only, stopped/removed after)
| Check | Command | Result |
|---|---|---|
| Clean baseline | `DATABASE_URL=…scratch node scripts/db/baseline-clean-postgres.mjs` | **PASS** — current schema + controls, 89 migrations recorded |
| Clean replay via applier | `DATABASE_URL=…scratch node scripts/db/migrate-via-client.mjs` on empty DB | **PASS** — delegates to clean baseline |
| Prisma status/deploy | `npx prisma migrate status` / `npx prisma migrate deploy` | **PASS** — 89 found, database schema up to date, no pending |
| Schema parity vs `prisma db push` | object diff (columns/indexes/constraints) + counts | Tables 191 schema (+1 `_prisma_migrations`), FKs 264=264, baseline has +2 partial indexes and 15 CHECK constraints + 6 triggers; no column drift outside `_prisma_migrations` |
| Integration + concurrency | `HV_RUN_DB_INTEGRATION=1 npx vitest run --config vitest.integration.config.ts` (twice on fresh DBs) | **PASS 9 files / 53 tests** each run |
| Migration SQL standalone | drop target columns then `psql -f prisma/migrations/20261224120000_notification_targets/migration.sql` | **PASS** — `targetType`/`targetId` text nullable added |
| Upgrade (Prisma CLI) | baseline DB with pre-upgrade state + fixture row; `npx prisma migrate deploy` | **PASS** — applied `20261224120000_notification_targets` + `20261224130000_governance_pending_approver_fix`; existing Notification row preserved (`Legacy alert`, targets NULL); function updated; status up to date |
| Upgrade (VPS applier) | same pre-upgrade state; `node scripts/db/migrate-via-client.mjs` | **PASS** — 2 to apply, 2 applied, 89 recorded; columns + fixed function verified |
| Governance trigger behavior | SQL transaction test | **PASS** — cross-tenant approval policy rejected; pending same-tenant accepted |
| Backup/restore | `pg_dump` → restore into second DB; compare counts | **PASS** — 192 tables, 264 FKs, 903 indexes, 15 checks, 6 triggers, 89 migrations identical |
| Rollback/reapply | drop target columns on restore clone, reapply migration SQL | **PASS** — 0 → 2 columns |

## 3. Arabic/RTL clipping defect — RESOLVED and verified on iOS simulator

- Cause: proposal evidence values rendered with `textAlign: "auto"` under RTL context clipped the last glyph (`PO-1042` → `PO-104:`).
- Fix in `mobile/src/screens/surfaces.tsx` (`ProposalBlock`): label container `flexShrink: 1`, value container `flexShrink: 0`, explicit `writingDirection: "ltr"` and `textAlign: isRtl ? "left" : "right"` for evidence values.
- Verification: `EXPO_PUBLIC_HOVIN_VISUAL_REVIEW=1 npx expo run:ios --configuration Release -d 4CBD0195-D1A9-4975-8AA0-68522E086168 --no-bundler` built/installed/launched; simulator screenshots:
  - `docs/hovin/evidence-2026-12-24/review-arabic-home-fixed.png` — `PO-1042` renders fully, RTL order preserved.
  - `docs/hovin/evidence-2026-12-24/review-hotel-home-after-rtl-fix.png` — English layout unchanged (control).
- Arabic remains a deferred release-scope language (decision unchanged); the clipped layout defect itself is fixed.

## 4. Verification battery (after all changes)

| Check | Command | Result |
|---|---|---|
| Root TypeScript | `npx tsc --noEmit -p tsconfig.json` | PASS |
| Root tests | `npm test` | **PASS 250 files / 1288 tests** |
| Mobile TypeScript | `cd mobile && npx tsc --noEmit` | PASS |
| Mobile tests | `cd mobile && npx vitest run` | **PASS 13 files / 57 tests** |
| Mobile source-of-truth | `npm run test:mobile-source` | PASS (exit 0) |
| Mobile release readiness | `cd mobile && node scripts/release-readiness.mjs` | PASS with 5 env warnings |
| DB integration/concurrency | see §2 | PASS 9 files / 53 tests |

## 5. Still blocked on owner-controlled inputs (exact list)

1. **Source control landing:** owner decision/approval to commit the preserved work on `hovin/recovery-audit-20261222` (or land via a reviewed branch/PR onto `main`) and push; remote `main` has one non-overlapping security commit to incorporate. No push/commit made.
2. **Staging infrastructure:** non-production Clerk instance keys + test users (buyer, receiving clerk, supplier owner, carrier); isolated Neon branch/database URL; evidence storage bucket/credentials; Redis URL; staging API origin and env/secrets; monitoring/crash-reporting DSN. None exist in this workspace/env (`STAGING_*`, `EXPO_TOKEN`, `SENTRY_DSN`, bucket vars unset).
3. **App Store Connect / EAS:** link ASC app `6835421009` to EAS project `9a64cbe1…` (`appStoreConnectApp: null`); Apple signing/provisioning credentials (or authorized EAS production build); commit required before EAS build; no EAS build or submission performed.
4. **Staging migration application:** owner/operator approval to apply `20261224120000_notification_targets` and `20261224130000_governance_pending_approver_fix` to the staging database before deploying this code; no production database touched.
5. **Store metadata/privacy compliance:** App Store privacy disclosures and metadata approval.
6. **Product boundaries unchanged:** mobile quote acceptance stays disabled pending owner decision; invoice/funding/settlement remain outside mobile/external provider. Arabic RTL defect fixed; Arabic language remains deferred by prior decision.

## 6. Production release gate status

Locally executable work is complete: PostgreSQL migration compatibility blocker repaired and verified (clean baseline, upgrade, backup/restore, rollback), governance onboarding defect fixed, integration/concurrency suite passes on migration-built PostgreSQL, and the RTL clipping defect is fixed on a Release iOS build. The production gate is **not yet met** because authenticated staging E2E, staging security runtime (Redis/webhook replay/storage ACL), monitoring, EAS signing/ASC linkage, and source-control landing require the owner inputs in §5. No production migration, deployment, push, or store submission was performed.
