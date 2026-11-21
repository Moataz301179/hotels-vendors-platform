/**
 * Procurement + Budgetary — PO Factory (M2).
 */
import { prisma } from "@/lib/prisma";
import type { ProductCategory, PurchaseOrder } from "@prisma/client";

export enum PoJourneyState {
  DRAFT = "DRAFT",
  SUBMITTED = "SUBMITTED",
  APPROVAL_PENDING = "APPROVAL_PENDING",
  APPROVED = "APPROVED",
  CONFIRMED = "CONFIRMED",
  IN_TRANSIT = "IN_TRANSIT",
  DELIVERED = "DELIVERED",
  SETTLED = "SETTLED",
  REJECTED = "REJECTED",
  CANCELLED = "CANCELLED",
}

export function createPurchaseOrder(
  tenant: string,
  input: {
    hotelId?: string;
    departmentId?: string;
    supplierId?: string;
    category?: ProductCategory;
    lineItems: Array<{ name: string; sku?: string; unitPrice: number; qty: number }>;
  },
): Promise<PurchaseOrder> {
  return prisma.purchaseOrder.create({
    data: {
      tenantId: tenant,
      hotelId: input.hotelId,
      departmentId: input.departmentId,
      supplierId: input.supplierId,
      category: input.category,
      journeyState: PoJourneyState.DRAFT,
      totalAmount: null,
      currency: "EGP",
      createdById: tenant,
      lineItems: {
        create: input.lineItems.map((l) => ({
          name: l.name,
          sku: l.sku ?? null,
          unitPrice: l.unitPrice,
          qty: l.qty,
          total: l.unitPrice * l.qty,
        })),
      },
    },
  });
}
