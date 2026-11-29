# Stream B — Wastage, demand forecast, procurement autopilot

Branch: `feat/wastage-autopilot` (local worktree `wt-sb`). Local only: no migration, no shared/live DB, no push/deploy/merge.

## Verified starting point
- `lib/procurement/par-levels.ts` already produces evidence-backed requisition suggestions from delivery history with `HIGH`/`MEDIUM` confidence and a `basis` string.
- `prisma/schema.prisma` has `Product.reorderPoint/reorderQty/avgDailyUsage`, `InventorySnapshot`, and `PurchaseOrder` with `DRAFT` journey state.
- Vitest is installed; tests live in `tests/p0/` and `tests/unit/` and import via `@/*`.
- Light Atelier in this tree means porcelain/ink/mauve, no blue or indigo (`components/v2/...`, `app/globals.css` mauve shell tokens).

## Collision note (assumption taken because the run is non-interactive)
`opencode/core-loop` has `lib/forecast/index.ts`, `lib/planning/recommendations.ts` and planning forecast/no-auto-purchase tests. Several branches also edit `prisma/schema.prisma`. Stream B proceeds **isolated**: new files only under `lib/procurement/`, `components/v2/`, `tests/p0/` and additive schema models. No core-loop file is edited or copied. Ownership of the overlapping forecast/autopilot concept remains an open question for the owner.

## Implementation order
1. **Wastage capture** — `lib/procurement/wastage.ts`: pure `recordWastageEvent` validation/append helper plus `summarizeWastage(events)` grouped by product and reason. Reject non-positive quantities and invalid dates; empty input returns an empty summary, never invented rows.
2. **Demand forecast** — `lib/procurement/demand-forecast.ts`: pure `projectDemand({deliveries, wastage, today})`. Consumption = deliveries + wastage; rate only from observed span; confidence `LOW` when history is thin (fewer than 2 dated delivery observations or zero observable span), `MEDIUM`/`HIGH` only when the history supports it. Every result carries `basis` naming the exact inputs used.
3. **Procurement autopilot** — `lib/procurement/autopilot.ts`: converts `buildParLevelSuggestions(...)` into immutable `PurchaseOrderDraft` objects. Draft status only; each line carries `basis` and the forecast/wastage context that explains it. No function creates, submits, approves or mutates a real order.
4. **Inventory view** — `components/v2/inventory-view.tsx` + CSS module: on-hand, reorder point and projected days of cover per product, derived by a pure helper in `lib/procurement/inventory-view.ts`. Light Atelier tokens (porcelain/ink/mauve), no indigo/blue. When no data exists, render one plain sentence saying so; no placeholder rows or empty cards.
5. **Schema (additive, unapplied)** — `prisma/schema.prisma`: `WastageEvent`, `PurchaseOrderDraft`, `PurchaseOrderDraftLine` with scalar tenant/product keys. Listed in the final report; no migration applied.

## Verification
- Unit tests in `tests/p0/wastage-autopilot.spec.ts` for wastage summary, thin-history low confidence, forecast basis, draft-only guard, and honest inventory no-data rendering.
- Run the targeted Vitest file, `tsc --noEmit`, and lint. No DB integration, browser, deploy or production checks in this stream.

## Verification result
- Targeted: `13 passed / 13`.
- Full P0: `959 passed`; 3 unrelated suites cannot load missing packages `sharp` and `scrapegraph-js` (pre-existing dependency gap, not touched here).
- `prisma validate` passes with a dummy PostgreSQL URL; no migration applied.
- ESLint clean on all new files; `tsc --noEmit` reports no errors in the new Stream B files (the repository has pre-existing generated-Prisma-client errors elsewhere).
