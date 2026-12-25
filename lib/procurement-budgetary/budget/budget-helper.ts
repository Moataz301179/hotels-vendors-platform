/**
 * Procurement + Budgetary — Budget Helper (M2).
 *
 * `writeSpendRecords(po)` recomputes the month's absolute SpendRecord rows by
 * category from all eligible non-deleted PurchaseOrders for the same tenant,
 * hotel and calendar month (UTC). This is idempotent: re-running yields the
 * same orderCount/amount values (M2-G4).
 *
 * `SpendRecord` has no compound unique key on (tenantId, hotelId, year, month,
 * category), so the module uses a typed find + update/create inside a
 * transaction rather than an invalid `upsert` with a cast.
 *
 * Per-tenant scoping (G1): every query carries tenantId. Rows without a hotel
 * cannot be stored in SpendRecord (hotelId FK is required) and are skipped.
 */
import { prisma } from "@/lib/prisma";
import { Prisma, type PoJourneyState, type ProductCategory, type PurchaseOrder } from "@prisma/client";

const ELIGIBLE_JOURNEY_STATES: PoJourneyState[] = [
  "SUBMITTED",
  "APPROVAL_PENDING",
  "APPROVED",
  "CONFIRMED",
  "IN_TRANSIT",
  "DELIVERED",
  "SETTLED",
];

export async function writeSpendRecords(po: PurchaseOrder): Promise<{ changed: number; total: Prisma.Decimal | null }> {
  if (!po.tenantId) return { changed: 0, total: po.totalAmount };
  if (!po.hotelId) return { changed: 0, total: po.totalAmount };

  const year = po.createdAt.getUTCFullYear();
  const month = po.createdAt.getUTCMonth() + 1;
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 1));

  const lines = await prisma.purchaseOrderLineItem.findMany({
    where: {
      deletedAt: null,
      purchaseOrder: {
        tenantId: po.tenantId,
        hotelId: po.hotelId,
        deletedAt: null,
        createdAt: { gte: monthStart, lt: monthEnd },
        journeyState: { in: ELIGIBLE_JOURNEY_STATES },
      },
    },
    select: { category: true, total: true },
  });

  const byCategory = new Map<ProductCategory, { count: number; total: Prisma.Decimal }>();
  for (const line of lines) {
    if (!line.category) continue;
    const bucket = byCategory.get(line.category) ?? { count: 0, total: new Prisma.Decimal(0) };
    bucket.count += 1;
    bucket.total = bucket.total.plus(line.total ?? 0);
    byCategory.set(line.category, bucket);
  }

  let changed = 0;
  await prisma.$transaction(async (tx) => {
    for (const [category, bucket] of byCategory) {
      const existing = await tx.spendRecord.findFirst({
        where: { tenantId: po.tenantId, hotelId: po.hotelId as string, year, month, category, deletedAt: null },
        select: { id: true, orderCount: true, amount: true },
      });
      if (existing) {
        const currentAmount = existing.amount ?? new Prisma.Decimal(0);
        if (existing.orderCount === bucket.count && currentAmount.equals(bucket.total)) continue;
        await tx.spendRecord.update({ where: { id: existing.id }, data: { orderCount: bucket.count, amount: bucket.total } });
        changed += 1;
      } else {
        await tx.spendRecord.create({
          data: {
            tenantId: po.tenantId,
            hotelId: po.hotelId as string,
            year,
            month,
            category,
            orderCount: bucket.count,
            amount: bucket.total,
          },
        });
        changed += 1;
      }
    }
  });
  return { changed, total: po.totalAmount };
}

export { prisma };
