/**
 * Property switcher — server-side list of properties under the caller's tenant.
 * A HOTEL actor with no explicit `hotelId` (a portfolio owner) sees all
 * properties; one bound to a single hotel sees that hotel. An ADMIN sees the
 * hotel tenants under its own platform tenant via the existing
 * `managedHotelTenants` scope, never outside it.
 */

import { prisma } from "@/lib/prisma";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { isPropertyGroupRole } from "@/lib/tenant/property-scope";

export interface PropertySummary {
  id: string;
  name: string;
  city: string;
  roomCount: number | null;
  tier: string;
  status: string;
}

export interface PropertySwitcherContext {
  properties: PropertySummary[];
  /** The hotelId the actor is scoped to, or null for a portfolio-level read. */
  activeHotelId: string | null;
  /** Whether the caller may switch between more than one property via this surface. */
  switchable: boolean;
}

export async function listSwitchableProperties(actor: { platformRole: string; role?: string | null; hotelId: string | null; tenantId: string; supplierId: string | null; factoringCompanyId: string | null }): Promise<PropertySwitcherContext> {
  if (actor.platformRole !== "HOTEL" && actor.platformRole !== "ADMIN") {
    return { properties: [], activeHotelId: null, switchable: false };
  }
  if (actor.platformRole === "HOTEL") {
    // Actor's hotelId comes from the user row; a portfolio-level user has none.
    if (actor.hotelId) {
      const single = await prisma.hotel.findFirst({
        where: { id: actor.hotelId, tenantId: actor.tenantId, deletedAt: null },
        select: { id: true, name: true, city: true, roomCount: true, tier: true, status: true },
      });
      if (!single) return { properties: [], activeHotelId: null, switchable: false };
      return {
        properties: [{ ...single, tier: String(single.tier), status: String(single.status), roomCount: single.roomCount ?? null }],
        activeHotelId: single.id,
        switchable: false,
      };
    }
    if (!isPropertyGroupRole(actor.role)) return { properties: [], activeHotelId: null, switchable: false };
    const hotels = await prisma.hotel.findMany({
      where: { tenantId: actor.tenantId, deletedAt: null },
      select: { id: true, name: true, city: true, roomCount: true, tier: true, status: true },
      orderBy: { name: "asc" }, take: 200,
    });
    return {
      properties: hotels.map(h => ({ ...h, tier: String(h.tier), status: String(h.status), roomCount: h.roomCount ?? null })),
      activeHotelId: null,
      switchable: hotels.length > 1,
    };
  }
  // ADMIN sees the hotels of every managed hotel tenant in its own tenant scope.
  const allowed = await managedHotelTenants(actor.tenantId);
  if (!allowed) return { properties: [], activeHotelId: null, switchable: false };
  const hotels = await prisma.hotel.findMany({
    where: { tenantId: { in: allowed.map(t => t.id) }, deletedAt: null },
    select: { id: true, name: true, city: true, roomCount: true, tier: true, status: true },
    orderBy: { name: "asc" }, take: 500,
  });
  return {
    properties: hotels.map(h => ({ ...h, tier: String(h.tier), status: String(h.status), roomCount: h.roomCount ?? null })),
    activeHotelId: null,
    switchable: hotels.length > 1,
  };
}
