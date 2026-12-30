/**
 * Solver brief scope — property-level isolation for the read-only Solver APIs.
 *
 * The actor's property binding in the data model is `User.hotelId` (a Hotel is
 * the managed property; Property rows belong to a Hotel). The rules mirror the
 * platform scope conventions (see lib/reporting/consolidated.ts):
 *
 *  - ADMIN: tenant-wide within its own tenant (no hotel filter).
 *  - HOTEL bound to a hotel (`hotelId` set): property-scoped to that hotel on
 *    every contributing dataset (orders, order items, wastage journal entries,
 *    funder assignments, unpriced-product count).
 *  - HOTEL with no hotel binding: tenant-wide ONLY for explicitly authorised
 *    multi-property roles (OWNER, REGIONAL_GM). Any other hotel role without a
 *    property binding is refused — a missing binding is never a silent
 *    fallback to tenant-wide access.
 *  - Any other platform role: refused.
 */

import { PROPERTY_GROUP_ROLES } from "@/lib/tenant/property-scope";

export const SOLVER_GROUP_ROLES = PROPERTY_GROUP_ROLES;

export type SolverBriefActor = {
  platformRole: string;
  role?: string | null;
  tenantId: string;
  hotelId?: string | null;
};

export type SolverBriefScope =
  | { ok: true; tenantId: string; hotelId: string | null; scope: "PROPERTY" | "TENANT" }
  | { ok: false; status: 401 | 403; error: string; detail: string };

export function resolveSolverBriefScope(actor: SolverBriefActor | null | undefined): SolverBriefScope {
  if (!actor) {
    return { ok: false, status: 401, error: "UNAUTHENTICATED", detail: "Sign in to read Solver briefs." };
  }
  if (actor.platformRole === "ADMIN") {
    return { ok: true, tenantId: actor.tenantId, hotelId: null, scope: "TENANT" };
  }
  if (actor.platformRole !== "HOTEL") {
    return {
      ok: false,
      status: 403,
      error: "SOLVER_ROLE_REQUIRED",
      detail: "Only HOTEL or ADMIN reads Solver briefs.",
    };
  }
  if (actor.hotelId) {
    return { ok: true, tenantId: actor.tenantId, hotelId: actor.hotelId, scope: "PROPERTY" };
  }
  if (actor.role && SOLVER_GROUP_ROLES.has(actor.role)) {
    return { ok: true, tenantId: actor.tenantId, hotelId: null, scope: "TENANT" };
  }
  return {
    ok: false,
    status: 403,
    error: "SOLVER_PROPERTY_SCOPE_REQUIRED",
    detail: "A hotel role without a property binding cannot read tenant-wide Solver briefs. Only OWNER or REGIONAL_GM is authorised for multi-property access.",
  };
}
