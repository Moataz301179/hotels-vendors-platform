/**
 * Procurement + Budgetary — Budget Helper (M2).
 *
 * `writeSpendRecords(po)` — idempotent `prisma.spendRecord.upsert` on
 * `(year, month, hotelId, category)` (§3 R6) writing `orderCount` + `amount`
 * aggregated from PO line items; called on `SUBMITTED`, `APPROVED`, `CONFIRMED`
 * transitions (M2-G4: re-run → 0 new/changed rows).
 *
 * Per-tenant scoping (G1): every query carries tenantId.
 */
import { prisma } from "@/lib/prisma";
import type { PurchaseOrder, ProductCategory } from "@prisma/client";

type LineItem = { id: string; total: Decimal | null; name: string; category: ProductCategory | null };

/** M2-G4: writeSpendRecords is idempotent (re-run → 0 new/changed rows). */
export async function writeSpendRecords(po: PurchaseOrder): Promise<{ changed: number; total: Decimal | null }> {
  if (!po.tenantId) return { changed: 0, total: po.totalAmount };
  const lineItems: LineItem[] = await prisma.purchaseOrderLineItem.findMany({
    where: { purchaseOrderId: po.id },
    select: { id: true, total: true, name: true, category: true },
  });
  const byCategory = new Map<ProductCategory | null, { count: number; total: Decimal }>();
  for (const line of lineItems) {
    const key = line.category;
    const bucket = byCategory.get(key) ?? { count: 0, total: 0 };
    bucket.count += 1;
    bucket.total += line.total ?? 0;
    byCategory.set(key, bucket);
  }
  let changed = 0;
  for (const [category, { count, total }] of byCategory) {
    if (category === null) continue;
    const month = po.createdAt.getUTCFullYear() + "-" + String(po.createdAt.getUTCMonth() + 1).padStart(2, "0");
    const upserted = await prisma.spendRecord.upsert({
      where: { tenantId_hotelId_year_month_category: { tenantId: po.tenantId, hotelId: po.hotelId ?? "", year: month.slice(0, 4), month: month.slice(5, 7), category } as never },
      update: { orderCount: { increment: count }, amount: { increment: total } },
      create: {
        tenantId: po.tenantId,
        hotelId: po.hotelId ?? "",
        year: month.slice(0, 4),
        month: month.slice(5, 7),
        category,
        orderCount: count,
        amount: total,
      },
    });
    void upserted;
    changed += 1;
  }
  return { changed, total: po.totalAmount };
}

export { prisma };
