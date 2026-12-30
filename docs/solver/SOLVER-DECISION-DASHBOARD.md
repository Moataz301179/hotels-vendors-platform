# Solver Decision Management Dashboard

Branch: `feat/solver-decision-dashboard` (based on `main` `21005542b`). Additive — does not replace `/dashboard`, `/admin`, `/properties` or HOVIN.

## What was built

| Surface | Location | Source of truth |
|---|---|---|
| Page `/solver` | `app/(app)/solver/page.tsx` | Server component; `requireActorRole(["HOTEL","ADMIN"])` + `order:read` permission; read-only |
| Loading | `app/(app)/solver/loading.tsx` | `aria-busy`, `aria-live` skeleton |
| Error boundary | `app/(app)/solver/error.tsx` | `role="alert"`, retry + back link |
| Read-only briefs panel | `components/solver-dashboard/solver-brief-panel.tsx` | `GET /api/v2/intelligence/solver`, `/suppliers`, `/budget` |
| Pure view model | `lib/solver-dashboard/model.ts` | capability registry, L0–L3 hierarchy builder, evidence formatter |
| Data loader | `lib/solver-dashboard/load.ts` | `propertiesForActor` + `loadPlanDataForGroup` + `computePropertyPlan` (no Prisma writes) |
| Navigation | `lib/dashboard/role-navigation.ts` | `/solver` for HOTEL and ADMIN only |
| Edge protection | `lib/security/protected-page-routes.ts` | `/solver` enters Clerk before rendering |

### What the dashboard shows from real data
- **Decision hierarchy L0–L3** with per-level state:
  - L0 strategic monthly envelope — `not_implemented` (no directive model).
  - L1 category allocation — `not_implemented` (no directive / inheritance model).
  - L2 weekly requirement schedule — `computed_from_recorded_inputs`: dated requirement rows from `lib/requirements/plan.ts`, explicitly not an approved schedule.
  - L3 SKU / dated lines — computed from the same rows; no batch/expiry execution lines.
- **Decision details per line**: delivery date, order-by date, product, required quantity, order quantity, funded spend, budget decision (`Fund` / `Defer` / `Flag`), service impact, and an expandable evidence list (forecast, opening stock, norms, budget period, lead time, inflation, FX, should-cost, savings vs baseline, budget currency, etc.).
- **Freshness/provenance**: computed timestamp, 7-day UTC window, and a statement that the plan is recomputed on read and not stored/versioned/approved.
- **Read-only Solver briefs** from the three existing APIs: decision briefs (`orderReference`, status, supplier verification rank, brief, suggested next), supplier performance briefs (`dataStatus`, confidence, brief), budget/commitment briefs (available, utilisation, urgency, confidence). Each resource has its own loading / error (403 = permission denied; 5xx = service unavailable, never an empty result) / empty state.
- **Scope and access**: platform role, scope label, tenant boundary note.

### Explicitly not implemented (shown with dependency, no controls)
| Capability | Missing backend dependency |
|---|---|
| L0–L3 directive / schedule / line persistence | No `ProcurementPlanDirective` / schedule / line models; no `lib/planning`; no `planning:*` permissions |
| Supplier sourcing inside the plan | Plan gates on recorded `Product.unitPrice`; no offer/award model wired (`grid-auction.ts` has no caller) |
| Independent assurance (auditor) | No auditor service, verdict model or `planning:verify` permission |
| Hotel approval | No persisted decision version, no approval API/permission/audit implementation |
| Finance approval (separate authority) | No `planning:approve_directive` / `planning:approve_schedule` permission, no finance decision model |
| Versions / re-solves / `SUPERSEDED` | No versioned decision model (plan is recomputed on read) |
| Authorized execution, outcome, reconciliation | No execution endpoint bound to an approved decision version, no idempotency keyed to a directive, no outcome model |
| Nightly / weekly re-solve loop | No cron/scheduler entry |

No approve/reject/execute/schedule button is rendered. Any future execution must be bound to the approved decision version, revalidate changed data, use idempotency protection and record the result (`EXECUTION_CONTRACT` in `lib/solver-dashboard/model.ts`).

## Tests added

- `tests/unit/solver-dashboard-model.spec.ts` — part of `npm run test:solver` (10 files / 82 tests).
- `tests/p0/solver-dashboard.spec.ts` — role gate, scope rule, no demo fixtures/proof runs, no approval/execution controls, capability dependencies, unavailable states, navigation, edge protection.
- `tests/integration/solver-dashboard-db.spec.ts` — isolated Postgres (requires `HV_RUN_DB_INTEGRATION=1` + `DATABASE_URL`) proves tenant/property scope and real computed lines.
- `tests/browser/solver.spec.ts` — anonymous `/solver` redirect and 401 from the three brief APIs.
- `tests/browser/routes.spec.ts` — `/solver` added to protected routes.
- `tests/browser/authenticated.spec.ts` — solver block: hotel/admin open `/solver` (200, no approve/execute control, brief APIs 200); supplier/carrier/funder are redirected and get 403 from the brief API. Requires CI's approved Clerk storage states.

## Verification on this branch
- `npm run test:solver` → 10 files / 82 tests passed.
- `npx vitest run` (P0) → 289 files / 1,628 tests passed.
- `npx tsc --noEmit` → clean; targeted ESLint on new files → clean.
- `npm run build` + postbuild guards → PASS (route `/solver` built).
- Playwright (local, no auth): `tests/browser/solver.spec.ts` + `tests/browser/routes.spec.ts` → 23 passed.
- Authenticated Playwright block: written for CI (local `.auth/*.json` states are stale and redirect to `/login`; not a code failure).
- Integration DB test: written for the isolated-Postgres harness; not run here (no local `DATABASE_URL`).

## Remaining work to unlock approvals, assurance, versions and execution
1. Owner approval of ADR-0002 and decision on the planning API path (`/api/v1/planning/*` vs repo `/api/v2`).
2. Schema + permissions: directive/schedule/line/version models, `parentDirectiveId` + hash chain, `planning:propose|verify|approve_directive|approve_schedule|supervise` permission codes, `SUPERSEDED` versioning.
3. Auditor service writing `VERIFIED | FLAGGED | REJECTED` (with read-only recomputation, no approval authority).
4. Separate approval endpoints (hotel approval and finance approval as distinct authorities) with audit trail and persistence.
5. Sourcing step wired into the plan (offers/awards, verified supplier, cheapest in window) and a scheduled re-solve loop.
6. Execution endpoint bound to the approved decision version: revalidate changed data, idempotency key, recorded outcome + reconciliation.
