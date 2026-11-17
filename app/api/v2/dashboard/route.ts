import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";

const DAY_MS = 86_400_000;

type UrgentItem = { title: string; detail: string; href: string };
type HotelOps = {
  stages: { awaitingApproval: number; inMotion: number; delivered30: number; exceptions: number };
  spend: { current: number; series: { label: string; amount: number }[] };
  eta: { issues: number; inFlight: number };
  credit: { limit: number; used: number } | null;
  urgent: UrgentItem[];
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Hotel-scope operational picture. Computed only for the HOTEL platform role, only tenant-scoped. */
async function hotelOperations(user: { tenantId: string; hotelId: string | null }): Promise<HotelOps> {
  const now = new Date();
  const ago30 = new Date(now.getTime() - 30 * DAY_MS);
  const hotelScope = user.hotelId
    ? { tenantId: user.tenantId, hotelId: user.hotelId }
    : { tenantId: user.tenantId };
  const [
    awaitingApproval, inMotion, delivered30, disputed,
    etaNeedingAttention, etaInSubmission,
    pendingApprovals, rejectedInvoices, disputedOrders,
    spendNow, spendSeries, credit,
  ] = await Promise.all([
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: "PENDING_APPROVAL" } }),
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: { in: ["APPROVED", "CONFIRMED", "IN_TRANSIT", "PARTIALLY_DELIVERED"] } } }),
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: "DELIVERED", updatedAt: { gte: ago30 } } }),
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: "DISPUTED" } }),
    prisma.invoice.count({ where: { ...hotelScope, deletedAt: null, etaStatus: { in: ["REJECTED", "MANUAL_RESOLUTION"] } } }),
    prisma.invoice.count({ where: { ...hotelScope, deletedAt: null, etaStatus: { in: ["PENDING", "SUBMITTING", "RETRYING"] } } }),
    prisma.order.findMany({ where: { ...hotelScope, deletedAt: null, status: "PENDING_APPROVAL" }, orderBy: { createdAt: "asc" }, take: 2, select: { orderNumber: true, createdAt: true } }),
    prisma.invoice.findMany({ where: { ...hotelScope, deletedAt: null, etaStatus: { in: ["REJECTED", "MANUAL_RESOLUTION"] } }, orderBy: { issueDate: "asc" }, take: 2, select: { invoiceNumber: true } }),
    prisma.order.findMany({ where: { ...hotelScope, deletedAt: null, status: "DISPUTED" }, orderBy: { updatedAt: "asc" }, take: 2, select: { orderNumber: true } }),
    prisma.spendRecord.aggregate({ where: { ...hotelScope, deletedAt: null, year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 }, _sum: { amount: true } }),
    prisma.spendRecord.groupBy({ by: ["year", "month"], where: { ...hotelScope, deletedAt: null }, _sum: { amount: true }, orderBy: [{ year: "asc" }, { month: "asc" }] }),
    user.hotelId
      ? prisma.hotel.findUnique({ where: { id: user.hotelId }, select: { creditLimit: true, creditUsed: true } })
      : Promise.resolve(null),
  ]);

  const urgent: UrgentItem[] = [];
  for (const order of pendingApprovals) {
    const days = Math.max(1, Math.floor((now.getTime() - new Date(order.createdAt).getTime()) / DAY_MS));
    urgent.push({ title: `Approval waiting — ${order.orderNumber}`, detail: `${days} day${days === 1 ? "" : "s"} at the authority gate.`, href: "/orders?view=approval" });
  }
  for (const invoice of rejectedInvoices) {
    urgent.push({ title: `ETA failure — ${invoice.invoiceNumber}`, detail: "Tax authority rejected this invoice; resolve before settlement or funding.", href: "/eta-compliance" });
  }
  for (const order of disputedOrders) {
    urgent.push({ title: `Delivery dispute — ${order.orderNumber}`, detail: "Disputed receipt needs resolution evidence before settlement.", href: "/orders" });
  }

  return {
    stages: { awaitingApproval, inMotion, delivered30, exceptions: disputed },
    spend: {
      current: Number(spendNow._sum.amount ?? 0),
      series: (spendSeries.slice(-6) as { year: number; month: number; _sum: { amount: unknown } }[]).map((point) => ({
        label: `${MONTHS[point.month - 1]} ${point.year}`,
        amount: Number(point._sum.amount ?? 0),
      })),
    },
    eta: { issues: etaNeedingAttention, inFlight: etaInSubmission },
    credit: credit && credit.creditLimit != null
      ? { limit: Number(credit.creditLimit), used: Number(credit.creditUsed ?? 0) }
      : null,
    urgent: urgent.slice(0, 5),
  };
}

export async function GET() {
  const user = await getActor(); if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const supplierScope = user.platformRole === 'SUPPLIER' ? { supplierId: user.supplierId || '__unassigned__' } : { tenantId: user.tenantId };
  const [orders, rfqs, opportunities, savings, products, suppliers, shipments, fundingRequests, potential] = await Promise.all([
    prisma.order.count({ where: { ...supplierScope, deletedAt: null } }), prisma.rfqRequest.count({ where: { ...supplierScope, deletedAt: null, status: { in: ["PENDING", "QUOTED"] } } }),
    prisma.opportunity.count({ where: { tenantId: user.tenantId, deletedAt: null, status: { notIn: ["CLOSED", "VERIFIED"] } } }), prisma.savingsLedger.aggregate({ where: { tenantId: user.tenantId, deletedAt: null }, _sum: { realizedAmount: true, verifiedAmount: true, potentialSaving: true } }),
    prisma.product.count({ where: { ...supplierScope, deletedAt: null, status: "ACTIVE" } }), prisma.supplier.count({ where: { tenantId: user.tenantId, deletedAt: null, status: "ACTIVE" } }), prisma.shipment.count({ where: { tenantId: user.tenantId, deletedAt: null } }), prisma.factoringRequest.count({ where: { tenantId: user.tenantId, deletedAt: null } }), prisma.opportunity.aggregate({ where: { tenantId: user.tenantId, deletedAt: null, status: { notIn: ["CLOSED", "VERIFIED"] } }, _sum: { potentialImpact: true } })
  ]);
  const hotel = user.platformRole === 'HOTEL' ? await hotelOperations(user) : undefined;
  return NextResponse.json({
    role: user.platformRole, organizationRole: user.role,
    metrics: {
      orders, rfqs, shipments, fundingRequests, opportunities, activeProducts: products, activeSuppliers: suppliers,
      realizedSavings: savings._sum.realizedAmount ?? 0, verifiedSavings: savings._sum.verifiedAmount ?? 0, potentialSavings: potential._sum.potentialImpact ?? 0
    },
    ...(hotel ? { hotel } : {}),
  });
}
