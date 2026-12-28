import { prisma } from "@/lib/prisma";

type FinancialActor = {
  id?: string;
  tenantId: string;
  platformRole: "HOTEL" | "SUPPLIER" | "ADMIN" | string;
  supplierId?: string | null;
};

export type FinancialAccessDeniedCode =
  | "TAX_ID_VERIFICATION_REQUIRED"
  | "HOTEL_TAX_ID_VERIFICATION_REQUIRED"
  | "SUPPLIER_TAX_ID_VERIFICATION_REQUIRED"
  | "PROFILE_IDENTIFIERS_REQUIRED";

export class FinancialAccessDeniedError extends Error {
  constructor(public readonly code: FinancialAccessDeniedCode) {
    super(code);
  }
}

const hasIdentifier = (value: string | null | undefined): boolean => typeof value === "string" && value.trim().length > 0;

/**
 * Single switch for the pending-tenant request path. Anything other than the
 * literal "true" keeps the tax-ID wall exactly as it is today.
 */
export const PENDING_TENANT_REQUEST_FLAG = "HV_ALLOW_PENDING_TENANT_REQUESTS";

export function pendingTenantRequestsEnabled(): boolean {
  return process.env[PENDING_TENANT_REQUEST_FLAG]?.trim().toLowerCase() === "true";
}

export type FinancialAccessOptions = {
  /**
   * Request-path only. When true, an ACTIVE PENDING HOTEL tenant may raise a request
   * on the strength of its hotel rows tax ID. The hotel rows tax ID is the gate: the
   * path opens when the hotel row carries one and stays shut when it does not, whatever
   * the tenant row carries. It never relaxes a VERIFIED tenant, never relaxes a
   * supplier, and never authorises spending.
   */
  allowPendingTenantRequest?: boolean;
};

/**
 * The database tenant is the financial authority boundary. Clerk establishes
 * identity only; it is never used as the source of role, tax, or approval
 * authority.
 */
export async function requireFinancialAccess(actor: FinancialActor, options: FinancialAccessOptions = {}) {
  // The switch is the environment flag. A caller may only narrow it, never open
  // the path on its own, so the default stays exactly today's behaviour. The
  // relaxation is scoped to the HOTEL role: the RFQ route is the only caller today,
  // and a future supplier caller must not inherit the opening.
  const pendingHotelPath =
    options.allowPendingTenantRequest === true &&
    pendingTenantRequestsEnabled() &&
    actor.platformRole === "HOTEL";

  const tenant = await prisma.tenant.findFirst({
    where: pendingHotelPath
      ? { id: actor.tenantId, status: "ACTIVE", verificationStatus: { in: ["VERIFIED", "PENDING"] }, deletedAt: null }
      : { id: actor.tenantId, status: "ACTIVE", verificationStatus: "VERIFIED", taxId: { not: null }, deletedAt: null },
    select: { id: true, verificationStatus: true, taxId: true },
  });
  if (!tenant) throw new FinancialAccessDeniedError("TAX_ID_VERIFICATION_REQUIRED");

  // The tenant row's own tax ID is not required on the pending path. It is still
  // required for a VERIFIED tenant, and for a PENDING tenant reached by any other route.
  // With the flag off the tenant lookup itself requires the tax ID, so nothing more is needed here.
  // On the pending path the lookup cannot require it, so a VERIFIED tenant must still carry one.
  const tenantTaxIdRequired = pendingHotelPath && tenant.verificationStatus !== "PENDING";
  if (tenantTaxIdRequired && !tenant.taxId) {
    throw new FinancialAccessDeniedError("TAX_ID_VERIFICATION_REQUIRED");
  }

  if (actor.platformRole === "HOTEL") {
    // The hotel row always carries the tax ID the match is done against, on the pending
    // path as much as the verified one. A hotel row without one keeps the request shut.
    const hotel = await prisma.hotel.findFirst({
      where: {
        tenantId: actor.tenantId,
        status: "ACTIVE",
        deletedAt: null,
        taxId: { not: "" },
      },
      select: { id: true, commercialReg: true },
    });
    if (!hotel) throw new FinancialAccessDeniedError("HOTEL_TAX_ID_VERIFICATION_REQUIRED");
    // Post-approval profile completion: RFQ/order eligibility requires the organisation's
    // commercial registration. Missing is never treated as verified.
    if (!hasIdentifier(hotel.commercialReg)) throw new FinancialAccessDeniedError("PROFILE_IDENTIFIERS_REQUIRED");
  }
  if (actor.platformRole === "SUPPLIER") {
    const supplier = await prisma.supplier.findFirst({
      where: {
        id: actor.supplierId || undefined,
        tenantId: actor.tenantId,
        status: "ACTIVE",
        isVerified: true,
        taxId: { not: "" },
        deletedAt: null,
      },
      select: { id: true, commercialReg: true },
    });
    if (!supplier) throw new FinancialAccessDeniedError("SUPPLIER_TAX_ID_VERIFICATION_REQUIRED");
    if (!hasIdentifier(supplier.commercialReg)) throw new FinancialAccessDeniedError("PROFILE_IDENTIFIERS_REQUIRED");
  }

}
