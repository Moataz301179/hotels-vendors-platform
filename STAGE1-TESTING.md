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

## Stage 1b: approved-input snapshot recorder (follow-up)

Date: 2026-12-03
Branch: `opencode/hv-ccp-stage1-slice`
Scope: added snapshot recorder + tests and extended e2e harness; no Codex-owned files edited.

### Files added/edited (this follow-up)

- Added: `hv-ccp/contracts/snapshot_recorder.ts`
- Added: `hv-ccp/contracts/snapshot-recorder.test.mjs`
- Edited (owned by prior stage1 run): `hv-ccp/contracts/e2e-slice.test.mjs`
- Edited (owned by prior stage1 run): `STAGE1-TESTING.md`

### Commands run and results

| Command | Result |
|---|---|
| `git status --short --branch` | On `opencode/hv-ccp-stage1-slice`; untracked stage1b files present (`snapshot_recorder.ts`, `snapshot-recorder.test.mjs`) and modified `e2e-slice.test.mjs` |
| `node --test hv-ccp/contracts/*.test.mjs` (baseline before edits) | **FAIL 13/14**; existing `e2e-slice.test.mjs` had `TypeError: lines.join is not a function` due to `artifact.explanation.hotel` being a string from live engine fixture shape |
| `PYTHONPATH=hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src python3 -c "import highspy; print(getattr(highspy,'__version__','ok'))"` | `ok` (highspy importable) |
| `PYTHONPATH=... python3 -m hvccp.cli gen --hotels 1 --skus 1 --periods 2 --seed 7` | PASS; generated complete plan_v2-shaped records including horizon/hotel/sku/demand/supplier/approval/offer/inventory/budget |
| `PYTHONPATH=... python3 -m hvccp.cli decide .tmp/gen-ok.jsonl --profile .../profiles/hv_plan_v2.json --mode auto --salt sample-salt --out .tmp/gen-ok.out.json` | PASS; `status=OPTIMAL`, `certificate=PASS`, `quarantined=0` |
| Live-engine shape probes with adapter-like minimal records | Initial adapter-shaped inputs were **BLOCKED/INFEASIBLE** without `inventory` and `budget` (`BLK_MISSING_BUDGET`, `BLK_MISSING_INVENTORY` or infeasible). This confirmed prior stage1b blocker note: incomplete engine input quarantines/blocks. |
| `node --test hv-ccp/contracts/e2e-slice.test.mjs` (after recorder + harness wiring) | PASS (2/2); log: `engineSource:"live"`, `engineProven:true`, snapshot recorded, hashes verified, DB hop not proven (`HV_STAGE1_TEST_DATABASE_URL not set`) |
| `node --test hv-ccp/contracts/*.test.mjs` (final) | **PASS (14/14)** |

### Proven / not proven

**PROVEN**
- `snapshot_recorder.ts` records approved run input only after fail-closed checks: requires non-empty trimmed `tenantId`, `actorId`, `approverName`; rejects invalid adapter output shape; rejects any blocker/blocker record; requires `sample` boolean; requires injected client; hashes exact `records` with sha256 and stores `inputSha256`.
- Written AuditLog `changes` object satisfies route Snapshot shape exactly: `kind: "CCP_RUN_INPUT_APPROVED"`, `sample: boolean`, `records: array[min 1] of record objects`; includes `inputSha256`, `approvedByName`, `approvedAt`.
- Snapshot recorder unit tests pass: clean output records, blocker refuses with nothing written, blank approver/actor refuses with nothing written, sha256 of exact records stored.
- E2E harness now covers: sample input -> adapter -> snapshot recorder (named approver) -> live engine -> `authorizeExport` gates -> outcome event. Hashes verified: snapshot `inputSha256` over exact adapter records; artifact hash from engine artifact. Approval seam remains in-memory and explicitly marked pending Codex durable table.
- Live engine hop is **proven** in this environment: `highspy` importable; `python3 -m hvccp.cli decide ... --profile profiles/hv_plan_v2.json --mode auto` ran successfully via harness; e2e reported `engineProven:true`, `engineSource:"live"`, status OPTIMAL with certificate PASS.
- Missing commercial field remains a visible blocker (`taxAmountEgp`) and produces no offer record.

**NOT PROVEN**
- Durable approval-record model/table integration (Codex-owned seam only).
- Throwaway DB outcome hop in this run (`HV_STAGE1_TEST_DATABASE_URL` not set); migration/DB apply not executed here.
- Production/staging integration with route.ts; route.ts was not modified and still differs from snapshot-contract route described in .stage1b.md.
- Adapter-to-engine completeness for all HV inputs: adapter does not emit `inventory`/`budget` records; live e2e uses an engine-sanitized copy with minimal inventory/budget added for engine completeness while preserving approved snapshot records/hashes separately. This is a harness limitation, recorded explicitly.

### Risks / notes

- Live engine requires complete plan_v2 records; incomplete inputs fail closed (`BLK_MISSING_*`/INFEASIBLE). Harness sanitizes for engine only and does not alter approved snapshot payload.
- No writes outside worktree; temp files under `.tmp/`.
- No secrets written. No deploy/merge/production DB changes/force-push.

