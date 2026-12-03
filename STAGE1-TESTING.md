# Stage 1 HV-to-CCP Slice - Testing

Branch: `opencode/hv-ccp-stage1-slice`
Workspace: `/home/ocagent/work/hv-s1`
Scope: free-team share only; Codex-owned files untouched.

## Scope boundary checks

Did not edit: `app/api/v2/hotel/solver/route.ts`, `prisma/schema.prisma`, any `PaymentTermsCode` enum migration, durable approval-record model/table, `hv-ccp/contracts/nextjs_ccp_bridge.ts`, `hv-ccp/contracts/transport.test.mjs`, `hv-ccp/contracts/release-status.test.mjs`, `hovin/`, `docs/`.

Commands:
- `git diff --name-only origin/codex/hovin-solver-slice...HEAD | sort`
Result: only `hv-ccp/contracts/adapter.test.mjs`, `hv-ccp/contracts/e2e-slice.test.mjs`, `hv-ccp/contracts/hv_ccp_adapter.ts`, `hv-ccp/contracts/learning_writer.mjs`, `hv-ccp/prisma/hv_learning_outcome.prisma`, `prisma/migrations/20261203070000_learning_outcome_records/migration.sql` (plus this testing file when committed).

## Commands run and results

| Command | Result |
|---|---|
| `git branch --show-current && git status --short` | On `opencode/hv-ccp-stage1-slice`; untracked `.opencode/`, `.stage1.md` present before work |
| `node --test hv-ccp/contracts/transport.test.mjs hv-ccp/contracts/release-status.test.mjs` | PASS (4/4) baseline before changes |
| `node --test hv-ccp/contracts/adapter.test.mjs` | PASS (4/4) |
| `node --test hv-ccp/contracts/transport.test.mjs hv-ccp/contracts/release-status.test.mjs` (after adapter) | PASS (4/4) existing tests still pass |
| `grep -nE 'ALTER|DROP' prisma/migrations/20261203070000_learning_outcome_records/migration.sql` | Only comment line containing "No ALTER/DROP..." - no ALTER/DROP statements |
| `node --test hv-ccp/contracts/e2e-slice.test.mjs` (no DB env) | PASS (2/2); engine recorded fixture, DB hop not executed |
| `sudo -n -u postgres createdb hv_stage1_test` | FAIL - `sudo: a password is required` (no passwordless sudo) |
| `initdb`/`pg_ctl` temp cluster at `/tmp/hv-stage1-pg` on port 55433, user ocagent | PASS - local throwaway Postgres 14 cluster started |
| `psql ... create database hv_stage1_test owner ocagent;` | PASS - throwaway DB created in temp cluster, owned by ocagent |
| `HV_STAGE1_TEST_DATABASE_URL="postgresql://ocagent@127.0.0.1:55433/hv_stage1_test" node --test hv-ccp/contracts/e2e-slice.test.mjs` | PASS (2/2); DB hop proven (`dbProven:true`) with migration applied and outcome row inserted |
| Manual live engine attempt: `PYTHONPATH=. python3 -m hvccp.cli decide ... --profile profiles/hv_plan_v2.json` in engine-src | FAIL - `ModuleNotFoundError: No module named 'highspy'` (python deps not installed locally) |
| `/usr/lib/postgresql/14/bin/pg_ctl -D /tmp/hv-stage1-pg/data stop -m fast` | PASS - temp cluster stopped |
| `node --test hv-ccp/contracts/transport.test.mjs hv-ccp/contracts/release-status.test.mjs hv-ccp/contracts/adapter.test.mjs hv-ccp/contracts/e2e-slice.test.mjs` | PASS (10/10) |

## Deliverable status

