# HV + HOVIN — Verification Register

Every `COMPLETED — VERIFIED` claim in the backlog must have a row here with command, result and artifact. `NOT CONFIRMED` means not executed/observed; staging evidence is never production verification.

## A. Baseline (cycle 2026-12-24, before new work)

| ID | Claim | Command | Result | Artifact |
|---|---|---|---|---|
| V-01 | Correct repository/branch/HEAD | `git branch --show-current; git rev-parse HEAD; git status --porcelain` | `hovin/recovery-audit-20261222` @ `5febe0b4595fecfebdb74a14afff317facbc37af`; clean tree | this log; git |
| V-02 | Root TypeScript clean | `npx tsc --noEmit -p tsconfig.json` | PASS (exit 0) | shell output |
| V-03 | Root test suite | `npm test` | 250 files / 1289 tests PASS (pre-new-test count) | vitest output |
| V-04 | Mobile TypeScript + tests | `cd mobile && npx tsc --noEmit && npx vitest run` | PASS; 13 files / 57 tests PASS | vitest output |
| V-05 | Source-of-truth validator | `npm run test:mobile-source` | PASS | shell output |
| V-06 | DB integration/concurrency suite | `HV_RUN_DB_INTEGRATION=1 npx vitest run --config vitest.integration.config.ts` against disposable PostgreSQL | 9 files / 53 tests PASS | vitest output; `docs/hovin/HOVIN-PRODUCTION-EXECUTION-2026-12-24.md` |
| V-07 | Funding/security boundary | RC1 boundary regression (staging HTTP) | 13/13 PASS | `docs/hovin/staging-2026-12-24/boundary-results-rc1.json` |
| V-08 | Device acceptance evidence present | `ls docs/hovin/staging-2026-12-24/` | screenshots + e2e/boundary JSON present (25 files) | folder |
| V-09 | Recovery predeploy gate | `node scripts/recovery-gate.mjs --require-predeploy-ready` | `webPredeployOpen:[]`, `webPredeployReady:true`, `deploymentReady:false` | shell JSON output |
| V-10 | Production state | — | `NOT CONFIRMED` (owner-gated; no production access/authorization) | `HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md` |

## B. Cycle 2026-12-24 work items

| ID | Claim | Command | Result | Artifact |
|---|---|---|---|---|
| V-11 | Solver budget/commitment/approval briefs implemented & unit/route verified | `npx vitest run tests/p0/solver-budget-brief.spec.ts` | **9 tests PASS** (4 classifier + 3 builder + 2 route) | `tests/p0/solver-budget-brief.spec.ts` |
| V-12 | New module typechecks with the app | `npx tsc --noEmit -p tsconfig.json` | PASS (exit 0) | shell |
| V-13 | Full suite after new code (cycle end) | `npx tsc --noEmit -p tsconfig.json && npm test` | `TSC_OK`; **251 files / 1298 tests PASS** (was 250/1289; +1 file/+9 tests from solver budget brief) | vitest output 2026-12-24 13:54 |
| V-14 | No production change / no push / no migration | `git status --porcelain` (only docs + new solver files, local commit) | local branch only; origin untouched | git |
| V-15 | AP/GL workflow completeness | code inspection (`AccountsPayable` model none; invoice/payment/journal exist) | **PARTIAL — NOT CONFIRMED as complete AP workflow** | backlog G-02/G-03 |
| V-16 | External accounting integrations | registry inspection | only `FILE_DROP`+`WEBHOOK`; SAP/OPERA absent/stub → **EXTERNAL DEPENDENCY** | `lib/integration/connectors/index.ts` |
| V-17 | Supplier scorecard consumer | `grep buildSupplierScorecard app lib` | definition only — no API/UI consumer → **PARTIAL** | backlog G-05 |
| V-18 | Multi-property consolidated report | `grep consolidated app/api/v2` | none → **NOT STARTED** | backlog G-06 |
| V-19 | Real-device offline receiving | — | **BLOCKED** (requires guaranteed IN_TRANSIT order; funder boundary) | backlog G-01 |
| V-20 | Paid pilot | — | **COMMERCIAL VALIDATION REQUIRED** (no signed customer evidence) | `docs/commercial/EGYPT-PAID-PILOT-PLAN.md` |

## C. How to verify each future claim
- Every new route/service: add a test under `tests/p0/` (contract) and, where DB semantics matter, under `tests/integration/`.
- Every release claim: run `npx tsc --noEmit -p tsconfig.json`, `npm test`, `cd mobile && npx tsc --noEmit && npx vitest run`, and `HV_RUN_DB_INTEGRATION=1 npx vitest run --config vitest.integration.config.ts`.
- Every production claim: must include live `/api/health` JSON with `sourceCommit` + `releaseId` and a same-SHA deployment record; staging output alone is insufficient.

## D. Cycle 2026-12-24 (second cycle: G-12, G-05, G-06, G-02)

