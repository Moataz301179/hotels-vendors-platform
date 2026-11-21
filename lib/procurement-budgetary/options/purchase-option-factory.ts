/**
 * Procurement + Budgetary — Purchase Option Factory (M3).
 *
 * Creates `PURCHASE` + `FINANCE_SALE` + `DIRECT` options per PO (F7); comparison
 * table (MV8).
 */
import { prisma } from "@/lib/prisma";

export function createPurchaseOptions(poId: string): Promise<Array<{ id: string; optionType: string; unitPrice: number; total: number; isSelected: boolean }>> {
  return prisma.purchaseOption
    .findMany({ where: { purchaseOrderId: poId } })
    .then((options) =>
      options.map((o) => ({
        id: o.id,
        optionType: o.optionType,
        unitPrice: Number(o.unitPrice),
        total: Number(o.total),
        isSelected: o.isSelected,
      })),
    );
}
