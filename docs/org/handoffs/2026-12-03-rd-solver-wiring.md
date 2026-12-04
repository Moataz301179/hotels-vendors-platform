# Handoff note

- **Date/time (Cairo, if known):** Not known from environment; UTC timestamp captured: 2026-12-03T03:11:30Z (`date -u`)
- **Run/agent:** R&D Lead (iceman-free)
- **Department:** Research and Development

## Done
- Read required docs: `docs/org/templates/tool-verdict.md`, `docs/org/queues/research-and-development.md`, `docs/org/memory/task-registry.md`, `docs/org/handoffs/TEMPLATE.md`, `docs/org/memory/standing-corrections.md`, `docs/org/memory/decisions.md`.
- Conducted read-only web/GitHub/npm-registry research for 5 requested topics; captured evidence (URLs, license/API fields where available, push/update dates where available, what was read).
- Created `docs/org/research/solver-wiring-2026-12-03.md` with per-topic findings, tool-verdict tables for finds, solver wiring notes for 4 areas, and UNVERIFIED list.
- Updated `docs/org/queues/research-and-development.md` items table with completed solver-wiring research entry.
- Updated `docs/org/memory/task-registry.md` with TR-002 completion.

## In progress
- None. Research note delivered as read-only docs output.

## Blocked
- No Mozi approval for install/download/run; all candidates remain research-only.
- Some evidence incomplete/unreadable in this run (npm page 403, GitHub README 404, some GitHub API lookups returned null). Those items marked UNVERIFIED in the research doc.
- HV schema/business rules for PO/GRN/payment terms/credit limits/tax timing not inspected in code; wiring notes are conceptual and require code/schema confirmation.

## Next
- Mozi/CTO review `docs/org/research/solver-wiring-2026-12-03.md` and decide whether to route any candidate to `docs/org/approval-inbox.md` for formal approval flow.
- If approved for spike design: run a measured, read-only design comparison for TS/Node forecasting with intervals (lightweight statistical vs service option) and a solver sizing benchmark plan for procurement MILP.
- If on-device counting proceeds: verify Expo/HOVIN compatibility and evaluate ShelfSet/TFLite/ONNX Runtime on representative HV shelf images/devices (no install without Mozi yes).
- Security second check required before any install.

## Files touched
- `docs/org/research/solver-wiring-2026-12-03.md` (created)
- `docs/org/queues/research-and-development.md` (updated)
- `docs/org/memory/task-registry.md` (updated)
- `docs/org/handoffs/2026-12-03-rd-solver-wiring.md` (created)

## Measured facts
- UTC timestamp captured: `2026-12-03T03:11:30Z` (`date -u +"%Y-%m-%dT%H:%M:%SZ"`).
- Git status at run start showed untracked `docs/org/` and `.opencode/` among others (`git status --short --branch`).
- GitHub API (curl, read-only) returned: YALPS MIT, pushed_at 2026-03-02T07:23:29Z; jsLPSolver Unlicense, pushed_at 2026-11-28T14:38:50Z; glpk.js GPL-3.0, pushed_at 2025-12-24T07:42:19Z; HiGHS MIT, pushed_at 2026-12-02T22:18:41Z; react-native-fast-tflite MIT, pushed_at 2026-09-11T09:33:15Z, updated_at 2026-12-01T21:38:24Z; timesfm-ts Apache-2.0, pushed_at 2026-07-06T15:47:36Z; ShelfSet/shelf-object-detector MIT, pushed_at 2026-09-09T15:30:20Z; Nixtla/statsforecast Apache-2.0, pushed_at 2026-11-23T21:14:45Z; ultralytics/ultralytics AGPL-3.0, pushed_at 2026-12-03T02:36:50Z.
- npm registry (curl, read-only) returned: highs 1.16.0 MIT; onnxruntime-react-native 1.24.3 MIT.
- No packages/models downloaded, cloned, installed, or run. No production changes. No external sends.
