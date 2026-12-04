import { prisma } from "@/lib/prisma";
import { computeCreditUsedFromLedger, type TxnSum } from "@/lib/finance/credit-ledger";

/**
 * Synchronized wallet: one aggregated view of a role's financial position,
 * computed only from recorded rows. Read-only.
 *
 * HOTEL  — credit facilities (limit/used/status), open purchase orders,
 *          invoices by ETA state, ledger-derived drawdown.
 * SUPPLIER — marketplace commission totals, open orders to fulfil,
 *          funding referrals by status.
 */

export type WalletSummary = {
  role: "HOTEL" | "SUPPLIER";
  currency: "EGP";
  facilities: Array<{ id: string; funder: string; status: string; limit: number; utilized: number; interestRate: number | null }>;
  ledger: { creditUsedComputed: number; creditUsedStored: number | null };
  purchaseOrders: { open: number; openValue: number; byStatus: Record<string, number> };
  invoices: { total: number; byEtaStatus: Record<string, number> };
  commissions?: { gross: number; commission: number; net: number; count: number };
  fundingReferrals?: { count: number; byStatus: Record<string, number> };
  basis: string;
};

const OPEN_ORDER_STATUSES = ["APPROVED", "SUPPLIER_ACCEPTED", "CONFIRMED", "IN_TRANSIT", "PARTIALLY_DELIVERED"] as const;

async function hotelWallet(actor: { tenantId: string; hotelId: string | null }): Promise<WalletSummary> {
  const scope = actor.hotelId ? { tenantId: actor.tenantId, hotelId: actor.hotelId } : { tenantId: actor.tenantId };
  const [facilities, orders, invoices, ledgerSums] = await Promise.all([
    prisma.creditFacility.findMany({
      where: { ...scope, deletedAt: null },
      select: { id: true, status: true, limit: true, utilized: true, interestRate: true, factoringCompany: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({ where: { ...scope, deletedAt: null }, select: { status: true, total: true } }),
    prisma.invoice.findMany({ where: { ...scope, deletedAt: null }, select: { etaStatus: true } }),
    prisma.creditTransaction.groupBy({ by: ["type"], where: { ...scope, deletedAt: null }, _sum: { amount: true } }),
  ]);

  const byStatus: Record<string, number> = {};
  let open = 0;
  let openValue = 0;
  for (const order of orders) {
    byStatus[order.status] = (byStatus[order.status] ?? 0) + 1;
    if ((OPEN_ORDER_STATUSES as readonly string[]).includes(order.status)) {
      open += 1;
      openValue += Number(order.total ?? 0);
    }
  }
  const byEtaStatus: Record<string, number> = {};
  for (const invoice of invoices) byEtaStatus[invoice.etaStatus] = (byEtaStatus[invoice.etaStatus] ?? 0) + 1;

  const storedFacility = facilities.find((facility) => facility.utilized != null);
  return {
    role: "HOTEL",
    currency: "EGP",
    facilities: facilities.map((facility) => ({
      id: facility.id,
      funder: facility.factoringCompany?.name ?? "Pending assignment",
      status: facility.status,
      limit: Number(facility.limit ?? 0),
      utilized: Number(facility.utilized ?? 0),
      interestRate: facility.interestRate == null ? null : Number(facility.interestRate),
    })),
    ledger: {
      creditUsedComputed: Number(computeCreditUsedFromLedger(ledgerSums as unknown as readonly TxnSum[]).toFixed(2)),
      creditUsedStored: storedFacility?.utilized == null ? null : Number(storedFacility.utilized),
    },
    purchaseOrders: { open, openValue: Number(openValue.toFixed(2)), byStatus },
    invoices: { total: invoices.length, byEtaStatus },
    basis: "Computed from recorded facilities, purchase orders, invoices and the credit-transaction ledger. No estimated figures.",
  };
}

async function supplierWallet(actor: { tenantId: string; supplierId: string | null }): Promise<WalletSummary> {
  const scope = { tenantId: actor.tenantId, supplierId: actor.supplierId ?? "__unassigned__" };
  const [commissions, orders, referrals, facilitiesLike] = await Promise.all([
    prisma.platformCommission.findMany({ where: { ...scope, deletedAt: null }, select: { grossAmount: true, commission: true, netAmount: true } }),
    prisma.order.findMany({ where: { ...scope, deletedAt: null }, select: { status: true, total: true } }),
    prisma.factoringRequest.findMany({ where: { tenantId: actor.tenantId, deletedAt: null }, select: { status: true } }),
    prisma.invoice.findMany({ where: { ...scope, deletedAt: null }, select: { etaStatus: true } }),
  ]);

  const totals = commissions.reduce((sum, row) => ({
    gross: sum.gross + Number(row.grossAmount),
    commission: sum.commission + Number(row.commission),
    net: sum.net + Number(row.netAmount),
  }), { gross: 0, commission: 0, net: 0 });

  const byStatus: Record<string, number> = {};
  let open = 0;
  let openValue = 0;
  for (const order of orders) {
    byStatus[order.status] = (byStatus[order.status] ?? 0) + 1;
    if (["CONFIRMED", "IN_TRANSIT", "PARTIALLY_DELIVERED"].includes(order.status)) {
      open += 1;
      openValue += Number(order.total ?? 0);
    }
  }
  const referralByStatus: Record<string, number> = {};
  for (const referral of referrals) referralByStatus[referral.status] = (referralByStatus[referral.status] ?? 0) + 1;
  const byEtaStatus: Record<string, number> = {};
  for (const invoice of facilitiesLike) byEtaStatus[invoice.etaStatus] = (byEtaStatus[invoice.etaStatus] ?? 0) + 1;

  return {
    role: "SUPPLIER",
    currency: "EGP",
    facilities: [],
    ledger: { creditUsedComputed: 0, creditUsedStored: null },
    purchaseOrders: { open, openValue: Number(openValue.toFixed(2)), byStatus },
    invoices: { total: facilitiesLike.length, byEtaStatus },
    commissions: {
      gross: Number(totals.gross.toFixed(2)),
      commission: Number(totals.commission.toFixed(2)),
      net: Number(totals.net.toFixed(2)),
      count: commissions.length,
    },
    fundingReferrals: { count: referrals.length, byStatus: referralByStatus },
    basis: "Computed from recorded orders, marketplace commissions and funding referrals. The platform never holds supplier funds; factoring is disbursed by the partner.",
  };
}

export async function buildWalletSummary(actor: { tenantId: string; hotelId: string | null; supplierId: string | null; platformRole: string }): Promise<WalletSummary> {
  if (actor.platformRole === "HOTEL") return hotelWallet(actor);
  if (actor.platformRole === "SUPPLIER") return supplierWallet(actor);
  throw new Error("WALLET_ROLE_UNSUPPORTED");
}