| ID | Claim | Command | Result | Artifact |
|---|---|---|---|---|
| V-21 | Baseline re-verified | `git branch --show-current; git rev-parse HEAD; git status --porcelain` | `hovin/recovery-audit-20261222` @ `c6aedf4e5`, clean, 8 ahead / 0 behind `origin/main` | git |
| V-22 | G-12 inheritance repair | `npx vitest run tests/p0/budget-inheritance.spec.ts` | **8 tests PASS** | `tests/p0/budget-inheritance.spec.ts` |
| V-23 | G-05 supplier performance | `npx vitest run tests/p0/solver-supplier-performance.spec.ts` | **6 tests PASS** | `tests/p0/solver-supplier-performance.spec.ts` |
| V-24 | G-06 consolidated reporting | `npx vitest run tests/p0/consolidated-reporting.spec.ts` | **6 tests PASS** | `tests/p0/consolidated-reporting.spec.ts` |
| V-25 | G-02 AP lifecycle | `npx vitest run tests/p0/payables-lifecycle.spec.ts` | **16 tests PASS** | `tests/p0/payables-lifecycle.spec.ts` |
| V-26 | AP migration SQL validity | apply `prisma/migrations/20261224150000_accounts_payable/migration.sql` to empty disposable PG; query `information_schema`/`pg_indexes`/`pg_type` | `payable_table=1`, `indexes=7`, `enum=1` | shell output |
| V-27 | Fresh migration-built DB + integration regression | `HV_TEST_DATABASE_URL=…hovin_verify_scratch bash scripts/setup-test-db.sh` (90 migrations) then `HV_RUN_DB_INTEGRATION=1 npx vitest run --config vitest.integration.config.ts` | 90 migrations recorded; `payable_exists=true`; **9 files / 53 tests PASS** | shell output |
| V-28 | Root TypeScript + full suite | `npx tsc --noEmit -p tsconfig.json && npm test` | PASS; **255 files / 1334 tests PASS** (+4 files / +36 tests) | vitest output |
| V-29 | Mobile regression | `cd mobile && npx tsc --noEmit && npx vitest run`; `npm run test:mobile-source` | PASS; 13 files / 57 tests PASS; validator PASS | vitest output |
| V-30 | Production web build | `SESSION_SECRET=<ephemeral> npm run build` | PASS; palette guard PASS (1980 rules, 22 CSS); commit `c6aedf4e5` | shell output |
| V-31 | AP/payment external limits | design + code inspection | Payment initiation/confirmation via PSP **BLOCKED (external)**; line-level partial-invoice matching **NOT STARTED** (`Invoice` has no line items); no payment marked paid by HV code — only existing Payment rows with `status=PAID`+`paidAt` count | `lib/accounting/payables.ts` |
| V-32 | Mobile consumer of new APIs | design decision | no mobile code change required this cycle; new APIs are shared and web-consumable; mobile UI consumers **NOT CONFIRMED** (out of scope; mobile scope not expanded) | decision D-015 |

## E. Cycle 2026-12-25 (pre-Astra stage: G-12b + unit-test config)

| ID | Claim | Command | Result | Artifact |
|---|---|---|---|---|
| V-33 | Baseline re-verified | `git branch --show-current; git rev-parse --short HEAD; git status --porcelain; git fetch origin main; git rev-list --left-right --count origin/main...HEAD` | `hovin/recovery-audit-20261222` @ `4c4c45572`, clean, 9 ahead / 0 behind `origin/main 7831697b4` | git |
| V-34 | G-12b typed budgetary modules | `npx vitest run tests/p0/budgetary-modules-type-safe.spec.ts` | **12/12 PASS** | `tests/p0/budgetary-modules-type-safe.spec.ts` |
| V-35 | Repaired modules now typechecked | `npx tsc --noEmit -p tsconfig.json` after adding files to `tsconfig.json` include | PASS | shell |
| V-36 | Unit-test config fixed | `npm run test:unit` (`vitest.unit.config.ts`, 2 stale specs excluded with reasons) | **10 files / 73 tests PASS** | `vitest.unit.config.ts`, `package.json` |
| V-37 | Solver unit config still valid | `npm run test:solver` | **9 files / 71 tests PASS** | shell |
| V-38 | Root regression after changes | `npm test` | **256 files / 1346 tests PASS** on two consecutive full runs (first run showed 1 transient failure, not reproduced) | vitest output |
| V-39 | Mobile regression (unchanged) | prior verified at `4c4c45572` (no mobile edits) | 13 files / 57 tests PASS (prior evidence) | prior register |
| V-40 | Lint / Playwright / coverage / Android | not run this stage | `npm run lint` previously FAIL (885 problems); Playwright requires server + browsers; coverage not measured; Android current-HEAD build not produced | remaining gaps GAP-01/09/10/26/27 |
