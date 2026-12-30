# Solver Decision Management Dashboard

Branch: `feat/solver-decision-dashboard` (based on `main` `21005542b`). Additive — does not replace `/dashboard`, `/admin`, `/properties` or HOVIN.

## What was built

| Surface | Location | Source of truth |
|---|---|---|
| Page `/solver` | `app/(app)/solver/page.tsx` | Server component; `requireActorRole(["HOTEL","ADMIN"])` + `order:read` permission + Solver property scope; read-only |
| Loading | `app/(app)/solver/loading.tsx` | `aria-busy`, `aria-live` skeleton |
| Error boundary | `app/(app)/solver/error.tsx` | `role="alert"`, retry + back link |
| Read-only briefs panel | `components/solver-dashboard/solver-brief-panel.tsx` | `GET /api/v2/intelligence/solver`, `/suppliers`, `/budget` |
| Pure view model | `lib/solver-dashboard/model.ts` | capability registry, L0–L3 hierarchy builder, computed requirement preview builder, evidence formatter |
| Data loader | `lib/solver-dashboard/load.ts` | `resolveSolverBriefScope` + `propertiesForActor` + `loadPlanDataForGroup` + `computePropertyPlan` (no Prisma writes) |
| Solver brief scope | `lib/procurement/solver/scope.ts` | Shared property/tenant scope resolver for the three read-only brief APIs and the dashboard loader |
| Brief APIs | `app/api/v2/intelligence/solver/{route,suppliers/route,budget/route}.ts` | Read-only; tenant + property scoped |
| Navigation | `lib/dashboard/role-navigation.ts` | `/solver` for HOTEL and ADMIN only |
| Edge protection | `lib/security/protected-page-routes.ts` | `/solver` enters Clerk before rendering |

### What the dashboard shows from real data
- **Decision hierarchy L0–L3** with every level marked `not_implemented`:
  - L0 strategic monthly envelope — `not_implemented` (no directive model).
  - L1 category allocation — `not_implemented` (no directive / inheritance model).
  - L2 weekly category schedule — `not_implemented`. No persisted weekly category schedule exists; computed requirement rows are shown separately as a preview only, never as an approved or completed L2 schedule.
  - L3 SKU / batch execution lines — `not_implemented`. Computed requirement rows are planning output, not execution lines; no batch/expiry allocation, GRN match or outcome recording exists.