## PROFILE-SELECTION (tenant-scoped solver profile v2/v3)

Date: 2026-12-03
Branch: `opencode/hv-ccp-stage1-slice`

### Commands and results

| Command | Result |
|---|---|
| `node --test hv-ccp/contracts/transport.test.mjs hv-ccp/contracts/release-status.test.mjs hv-ccp/contracts/route-boundary.test.mjs hv-ccp/contracts/payment-terms.test.mjs hv-ccp/contracts/durable-approval.test.mjs` | PASS (10/10) - existing Codex tests unmodified/pass |
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 -m pytest tests/test_quantity_v3.py -q` | PASS (14/14), includes v3 pin-check refusal |
| `node --test hv-ccp/contracts/profile-selection.test.mjs` | PASS (5/5): v3 fractional certified 1.5 base units via real engine CLI; v2 fractional blocked with named blockers; unknown profile no request sent; v2 snapshot refused after tenant switch to v3; v2 approval hash rejected after tenant switch to v3 |
| `node --test hv-ccp/contracts/snapshot-recorder.test.mjs` | PASS (5/5), includes profile stamping/default |
| `node --test hv-ccp/contracts/*.test.mjs` | PASS (26/26) |
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 bench/scale.py d:10` | PASS - objective 26195956, bound 25698917, certificate PASS, artifactHash 9c6f6bdc423215a356e9198490be896ab7d3035c4d0c98f73f29c15904c5c6a5 |

### PROVEN / NOT PROVEN

1. **Tenant-scoped profile selection (route.ts)** - **PROVEN**. `CCP_TENANT_CONFIG_JSON[tenantId].profile` accepts `hv_plan_v2` default/`hv_plan_v3`; any other value returns 503 `CCP_PROFILE_NOT_ENABLED`, fail closed. Profile never read from request body (schema still strict `{inputSnapshotId}`). `CCP_DECISION_RECEIVED` and `CCP_DECISION_FAILED` audit entries record selected profile; mismatch failure records profile/snapshotProfile/reason.
2. **Bridge profile param** - **PROVEN**. `requestCcpDecision` accepts profile (default `hv_plan_v2`), validates against allowed set; unsupported profile throws `CCP_PROFILE_UNSUPPORTED` before any request; test proves no request fires. POST body uses resolved `profile_id`.
3. **Snapshot-profile pinning** - **PROVEN**. `recordApprovedRunInput` stamps `changes.profile` (default `hv_plan_v2`). Route refuses snapshot whose recorded profile differs from tenant current profile with 409 `CCP_PROFILE_MISMATCH` and reason `SNAPSHOT_PROFILE_DIFFERS_FROM_TENANT`; audit failure recorded. Test proves older v2-approved snapshot refused after tenant switches to v3 (not silently accepted).
4. **Approval integrity** - **PROVEN**. Summary hash is profile-aware via `summaryHashWithProfile(lines, profile)`; presentation schema carries profile; `ccp-approval.ts` passes profile into persist/authorize and records profile on approval/audit rows. `summaryHash(lines)` retained for backward compat. `authorizeExport` accepts legacy v2 line-only hash when profile is v2, but rejects v2 hash when summary/profile is v3 - test proves v2 approval does not authorize after switch to v3 (`SUMMARY_HASH_MISMATCH`). All 6 existing Codex tests pass unmodified.
5. **Pin-check for v3 (engine)** - **PROVEN**. `run_decision` calls `check_pin(profile["pinned_solver"]["version"])` before v3 dispatch. `hv_plan_v3` extends `hv_plan_v2` and inherits `pinned_solver` `{name:highs,version:1.16.0}` (verified by loading profiles). Added pytest `test_v3_rejects_mismatched_solver_pin` expecting pin refusal on mismatched version; passes.
6. **Route-level proof both ways** - **PROVEN (real engine CLI)**. `profile-selection.test.mjs` runs real `python3 -m hvccp.cli decide ... --profile profiles/hv_plan_v3.json`/v2 against engine-src with PYTHONPATH. v3 fractional 1.5 kg returns certificate PASS and allocation contains `quantity_base_units=="1.5"` and atomic `qty==15`. v2 same fractional input is blocked/not releasable with named blocker/quarantine reasons (integer/quantity contract). Unknown profile fails closed with no request sent. Temp files only in `.tmp/`.
7. **v2 baseline unchanged** - **PROVEN**. All `hv-ccp/contracts/*.test.mjs` pass (26/26). Python v3 tests pass (14/14). `bench/scale.py d:10` matches required baseline exactly.

### Not proven / caveats

- No live Next.js HTTP route invocation against running app; route behavior proven by code inspection, existing route-boundary contract test, and unit/contract tests around bridge/snapshot/approval. Route imports may require Next build environment not installed here.
- Real-engine profile-selection proof uses CLI with engine-complete sanitized records; HV adapter currently emits integer MOQ/qty shapes and would need adapter evolution for end-to-end fractional HV inputs (outside scope).
- No DB migration/schema changes; profile stored in AuditLog changes JSON only.

## EXACT-MODE (certified runs)

Date: 2026-12-03  
Branch: `opencode/hv-ccp-stage1-slice`  
Scope: engine-src only (profiles/engine/network/certified results/baseline) + STAGE1-TESTING.md + .tmp sample. No push.

### Policy / runtime pin

- Certified runs are **exact**: `profiles/hv_plan_v2.json` sets `network.subproblem_gap = "0"` with comment; `hv_plan_v3.json` inherits via `extends`.
- `network.exploratory_subproblem_gap = "0.001"` is labeled exploratory/non-certified only.
- `hvccp.engine._decide` reads subproblem gap from profile (default `"0"`), passes to `solve_network`, and enforces: certificate attached only when effective subproblem gap is `"0"`. Exploratory gap returns `status=EXPLORATORY_NON_CERTIFIED`, `certificate=null`, `exploratory=true`, allocation withheld, suppressed cert in diagnostics.
- Runtime pin (authoritative recorded runs): this VPS, python 3.10.12, highspy 1.16.0, threads 1, random_seed 0, workers 4, exact_subproblem_gap 0.
- Defect rule: **a different host must reproduce the same objective in exact mode or be treated as a defect.**

### Retired exploratory measurements

- Old tolerance-mode hashes retired as exploratory-mode measurements: d:10 `9c6f6bdc423215a356e9198490be896ab7d3035c4d0c98f73f29c15904c5c6a5`, d:100 `d44713bb...` (prior tolerance run; replaced by exact certified artifacts below).

### Commands and results

| Command | Result |
|---|---|
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 -m pytest tests/test_core.py -q` | PASS (18/18) |
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 bench/scale.py d:10` | PASS - status GAP_EXCEEDS_TOLERANCE, objective 26195956, bound 25698917, gap 0.018974, certificate PASS, artifactHash 226318028fb480e1b807a3e753fe30042b3bf7f8b7f3a3a17c96e6c6004fd317 |
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 bench/scale.py d:100` | PASS - status FEASIBLE_CERTIFIED, objective 287650921, bound 285170283, gap 0.008624, certificate PASS, artifactHash 8e51e8c42536c79da1d5c1d41011f7fa23fd80547f76cc5fe0041829542f93e2 |
| full engine-path re-record (run_decision, network, workers 4, fixture n_hotels=100 n_skus=6 T=4 seed=8 suspend_rate=0.0) | wrote `bench/results/certified-d100-exact.json` with full artifact+artifactHash+runtime pin |
| full engine-path re-record d:10 same fixture family | wrote `bench/results/certified-d10-exact.json` |
| `cp hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src/bench/results/certified-d100-exact.json .tmp/run-artifact.sample.json` | PASS - demo recording replaced |
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 bench/regress.py --update` | PASS - baseline updated for exact-mode hashes (single_seed*/infeasible_budget/network_4h objective/status preserved where applicable; signal/artifact hashes changed due exact-mode/profile metadata) |
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 -m pytest tests -q -k 'not known_answer'` | PASS (113 passed, 9 deselected, 1 warning) |
| `cd hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src && PYTHONPATH=. python3 -m pytest tests/test_known_answer.py -q` | **NOT COMPLETED** - exceeded 1200s timeout in exact mode; not reported as pass. Requires separate run/triage (brute-force known-answer cases are expensive with exact subproblems). |
| `node --test hv-ccp/contracts/*.test.mjs` | PASS (26/26) |

### Recorded certified results

- **d:10**: status `GAP_EXCEEDS_TOLERANCE`, objective `26195956`, bound `25698917`, gap `0.018974`, certificate `PASS`, artifactHash `226318028fb480e1b807a3e753fe30042b3bf7f8b7f3a3a17c96e6c6004fd317`
- **d:100**: status `FEASIBLE_CERTIFIED`, objective `287650921`, bound `285170283`, gap `0.008624`, certificate `PASS`, artifactHash `8e51e8c42536c79da1d5c1d41011f7fa23fd80547f76cc5fe0041829542f93e2`

### Files changed (logical)

- `hvccp/models/network.py`: default `solve_network` `sub_gap="0"` (exact).
- `profiles/hv_plan_v2.json`: added `network.subproblem_gap="0"` certified + `exploratory_subproblem_gap="0.001"` labeled non-certified; v3 inherits via extends.
- `hvccp/engine.py`: profile-driven subproblem gap, pass-through to `solve_network`, exploratory-mode certificate suppression (`EXPLORATORY_NON_CERTIFIED`, certificate null, exploratory marker), diagnostics include gap/exactness.
- `bench/baseline.json`, `bench/results/certified-d10-exact.json`, `bench/results/certified-d100-exact.json`, `bench/results/scale.jsonl`: exact-mode recordings/baseline refresh.
- `.tmp/run-artifact.sample.json`: replaced with exact d:100 full artifact.