### 1. HV-to-CCP adapter (`hv-ccp/contracts/hv_ccp_adapter.ts`, `hv-ccp/contracts/adapter.test.mjs`) - PASS
- **PROVEN**: Maps HV demand/quote fields to CCP records: quantity, unit/credit/cash price, delivery fee, tax amount, tax basis, fee incidence, MOQ, currency, validity, lead time, payment terms. Server-only header comment present. Sample label on output/blockers/records. Fail-closed blockers for missing commercial fields (tax basis, fee incidence, MOQ, tenor, currency, tax amount, delivery fee, lead time, validity, price). Explicit payment term handling: `NET_45`->`N45/45`, `NET_60`->`N60/60`, `NET_30`/`NET_90`/`DUE_ON_RECEIPT` mapped; `NET_7`, `NET_15`, `COD`, unknown/empty mapped to blocker with "never translated to cash". Node `--test` .mjs tests pass.
- **NOT PROVEN**: Integration with Codex-owned route replacement; real HV DB records; full CCP profile validation beyond adapter shape/required fields; production tax/fee semantics (adapter preserves fields and fails closed when basis/incidence missing).

### 2. Learning/outcome tables + writer - PASS (artifact/migration/writer), PARTIAL (DB apply proven in throwaway temp PG only)
- **PROVEN**: Additive Prisma fragment `hv-ccp/prisma/hv_learning_outcome.prisma` (plain String ids, piastres as BigInt, append-only snapshot JSON fields). Hand-written migration `prisma/migrations/20261203070000_learning_outcome_records/migration.sql` creates only new enums/tables/indexes; no ALTER/DROP. Covers day-one set: run lineage, decision/override, executed commitment, delivered-vs-promised outcome observation. Writer `hv-ccp/contracts/learning_writer.mjs` has parameterized append functions and env-based connection string (`HV_LEARNING_DATABASE_URL`/`DATABASE_URL`). Migration applied and outcome row written in throwaway temp Postgres 14 DB `hv_stage1_test` on `127.0.0.1:55433` owned by `ocagent`.
- **NOT PROVEN**: Application against production/staging DB; sudo-createdb path requested (no passwordless sudo available); Prisma schema integration (intentionally not edited); durable approval-record FK (Codex-owned, seam only).

### 3. End-to-end replay harness (`hv-ccp/contracts/e2e-slice.test.mjs`) - PASS with caveats
- **PROVEN**: One sample input replays adapter -> engine (recorded fixture fallback) -> `authorizeExport` (both gates via bridge, read-only import) -> outcome write DB hop when env configured. Hashes verified at adapter output/input hash and artifact hash hops. Missing commercial field produces visible `BLOCK` blocker for `taxAmountEgp`. Approval seam is in-memory `ApprovalRecord` satisfying bridge interface, clearly marked `_seam: IN_MEMORY_APPROVAL_RECORD_CODEX_DURABLE_TABLE_PENDING`.
- **NOT PROVEN**: Live engine hop. Real engine attempt failed locally with `ModuleNotFoundError: No module named 'highspy'`; engine-src has `requirements.lock` but dependencies were not installed in this environment and no requirements.txt/pyproject install flow was executed. Harness therefore used faithful recorded fixture response and reports `engineProven:false`, `engineSource:"recorded_fixture"`. Durable approval table integration (Codex-owned) not present.

## Acceptance (impact map line 48)

- "One sample input replays end to end..." - **PROVEN with recorded fixture engine + throwaway temp PG DB hop**. Live engine not proven.
- "A missing commercial field produces a visible blocker" - **PROVEN** by adapter test and e2e test (`taxAmountEgp`).

## Risks / notes

- Live CCP engine not runnable here due missing Python deps (`highspy`); recorded fixture used. This is explicitly not claimed as proven.
- DB proof used local temp Postgres 14 cluster because passwordless `sudo -u postgres createdb` unavailable; DB was throwaway and cluster stopped.
- Existing contract tests emit Node MODULE_TYPELESS_PACKAGE_JSON warnings; tests still pass.
- No secrets written. No deploy/merge/production DB changes/force-push.
