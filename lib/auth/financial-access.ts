import { prisma } from "@/lib/prisma";

type FinancialActor = {
  tenantId: string;
  platformRole: "HOTEL" | "SUPPLIER" | "ADMIN" | string;
  supplierId?: string | null;
};

export class FinancialAccessDeniedError extends Error {
  constructor(public readonly code: "TAX_ID_VERIFICATION_REQUIRED" | "HOTEL_TAX_ID_VERIFICATION_REQUIRED" | "SUPPLIER_TAX_ID_VERIFICATION_REQUIRED") {
    super(code);
  }
}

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
   * Request-path only. When true, an ACTIVE tenant whose verification is still
   * PENDING and which has no tax ID may raise a request. It never relaxes a
   * VERIFIED tenant, never relaxes a supplier, and never authorises spending.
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
  // the path on its own, so the default stays exactly today's behaviour.
  const allowPendingTenantRequest = options.allowPendingTenantRequest === true && pendingTenantRequestsEnabled();

  const tenant = await prisma.tenant.findFirst({
    where: allowPendingTenantRequest
      ? { id: actor.tenantId, status: "ACTIVE", verificationStatus: { in: ["VERIFIED", "PENDING"] }, deletedAt: null }
      : { id: actor.tenantId, status: "ACTIVE", verificationStatus: "VERIFIED", taxId: { not: null }, deletedAt: null },
    select: { id: true, verificationStatus: true, taxId: true },
  });
  if (!tenant) throw new FinancialAccessDeniedError("TAX_ID_VERIFICATION_REQUIRED");

  // The pending-tenant path only covers a tenant that is genuinely undecided.
  const pendingTenantWithoutTaxId =
    allowPendingTenantRequest && tenant.verificationStatus === "PENDING" && !tenant.taxId;
  if (allowPendingTenantRequest && !pendingTenantWithoutTaxId && !tenant.taxId) {
    throw new FinancialAccessDeniedError("TAX_ID_VERIFICATION_REQUIRED");
  }

  if (actor.platformRole === "HOTEL") {
    const hotel = await prisma.hotel.findFirst({
      where: {
        tenantId: actor.tenantId,
        status: "ACTIVE",
        deletedAt: null,
        ...(pendingTenantWithoutTaxId ? {} : { taxId: { not: "" } }),
      },
      select: { id: true },
    });
    if (!hotel) throw new FinancialAccessDeniedError("HOTEL_TAX_ID_VERIFICATION_REQUIRED");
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
      select: { id: true },
    });
    if (!supplier) throw new FinancialAccessDeniedError("SUPPLIER_TAX_ID_VERIFICATION_REQUIRED");
  }
}
