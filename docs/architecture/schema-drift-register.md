# Schema drift register — production reconciliation evidence

- **Date:** 2026-11-21
- **Source revision:** branch `staging/5-code-stack-onboarding-coverage-operating-category` (this cleanup pass)
- **Method:** read-only live queries against the owner-recovered Neon production URL (gitignored `.env.local`, never printed or committed) plus `prisma migrate diff --from-url ... --to-schema-datamodel prisma/schema.prisma --script` into a temporary file outside the repo. No destructive SQL was applied.

## Pre-fix verified facts (historical snapshot, superseded by the ledger closure below)

| Measurement | Value |
|---|---|
| Prisma models in `prisma/schema.prisma` | 184 |
| Live `public` base tables | 184 |
| Model names with an exact live table name | 157 |
| Schema models with **no** live table | 27 |
| Live tables with **no** schema model | 27 |
| Repository migration folders | 75 at the pre-fix snapshot (74 previously applied + `20261121020000_audit_log_immutability`); **76** at current HEAD after `20261121030000_add_chart_of_accounts_and_journal_lines` |
| Pending migrations at check time | 0 after applying the audit-trigger migration |

### 27 schema models without a live table
`AccountingEvent`, `AiChatSession`, `ChartOfAccount`, `CreditLine`, `DepartmentBudget`, `DepartmentBudgetAssignment`, `DepartmentBudgetEstablishment`, `DepartmentBudgetInheritance`, `DimensionRecord`, `DimensionStore`, `DimensionStoreConfig`, `DimensionStoreTopicConfig`, `DisputeCredit`, `InterestAccrual`, `InterestAccrualRule`, `JournalLine`, `LatestPriceWinnerHeat`, `PaymentAllocation`, `PurchaseOption`, `PurchaseOrder`, `PurchaseOrderApproval`, `PurchaseOrderHistory`, `PurchaseOrderLineItem`, `Schedule`, `SolverApprovalWaitPeriod`, `TimeSpentRecord`, `ToleranceRule`.

### 27 live tables without a schema model
`CatalogEvidence`, `CatalogItem`, `CatalogSource`, `DeliveryProof`, `DriverMagicLink`, `EtaSubmission`, `ExtractedLineItem`, `LedgerMappingOverride`, `LedgerMappingSuggestion`, `OnboardingStepProgress`, `ReconciliationJob`, `ReconciliationMatch`, `ReconciliationUpload`, `Rfq`, `RfqItem`, `RfqResponse`, `SourcingRequest`, `_PermissionToRole`, `_prisma_migrations`, `evidence_records`, `intelligence_edge`, `intelligence_updates`, `need_findings`, `network_insights`, `opportunity_packages`, `savings_ledger`, `spend_upload_record`.

### Generated diff composition (not applied)
The full schema→live diff contains 27 `CREATE TABLE`, 25 `DROP TABLE`, 143 `ALTER TABLE`, 131 `CREATE …`, 27 `DROP COLUMN`, 65 `DROP CONSTRAINT`, 52 `ALTER COLUMN`, 9 `SET NOT NULL`, 15 `DROP DEFAULT`, 7 `DROP TYPE` and 48 `RENAME` statements.

**Decision:** do not auto-apply this diff. It contains destructive operations against a live production database and matches the out-of-band history already described in `docs/architecture/system-map.md`. A reviewed, owner-approved additive-only plan with backup/restore verification is required before any further alignment. The previously reported "96 of 184 models without a migration" is a repository-history fact (no committed `CREATE TABLE`), not the same as the live-table parity measured here; the disputed 96/112 figure is therefore retired in favour of these two distinct, measured facts.

## Audit-log immutability — CLOSED

- `prisma/migrations/20261121020000_audit_log_immutability/migration.sql` commits the previously manual trigger as idempotent, reviewed SQL.
- Applied to production with `prisma migrate deploy`; `prisma migrate status` reports no pending migrations.
- Verified live: trigger `hv_audit_log_immutable` exists on `"AuditLog"`.
- Verified behaviour: a guarded `UPDATE` against one existing row was rejected with `append-only`; `AuditLog` row count was unchanged (376 rows). No business data was modified.

## Ledger runtime drift — CLOSED at `b9ba5d5c`

- **Live-reachable gap:** `GET /api/v2/finance/ledger` → `lib/accounting/ledger-summary.ts:39,44` queries `ChartOfAccount` and `JournalLine`. With no live tables this path returned `500 LEDGER_UNAVAILABLE`.
- **Fix:** `prisma/migrations/20261121030000_add_chart_of_accounts_and_journal_lines/migration.sql` is additive-only and idempotent: it creates enums `CoaAccountType`/`JournalLineSide`, both tables with the exact schema columns/indexes, and one guarded `ALTER TABLE ... ADD CONSTRAINT` for `JournalLine_accountId_fkey`. There is no `DROP`, column `ALTER`, or DML. Applied to production with `prisma migrate deploy`; the committed SQL checksum matches `_prisma_migrations`.
- **Live verification:** `ChartOfAccount` and `JournalLine` exist with both enums; tenant-scoped `chartOfAccount.findMany()` and `journalLine.findMany()` return cleanly (0 rows). No destructive DDL was applied.
- **Post-fix parity (measured live at `b9ba5d5c`):** 184 models, 186 live base tables, **25** schema models without a live table (down from 27), 27 live tables without a schema model. `ChartOfAccount` and `JournalLine` are no longer in the model-only set.

## Remaining risk (owner-gated)

- Live table parity and repository migration reproducibility are not equivalent. Runtime features backed by the remaining **25** schema-only models have no live table and must be treated as unavailable until the additive plan is applied. A static import-graph check found no `app/**/route.ts` or `page.tsx` reaching these today, so the drift is latent rather than live-reachable; wiring any of them into a route without additive tables would recreate a runtime failure.
- A scheduled `verifyAuditChain()` worker with alerting is not yet implemented; the append-only trigger is the enforced control, chain verification remains on-demand via `exportAuditLog()`.
