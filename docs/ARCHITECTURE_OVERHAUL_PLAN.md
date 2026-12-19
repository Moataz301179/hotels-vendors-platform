# Architecture Overhaul Plan — current-state record

> Authored 2026-12-15 from verified repository state (HEAD `446b16a7`, local `main`).
> This is a record of what exists, not a future design. It exists to satisfy G11,
> which requires this document to be read before auth/RBAC/tenant/Authority-Matrix
> work. Where the record and AGENTS.md disagree, AGENTS.md governs.

## 1. App tree and directory enforcement (G8)

- Active App Router is the root `app/`; `src/app/` and `app/(app)/` are deprecated
  and must not receive new code. `src/` is only the `@/` type alias target.
- Route groups: `app/(marketing)/` public, `app/(auth)/` auth flows,
  `app/(dashboard)/` private dashboards, `app/api/v1/` versioned API.
- New API routes go under `app/api/v2/` in current practice (mobile, hotel,
  supplier, assistant, invoices); flat legacy routes are not extended.
- Tenant scoping helper: `lib/tenant/scope.ts` → `TenantContext { tenantId,
  platformRole, userId }` and `tenantWhereClause(ctx, extra)`.

## 2. Identity, RBAC and tenant isolation (G1, G2)

- `lib/v2-auth.ts#getActor()` resolves the Clerk identity to a database `User`
  with `tenantId`, `platformRole`, `role`, `hotelId`/`supplierId`.
- `lib/auth/rbac.ts` implements `hasPermission`, `requirePermission`,
  `requireAnyPermission`, `getUserPermissions`. Permissions come from
  `Role → Permission` rows; individual grants are explicitly not authoritative.
  Platform `ADMIN` bypasses permission checks.
- Every protected route resolves the actor server-side and calls
  `requirePermission(ctx, code)` before business logic. Client-sent tenant
  headers/params are never trusted.
- Permission codes observed: `order:create/read/approve/update`,
  `invoice:create/read/submit/submit_eta/update/factor`, `product:read`,
  `user:*`, `report:read`, `fintech:read`. There is **no `invoice:approve`** code.
- Existing mobile routes demonstrate the house pattern: 401 on no actor,
  403 role gate, `PermissionDeniedError` → 403, then a tenant-scoped Prisma query.

## 3. Authority Matrix (G3)

- `lib/auth/authority-matrix.ts#evaluateAuthority(orderId, ctx)` is the core
  governance function and is **order-scoped only**; it is not invoice-scoped.
- Rules are database-driven (`AuthorityRule`) merged with built-in rules;
  `requiresPaymentGuarantee` and `requiresEtaValidation` are forced true.
- Admin override requires two distinct admins, a 20+ character reason, writes
  two `OrderApproval` rows and an `AuditLog` with before/after snapshots.
- `OrderApproval` uses `ApprovalAction` (`SUBMITTED/APPROVED/REJECTED/ESCALATED/
  AUTO_APPROVED/ADMIN_OVERRIDE`) and is the only approval ledger in the schema.
- See `docs/authority-matrix-spec.md`.

## 4. ETA, inventory, fintech gates (G4, G5, G10)

- `lib/eta/` is a background compliance engine with zero UI routes; no page or
  client code may reference ETA keys, endpoints or payloads. Failed submissions
  go to a dead-letter queue. `docs/eta-integration.md` is the owning spec.
- Inventory sync uses REST + inbound webhooks only (`app/api/webhooks/inventory/
  [provider]/`, `lib/inventory/sync.ts`); no WebSockets.
- G10 hard gates: payment guarantee before `CONFIRMED`/`IN_TRANSIT`/`DELIVERED`;
  ETA UUID gate for factoring; platform fee deducted first; non-recourse
  factoring; admin override dual authorization; TCP report available.

## 5. Market-alignment boundaries

- External funders — not HotelsVendors — make credit decisions and disburse
  funds. No copy or code may imply the platform lends, holds cash or guarantees
  payment from its own balance sheet.
- Factoring is non-recourse; the funder prices risk. ETA is compliance, not a
  feature. Supplier commercial data stays private until the authorized stage.

## 6. Verification gates for any change

- `npx tsc --noEmit`, `npm test`, `npm run build` (which runs
  `node scripts/guard-colours.mjs --built .next` and the built-release check).
- Palette literals live only in `app/palette.css`; no colour changes without
  explicit owner approval.
- Marketing UI changes run the hv-harness-router five stages; its Stage-4
  allow-list excludes `app/api/**`, `lib/**` and `prisma/**`, so product/API
  work requires separate owner authorization (granted 2026-12-15 for the HOVIN
  invoice-status read-only slice).
