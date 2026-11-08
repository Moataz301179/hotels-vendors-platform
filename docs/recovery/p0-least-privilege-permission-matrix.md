# P0 — Least-privilege permission matrix for carrier / funder / administrator roles

**Status:** PROPOSAL — not applied. Awaiting owner approval before any seed change or production write.
**Date:** 2026-11-08
**Scope:** the three tenant roles that currently hold **zero** permissions.

---

## 1. The defect, with evidence

`SHIPPING_USER`, `ADMIN_USER` and `FACTORING_USER` are tenant-scoped roles that resolve to
authenticated workspaces but carry no permissions. Verified directly against the dev database
(`.env.local` → dev Neon), 2026-11-08:

| Platform role | Org role | Role name | Permission count |
|---|---|---|---|
| HOTEL | GM | (hotel role) | `order:read` only |
| SUPPLIER | OWNER | (supplier role) | `order:read` only |
| SHIPPING | OWNER | `SHIPPING_USER` | **0** |
| FACTORING | OWNER | `FACTORING_USER` | **0** |
| ADMIN | OWNER | `ADMIN_USER` | **0** |

Consequences observed in the rendered product:

- `/api/v2/action-queue` returns **403** for carrier, funder and admin (it requires one of
  `order:read`, `product:read`, `invoice:read`, `shipping:read`, `report:read`).
- Those three workspaces render an empty "Needs your action" queue and no operational records.
- The admin workspace cannot read its own audit surface (`audit:read` absent).

A role with zero permissions is a provisioning defect. Granting broad access to fix it would be a
security defect. This document proposes the middle path.

---

## 2. Design rules

1. **Least privilege.** Each role receives only the permissions its own routes and workflows
   require — no more.
2. **Tenant scope is separate from permissions.** Every grant is still bounded by `tenantId` in
   the query layer; permissions decide *what* an actor may do, tenant scope decides *whose* data.
3. **Platform administrator ≠ organization administrator.** The global `Platform Admin` role
   governs the network; a tenant `Owner` governs one organization. They are never the same grant.
4. **No elevation by sign-up.** Public registration can only ever create `HOTEL` or `SUPPLIER`
   workspaces. Carrier, funder and administrator identities are provisioned.
5. **Every permission cited below already exists** in `prisma/seed.ts`'s `permissionCodes` list.
   This proposal adds **no new permission codes** and **no new roles** — it only populates the
   `RolePermission` join for roles that already exist.

---

## 3. Proposed grants

### 3.1 `SHIPPING_USER` — carrier workspace

**Reach:** `/dashboard`, `/carrier`, `/carrier/handoff`, `/security`, `/onboarding`.

| Permission | Why it is required |
|---|---|
| `shipping:read` | Read assigned shipments and carrier assignments (`/api/v2/shipments`, `/api/v2/carrier-assignments`) |
| `order:read` | Read the order header behind an assigned shipment (`/api/v2/orders`) |
| `report:read` | Render the delivery-task workspace and its summaries |

**Explicitly withheld:** `order:create`, `order:approve`, `order:reject`, `order:cancel`,
`order:confirm`, `product:*`, `invoice:*`, `user:*`, `supplier:*`, `admin:*`, `factoring:*`,
`disputes:*`, `compliance:*`, `integration:manage`.

**Effect:** a carrier can see and update the movements assigned to its own organization, and
nothing else. It cannot approve, spend, or read another tenant's orders.

### 3.2 `FACTORING_USER` — funder workspace

**Reach:** `/dashboard`, `/funding`, `/funding/evidence`, `/security`, `/onboarding`.

| Permission | Why it is required |
|---|---|
| `invoice:read` | Read the eligible invoices released to the funder (`/api/v2/invoices`) |
| `factoring:inquire` | Assess a receivable and respond to a funding request (`/api/v2/funding`) |
| `factoring:fund` | Record a funding decision on an assigned request |
| `report:read` | Render the portfolio and evidence summaries |

**Explicitly withheld:** `invoice:submit_eta`, `invoice:submit`, `invoice:create`,
`invoice:factor`, `factoring:manage`, `factoring:approve_credit`, `order:*`, `product:*`,
`user:*`, `supplier:*`, `admin:*`, `shipping:*`, `disputes:*`, `compliance:*`.

**Effect:** a funder can underwrite and fund the receivables assigned to it. It cannot submit ETA
invoices, manage credit lines, or touch another organization's records.

### 3.3 `ADMIN_USER` — split into two distinct scopes

The same role name currently serves two very different jobs. The proposal is to **keep one
tenant-scoped role name but grant it differently depending on how the identity was provisioned**,
and to never let a tenant admin hold platform permissions.

#### 3.3a Organization administrator (tenant-scoped)

For an administrator who belongs to one hotel group or vendor organization.

| Permission | Why it is required |
|---|---|
| `order:read` | Read the organization's orders and approval state |
| `order:approve` / `order:reject` | Act on the Authority Matrix for the organization's own orders |
| `product:read` | Read the organization's catalogue |
| `invoice:read` | Read the organization's invoices |
| `user:read` / `user:update` | Manage the organization's own members |
| `report:read` | Read the organization's reports |
| `audit:read` | Read the organization's delegated-team audit surface |
| `shipping:read` | Read the organization's deliveries |
| `factoring:inquire` | Request a facility assessment for the organization |

**Explicitly withheld:** every `admin:*` permission, `admin:manage_tenants`,
`admin:manage_platform`, `admin:override_authority`, `user:create`, `user:delete`,
`supplier:create`, `supplier:delete`, `product:create`, `product:delete`.

#### 3.3b Platform administrator (global)

Platform administrators are **not** provisioned through the tenant role. They use the existing
global `Platform Admin` role, which already carries the network-wide grant. No change proposed
here — it is called out only to state that the tenant `ADMIN_USER` role must **never** receive
`admin:manage_tenants`, `admin:manage_platform` or `admin:override_authority`.

---

## 4. Where the change would land

| File | Change |
|---|---|
| `prisma/seed.ts` | Add the three role names to `roleDefs` with the permission sets in §3, so a fresh seed produces correct roles |
| `lib/v2-auth.ts` (`getActorInternal`) | When self-provisioning, attach the caller to the role carrying the §3 grants instead of a bare `{platformRole}_USER` with no permissions |
| A governed one-off script (new) | Backfill `RolePermission` rows for the existing zero-permission roles in the **dev** database only, with an audit-log entry per role |

No change to `permissionCodes` (no new permissions). No change to any route's guard.

---

## 5. What each role still cannot do after the change

- Read another tenant's rows — tenant scope is enforced in the query layer, independent of
  permissions.
- Approve an order above its authority threshold — the Authority Matrix still evaluates
  `AuthorityRule` rows server-side.
- Move money — no `factoring:fund` for carrier/admin; no payout path exists for these roles.
- Submit an ETA invoice — withheld from carrier, funder and organization administrator.
- Escalate to platform administration — withheld from every tenant role.

---

## 6. Requested decision

1. Approve the three permission sets in §3 (or amend).
2. Confirm the organization-administrator vs platform-administrator split in §3.3.
3. Authorise the **dev-database backfill only**. Production remains untouched until the same
   matrix is reviewed against live tenant data.
