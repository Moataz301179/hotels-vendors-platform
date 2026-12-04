import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, success, error, requirePermission } from "@/lib/api-utils";
import { z } from "zod";

const CreditNoteSchema = z.object({
  grnId: z.string().min(1),
  amount: z.number().min(0),
  reason: z.string().max(500).optional(),
  invoiceId: z.string().min(1).optional(),
});

/**
 * Create a credit note linked to a Goods Receipt Note.
 * Used when received goods don't match the order (shortage, damage, overage).
 */
export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "invoice:write");

  const body = await request.json();
  const data = CreditNoteSchema.parse(body);

  const grn = await prisma.goodsReceiptNote.findUnique({ where: { id: data.grnId } });
  if (!grn) return error("GRN not found", 404);
  if (grn.tenantId !== auth.tenantId) return error("GRN not found", 404);

  const creditNote = await prisma.creditNote.create({
    data: {
      tenantId: auth.tenantId,
      grnId: grn.id,
      invoiceId: data.invoiceId ?? "",
      amount: data.amount,
      reason: data.reason ?? "Goods received discrepancy",
      createdBy: auth.userId,
    },
  });

  return success({
    id: creditNote.id,
    grnId: creditNote.grnId,
    invoiceId: creditNote.invoiceId,
    amount: Number(creditNote.amount),
    reason: creditNote.reason,
    status: creditNote.status,
    createdAt: creditNote.createdAt.toISOString(),
  });
});

