# Stream C plan — ERP connector interface and local export endpoints

Branch: `feat/erp-connectors`. Scope is local-only interface work. No outbound ERP
calls, no live connector claim, no migration applied, no deploy, no push, no merge.

## Order of work

1. This plan.
2. Implement typed contract, adapter stubs, payload builders, and versioned API
   routes.
3. Tests, then local commit.

## Boundaries

- `lib/erp/` owns everything in this slice: versioned request/response types, the
  connector interface, named adapter stubs, payload builders, and idempotency
  handling. Business data stays behind tenant-scoped Prisma queries in the
  payload builders.
- `app/api/v1/erp/` owns versioned HTTP endpoints. Every route uses the same
  auth path as other v1 routes: authenticated actor from the session,
  server-derived tenant, server-side `requirePermission`, Zod-validated input,
  and `Cache-Control: private, no-store`.
- Two named ERP shapes: Opera (hospitality PMS shape) and SAP (enterprise ERP
  shape). Both are offline stubs. Every adapter method throws a typed
  `ERP_CONNECTOR_UNCONFIGURED` error; no method contains a network client.
- Dry-run is the default and the only path that returns payloads. `dryRun: false`
  attempts the selected adapter and therefore fails loudly with the unconfigured
  error in this slice. Wording must say "stub", "offline", and "not connected" —
  never "live", "connected", "synced", or "sent".
- Idempotency is caller-supplied via `Idempotency-Key` and echoed with a stable
  digest of tenant + operation + resource + payload. In this slice deduplication
  is process-local only; no durable store is added. The integration note states
  this limitation explicitly.
- No Prisma schema changes are anticipated. If the data model proves
  insufficient, the change is listed in the report and kept unmigrated in this
  branch only.

## Routes (all `app/api/v1/erp/`)

| Route | Purpose |
|---|---|
| `POST /export/orders` | Build versioned order-push payloads from own data |
| `POST /export/invoices` | Build versioned invoice-push payloads from own data |
| `POST /export/stock-levels` | Build versioned stock-level payloads from own data |
| `POST /pull/suppliers` | Delegate to adapter stub; fails unconfigured |
| `POST /pull/products` | Delegate to adapter stub; fails unconfigured |

Bodies carry `connector`, resource ids/filters, and `dryRun`; auth and tenant
never come from the body.

## Implementation decisions (recorded before code)

- Auth follows the existing `app/api/v1` precedent: `getActor()` from
  `lib/v2-auth.ts`, a server-derived `TenantContext`, and
  `requirePermission(ctx, "integration:manage")` from `lib/auth/rbac.ts`.
  Bodies are `.strict()` Zod schemas, so a client-supplied tenant is rejected.
- The header is `Idempotency-Key` (not the v2 `X-Idempotency-Key` alias). A
  fingerprint is SHA-256 of canonical tenant + operation + connector + body.
  Repeats with the same fingerprint are idempotent replays; a reused key with a
  different fingerprint is rejected. Dedupe state is a process-local map.
- Prisma reads are tenant-scoped via `tenantWhereClause` and whitelist fields;
  no supplier bank or private commercial fields are exposed. Verified against
  `prisma/schema.prisma`: existing `Order`, `Invoice`, `SupplierStock`,
  `Supplier`, and `Product` models are sufficient. No schema changes.
- Existing `lib/integration/` SAP/Opera classes are left untouched. This slice
  adds a separate `lib/erp/` contract so the new versioned DTOs do not change
  current integration behaviour.
- Tests live in `tests/p0/erp-connectors.spec.ts` so the default `npm test`
  config picks them up.

## Verification

- Unit tests for contract versioning, builder shape/tenant scoping, adapter
  fail-loud behavior, idempotency stability, and route auth/validation/dry-run.
- Static checks: `npm test -- <erp tests>`; `npx tsc --noEmit` if feasible;
  grep the slice for forbidden live-wording and for network APIs.
- Integration note: `docs/integrations/erp-connectors.md` — what a real adapter
  must implement, required config surface, what is missing.

## Verification result (local branch only)

- `npx vitest run tests/p0/erp-connectors.spec.ts`: 24 passed in 1 file.
- `npx tsc --noEmit`: clean.
- `npx eslint lib/erp app/api/v1/erp tests/p0/erp-connectors.spec.ts`: clean.
- `git diff -- prisma/schema.prisma`: empty; no schema change and no migration
  was applied.
