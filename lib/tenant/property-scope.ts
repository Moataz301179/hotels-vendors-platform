/**
 * Shared property-scope policy for tenant-scoped surfaces.
 *
 * A HOTEL actor bound to a Hotel (`hotelId` set) is scoped to that property.
 * An unbound HOTEL actor may read tenant-wide property data only when it holds
 * an explicitly authorised multi-property role. Any other unbound HOTEL actor
 * is denied: a missing binding never widens to tenant-wide access.
 *
 * Non-HOTEL platform roles are filtered by each caller's own role gate; this
 * helper only answers the HOTEL binding/group-role question.
 */

export const PROPERTY_GROUP_ROLES = new Set(["OWNER", "REGIONAL_GM"]);

export type PropertyScopeActor = {
  platformRole: string;
  role?: string | null;
  hotelId?: string | null;
};

export function isPropertyGroupRole(role?: string | null): boolean {
  return Boolean(role && PROPERTY_GROUP_ROLES.has(role));
}

export function hasHotelScope(actor: PropertyScopeActor): boolean {
  return actor.platformRole !== "HOTEL" || Boolean(actor.hotelId) || isPropertyGroupRole(actor.role);
}
