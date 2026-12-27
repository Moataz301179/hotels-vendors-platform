import { prisma } from "@/lib/prisma";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";

/**
 * Autopilot — watch, and raise the alert before a person notices.
 *
 * Owner requirement: the platform is meant to run without an operating team, so
 * it must observe itself. This module derives alerts from records that already
 * exist; it invents nothing and it does not hide a threshold.
 *
 * Decision recorded as an owner default (2026-12-27), to be vetoed explicitly
 * rather than re-specified:
 *
 *   - an approval waits more than 24 hours        → warning
 *   - an invoice fails at ETA (dead letter FAILED) → critical
 *   - a return sits unresolved for 72 hours        → warning
 *   - a supplier submission waits 48 hours         → warning
 *   - a supplier account waits 72 hours to verify  → warning
 *   - a new account waits 24 hours for approval    → warning
 *   - a delivery passes its committed time         → critical
 *
 * Every threshold lives in POLICY so it can be argued with in one place. The
 * autopilot reports; it does not silently mutate records — the autonomy policy
 * owns mutation, and both write to the same audit trail.
 */
export const AUTOPILOT_POLICY = {
  approvalWaitingHours: 24,
  returnUnresolvedHours: 72,
  listingReviewHours: 48,
  supplierVerificationHours: 72,
  accountApprovalHours: 24,
} as const;

export type AlertSeverity = "critical" | "warning";

export type AutopilotAlert = {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  count: number;
  oldestHours: number;
  /** Where a person goes to act. Never a mutating link. */
  href: string;
};

const HOUR = 60 * 60 * 1000;
const hoursSince = (date: Date | null | undefined) => (date ? Math.floor((Date.now() - date.getTime()) / HOUR) : 0);

export async function autopilotAlerts(adminTenantId: string): Promise<{ alerts: AutopilotAlert[]; generatedAt: string } | null> {
  const tenants = await managedHotelTenants(adminTenantId);
  if (!tenants) return null;
  const tenantIds = tenants.map((tenant) => tenant.id);
  const scoped = { tenantId: { in: tenantIds } } as const;

  const approvalCut = new Date(Date.now() - AUTOPILOT_POLICY.approvalWaitingHours * HOUR);
  const returnCut = new Date(Date.now() - AUTOPILOT_POLICY.returnUnresolvedHours * HOUR);
  const listingCut = new Date(Date.now() - AUTOPILOT_POLICY.listingReviewHours * HOUR);
  const supplierCut = new Date(Date.now() - AUTOPILOT_POLICY.supplierVerificationHours * HOUR);
  const accountCut = new Date(Date.now() - AUTOPILOT_POLICY.accountApprovalHours * HOUR);

  const [
    staleApprovals,
    etaFailed,
    staleReturns,
    staleListings,
    staleSuppliers,
    staleAccounts,
    lateDeliveries,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { ...scoped, deletedAt: null, status: "PENDING_APPROVAL", createdAt: { lt: approvalCut } },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.etaDeadLetterJob.count({ where: { ...scoped, status: "FAILED" } }),
    prisma.returnRequest.findMany({
      where: { ...scoped, status: { in: ["REQUESTED", "APPROVED", "PICKED_UP"] }, createdAt: { lt: returnCut } },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.product.findMany({
      where: {
        deletedAt: null,
        source: "MANUAL",
        sourceProvider: "SUPPLIER_SUBMISSION",
        status: "INACTIVE",
        createdAt: { lt: listingCut },
      },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.supplier.findMany({
      where: { deletedAt: null, status: "PENDING", createdAt: { lt: supplierCut } },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findMany({
      where: { deletedAt: null, status: "PENDING_VERIFICATION", createdAt: { lt: accountCut } },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      where: {
        ...scoped,
        deletedAt: null,
        status: { in: ["CONFIRMED", "IN_TRANSIT", "PARTIALLY_DELIVERED"] },
        estimatedDelivery: { lt: new Date() },
      },
      select: { estimatedDelivery: true },
      orderBy: { estimatedDelivery: "asc" },
    }),
  ]);

  const alerts: AutopilotAlert[] = [];

  if (staleApprovals.length > 0) {
    alerts.push({
      id: "approvals-waiting",
      severity: "critical",
      title: "Orders stopped at approval",
      detail: `More than ${AUTOPILOT_POLICY.approvalWaitingHours} hours with no decision.`,
      count: staleApprovals.length,
      oldestHours: hoursSince(staleApprovals[0]?.createdAt),
      href: "/orders?view=approval",
    });
  }

  if (etaFailed > 0) {
    alerts.push({
      id: "eta-failed",
      severity: "critical",
      title: "E-invoicing submissions failed",
      detail: "These invoices are in the dead-letter queue and are not compliant until resolved.",
      count: etaFailed,
      oldestHours: 0,
      href: "/admin?mode=health",
    });
  }

  if (lateDeliveries.length > 0) {
    alerts.push({
      id: "delivery-late",
      severity: "critical",
      title: "Deliveries past their committed time",
      detail: "The supplier committed a delivery date that has passed.",
      count: lateDeliveries.length,
      oldestHours: hoursSince(lateDeliveries[0]?.estimatedDelivery),
      href: "/orders",
    });
  }

  if (staleReturns.length > 0) {
    alerts.push({
      id: "returns-stale",
      severity: "warning",
      title: "Returns unresolved",
      detail: `Open for more than ${AUTOPILOT_POLICY.returnUnresolvedHours} hours.`,
      count: staleReturns.length,
      oldestHours: hoursSince(staleReturns[0]?.createdAt),
      href: "/cashflow",
    });
  }

  if (staleListings.length > 0) {
    alerts.push({
      id: "listings-waiting",
      severity: "warning",
      title: "Supplier listings waiting to publish",
      detail: `Waiting more than ${AUTOPILOT_POLICY.listingReviewHours} hours.`,
      count: staleListings.length,
      oldestHours: hoursSince(staleListings[0]?.createdAt),
      href: "/admin?mode=catalogue",
    });
  }

  if (staleSuppliers.length > 0) {
    alerts.push({
      id: "suppliers-waiting",
      severity: "warning",
      title: "Suppliers not yet verified",
      detail: `Waiting more than ${AUTOPILOT_POLICY.supplierVerificationHours} hours.`,
      count: staleSuppliers.length,
      oldestHours: hoursSince(staleSuppliers[0]?.createdAt),
      href: "/admin?mode=operations",
    });
  }

  if (staleAccounts.length > 0) {
    alerts.push({
      id: "accounts-waiting",
      severity: "warning",
      title: "Accounts waiting for approval",
      detail: `Waiting more than ${AUTOPILOT_POLICY.accountApprovalHours} hours.`,
      count: staleAccounts.length,
      oldestHours: hoursSince(staleAccounts[0]?.createdAt),
      href: "/admin?mode=trust",
    });
  }

  alerts.sort((a, b) => (a.severity === b.severity ? b.oldestHours - a.oldestHours : a.severity === "critical" ? -1 : 1));

  return { alerts, generatedAt: new Date().toISOString() };
}