- **Requirement plan preview (computed)**: product/date requirement rows from `lib/requirements/plan.ts` for the next 7 days, grouped by property. It is labelled as a computed preview — not a persisted weekly category schedule (L2) and not an execution or procurement record (L3). Recomputed on read.
- **Requirement row details**: delivery date, order-by date, product, required quantity, order quantity, **estimated planned spend**, **budget coverage** (`Budget covered` / `Deferred` / `Flagged`), service impact, and an expandable evidence list (forecast, opening stock, norms, budget period, lead time, inflation, FX, should-cost, savings vs baseline, budget currency, etc.). The underlying requirement calculator decision values remain `fund` / `defer` / `flag`; only the display wording is budget-coverage terminology because no finance approval or disbursement exists in the backend.
- **Freshness/provenance**: computed timestamp, 7-day UTC window, and a statement that the preview is recomputed on read and not stored/versioned/approved.
- **Read-only Solver briefs** from the three existing APIs: decision briefs (`orderReference`, status, supplier verification rank, brief, suggested next), supplier performance briefs (`dataStatus`, confidence, brief), budget/commitment briefs (available, utilisation, urgency, confidence). Each resource has its own loading / error (403 = permission denied; 5xx = service unavailable, never an empty result) / empty state.
- **Scope and access**:
  - `ADMIN`: tenant-wide within its own tenant (no property filter).
  - `HOTEL` bound to a hotel (`User.hotelId`): property-scoped on every contributing dataset — orders (`Order.hotelId`), order items (through the scoped order), wastage journal entries (`JournalEntry.hotelId`), funder assignments (through `order: { tenantId, hotelId, deletedAt: null }`), and the unpriced-product count (products are catalogue rows without a hotel column, so a property-bound actor counts only unpriced products that appear on that property's orders). Funder-assignment order references are read through the scoped order relation, never an unscoped `findUnique`.
  - `HOTEL` with no property binding: tenant-wide only for explicitly authorised multi-property roles (`OWNER`, `REGIONAL_GM`, mirroring `lib/reporting/consolidated.ts`). Any other hotel role (or a missing role) receives `403 SOLVER_PROPERTY_SCOPE_REQUIRED` from the APIs and no property data from the dashboard loader/page. A missing binding never widens to tenant-wide access.
  - Other platform roles: refused (`403 SOLVER_ROLE_REQUIRED` / empty scope).
  - The requirement plan loader uses the same scope decision, so an unbound non-group hotel role cannot read tenant-wide property plans from `/solver` either.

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

## Remediation on this branch

### P1 — property-level isolation (route + surface + page loader)
- `lib/procurement/solver/scope.ts` resolves the actor scope once. `HOTEL` bound → property filter; `ADMIN` → own tenant; unbound `HOTEL` only `OWNER` / `REGIONAL_GM`; missing binding for any other role refused.
- `lib/procurement/solver-surface.ts` applies the hotel filter to every query and returns `hotelId` + `scope: "PROPERTY" | "TENANT"` in the response. The unscoped `order.findUnique` lookup for funder assignments was removed; the order number is selected through the scoped `order` relation.
- All three solver routes (`/solver`, `/solver/suppliers`, `/solver/budget`) call `resolveSolverBriefScope` before building briefs.
- `lib/solver-dashboard/load.ts` refuses plan data when scope resolution fails; `app/(app)/solver/page.tsx` renders a "Property binding required" state for an unbound non-group hotel role.

### P2 — hierarchy semantics
- All four ADR-0002 levels are `not_implemented`; L2/L3 no longer duplicate requirement row counts as if they were separate implemented stages.
- `buildRequirementPreview` returns a distinct `computed_preview` object shown in its own section ("Requirement plan preview (computed)") with explicit "not a persisted weekly category schedule (L2) and not an execution or procurement record (L3)" wording.
- The page no longer presents computed rows as an approved/completed weekly schedule or execution.

### P3 — budget-coverage terminology
| Before | After |
|---|---|
| `Funded lines` | `Budget-covered rows` |
| `Funded spend` | `Estimated planned spend` |
| `Budget decision` | `Budget coverage` |
| `Fund` / `Defer` / `Flag` | `Budget covered` / `Deferred` / `Flagged` |
| capability summary "decides fund / defer / flag" | "gates each row on budget coverage … computed preview, not a persisted schedule or execution record" |

The page/hints state no funding is approved or disbursed. The requirement calculator's internal decision enum (`fund` / `defer` / `flag`) is unchanged.

The linked Group plan surface (`/properties`, linked from `/solver` as "Properties & plans") reads the same computed requirement rows and was corrected to the same wording: `Budget-covered lines`, `Estimated planned spend`, and the table column `Budget covered` (no `Funded` labels or "Funded requirement cost").

## Tests added / updated

- `tests/unit/solver-dashboard-model.spec.ts` — hierarchy all `not_implemented`, computed preview distinct from L2/L3, budget-coverage labels, capability registry.
- `tests/unit/solver-brief-scope.spec.ts` — scope resolver: 401/403, bound hotel, ADMIN, authorised multi-property roles, unbound non-group refusal.
- `tests/p0/solver-brief-route-scope.spec.ts` — solver route passes bound `hotelId` into every query, keeps ADMIN tenant-wide, allows OWNER multi-property, refuses unbound non-group before querying, 401/403 role gates, private no-store cache header.
- `tests/p0/solver-surface.spec.ts` — property filter on orders/wastage/funder assignments/unpriced count/order items; funder order reference from scoped relation only.
- `tests/p0/solver-dashboard.spec.ts` — page/loader scope gate, preview wording, no funding claims (including the linked `/properties` Group plan labels), no approval/execution controls, missing dependencies.
- `tests/integration/solver-brief-scope-db.spec.ts` — **same-tenant, two-property P1 regression** on isolated Postgres: Property A actor sees only A (order, wastage, funder assignment, unpriced count); B does not leak into A aggregates; B retrieves its own; authorised multi-property OWNER sees both; ADMIN tenant-wide within its tenant; unbound non-group refused; second tenant isolated.
- `tests/integration/solver-dashboard-db.spec.ts` — real requirement plan rows on isolated Postgres; unbound non-group hotel role gets no property scope.
- `tests/browser/solver.spec.ts`, `tests/browser/routes.spec.ts` — anonymous `/solver` redirect and 401 from the three brief APIs.
- `tests/browser/authenticated.spec.ts` — authenticated solver block: hotel/admin open `/solver` (200, hierarchy/preview, no approve/execute control, brief APIs 200); supplier/carrier/funder redirected with 403 from brief APIs. Waits for the server-component redirect to settle before asserting the final path.
- `scripts/recovery/seed-auth-e2e.mjs` — seeds `order:read` on the disposable-DB HOTEL test role so the authenticated hotel journey exercises the real page instead of the access-denied state. The application permission gate is unchanged.

## Verification on this branch (local, final tree)
No CI run was executed for this remediation. All results below are local command results on the working tree described by this document.

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | exit 0 |
| Lint (changed files) | `npx eslint` on changed solver/route/component, `app/(app)/properties/page.tsx`, test and seed files | exit 0 (0 errors, 0 warnings) |
| Solver unit/service tests | `npm run test:solver` | 11 files / 91 tests passed |
| Full Vitest | `npx vitest run` | 290 files / 1,639 tests passed |
| DB integration (disposable local Postgres `hv_solver_e2e`) | `HV_RUN_DB_INTEGRATION=1 DATABASE_URL=postgresql://Moatazi@127.0.0.1:5432/hv_solver_e2e npx vitest run --config vitest.integration.config.ts tests/integration/solver-brief-scope-db.spec.ts tests/integration/solver-dashboard-db.spec.ts tests/integration/group-plan-db.spec.ts` | 3 files / 11 tests passed |
| Production build + guards | `SESSION_SECRET=… SKIP_ENV_VALIDATION=1 npm run build` | exit 0; `/solver` + three solver APIs built; postbuild gates PASS (palette, built release, design, intent, copy, domain, claims, capabilities) |
| Anonymous Playwright | `HV_E2E_BASE_URL=http://127.0.0.1:3100 npx playwright test --project=chromium tests/browser/solver.spec.ts tests/browser/routes.spec.ts` | 23 passed |
| Authenticated Playwright | fresh states via `scripts/recovery/batch-auth-states.mjs` (dedicated Clerk test keys + local disposable DB), `scripts/recovery/seed-auth-e2e.mjs`, `scripts/recovery/auth-e2e-preflight.mjs` → `HV_AUTH_E2E=1 HV_AUTH_ENV=local HV_E2E_BASE_URL=http://127.0.0.1:3100 npx playwright test --project=chromium-authenticated` | 16 passed (all roles + solver block) |

Authenticated evidence captured outside the repository (contains no secrets or PII, not committed):
- `/private/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/opencode/solver-evidence/solver-authenticated-hotel.png`
- `/private/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/opencode/solver-evidence/solver-authenticated-admin.png`
- `/private/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/opencode/solver-evidence/supplier-solver-denied.png`
- `/private/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/opencode/solver-evidence/anon-solver-redirect-login.png`

Local environment notes:
- The disposable database `hv_solver_e2e` was created on local Postgres (`127.0.0.1:5432`) and synced with `npx prisma db push --skip-generate`; no production or staging database was used.
- Local server `/api/health` returned 503 (Redis not wired into this local server environment); this did not affect the authenticated routes or the Playwright results above.
- The authenticated storage states (`.auth/*.json`) remain external to the repository.

## Remaining work to unlock approvals, assurance, versions and execution
1. Owner approval of ADR-0002 and decision on the planning API path (`/api/v1/planning/*` vs repo `/api/v2`).
2. Schema + permissions: directive/schedule/line/version models, `parentDirectiveId` + hash chain, `planning:propose|verify|approve_directive|approve_schedule|supervise` permission codes, `SUPERSEDED` versioning.
3. Auditor service writing `VERIFIED | FLAGGED | REJECTED` (with read-only recomputation, no approval authority).
4. Separate approval endpoints (hotel approval and finance approval as distinct authorities) with audit trail and persistence.
5. Sourcing step wired into the plan (offers/awards, verified supplier, cheapest in window) and a scheduled re-solve loop.
6. Execution endpoint bound to the approved decision version: revalidate changed data, idempotency key, recorded outcome + reconciliation.

## Known limitations (unchanged by this remediation)
- `Product` and `DepartmentBudget` have no `hotelId` column. Product catalogue completeness is tenant-level; the property-scoped unpriced count only considers unpriced products appearing on that property's orders. Department budget briefs remain tenant/department-level while open commitments are property-scoped and the response states `budgetScope: "DEPARTMENT_TENANT"` / `commitmentScope`.
- No ADR-0002 lifecycle artifact, approval, assurance, versioning or execution exists. This branch is a read-only preview/brief surface only.
