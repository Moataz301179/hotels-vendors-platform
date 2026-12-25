/**
 * Owner-defined platform access matrix (2026-12-25).
 *
 * HOTELSVENDORS web supports the four commercial roles plus platform admin:
 *   HOTEL, SUPPLIER, SHIPPING (carriers), FACTORING (funders), ADMIN.
 *
 * HOVIN mobile supports only hotels, suppliers, and platform admin:
 *   HOTEL, SUPPLIER, ADMIN.
 */
export const HOTELSVENDORS_PLATFORM_ROLES = ["HOTEL", "SUPPLIER", "SHIPPING", "FACTORING", "ADMIN"] as const;
export const HOVIN_PLATFORM_ROLES = ["HOTEL", "SUPPLIER", "ADMIN"] as const;

export function isHotelsVendorsPlatformRole(role: string): boolean {
  return (HOTELSVENDORS_PLATFORM_ROLES as readonly string[]).includes(role);
}

export function isHovinPlatformRole(role: string): boolean {
  return (HOVIN_PLATFORM_ROLES as readonly string[]).includes(role);
}
