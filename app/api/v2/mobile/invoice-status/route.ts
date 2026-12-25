import { NextResponse } from "next/server";
import { z } from "zod";
import { requireHovinActor } from "@/lib/mobile/auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

const invoiceReadRoles = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER"];

const querySchema = z.object({
  invoiceId: z.string().trim().min(1).max(64),
});

/**
 * Read-only HOVIN invoice status for the authenticated hotel.
 *
 * This deliberately exposes facts only: invoice/order status enums, the linked
 * order's recorded approval chain and a bounded audit projection. There is no
 * approval action here — invoice approval is not a governed workflow in this
 * repository — and no supplier, ETA-credential, factoring or commercial data
 * crosses the mobile boundary.
 */
export async function GET(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const authResult = await requireHovinActor();
  if ("response" in authResult) return authResult.response;
  const actor = authResult.actor;
  if (actor.platformRole !== "HOTEL" || !invoiceReadRoles.includes(actor.role)) {
    return NextResponse.json({ error: "INVOICE_READ_ROLE_REQUIRED" }, { status: 403 });
  }

  const ctx = { userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole };
  try {
    await requirePermission(ctx, "invoice:read");
    await requirePermission(ctx, "order:read");
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return NextResponse.json({ error: "INVOICE_READ_PERMISSION_REQUIRED" }, { status: 403 });
    }
    throw error;
  }

  const parsed = querySchema.safeParse({
    invoiceId: new URL(request.url).searchParams.get("invoiceId") ?? "",
  });
  if (!parsed.success) return NextResponse.json({ error: "INVOICE_ID_REQUIRED" }, { status: 400 });

  const invoice = await prisma.invoice.findFirst({
    where: {
      id: parsed.data.invoiceId,
      tenantId: actor.tenantId,
      ...(actor.hotelId ? { hotelId: actor.hotelId } : {}),
      deletedAt: null,
    },
    select: {
      id: true,
      invoiceNumber: true,
      status: true,
      etaStatus: true,
      paymentStatus: true,
      issueDate: true,
      dueDate: true,
      currency: true,
      total: true,
      orderId: true,
      order: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          approvals: {
            where: { deletedAt: null },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              action: true,
              reason: true,
              createdAt: true,
              approver: { select: { name: true, role: true, platformRole: true } },
            },
          },
        },
      },
    },
  });
  if (!invoice) return NextResponse.json({ error: "INVOICE_NOT_FOUND" }, { status: 404 });

  const audit = await prisma.auditLog.findMany({
    where: {
      tenantId: actor.tenantId,
      OR: [
        { entityName: "INVOICE", entityId: invoice.id },
        { entityName: "ORDER", entityId: invoice.orderId },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      entityName: true,
      entityId: true,
      actionType: true,
      actorRole: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    invoice: {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      status: invoice.status,
      etaStatus: invoice.etaStatus,
      paymentStatus: invoice.paymentStatus,
      currency: invoice.currency,
      total: Number(invoice.total ?? 0),
      issueDate: invoice.issueDate.toISOString(),
      dueDate: invoice.dueDate?.toISOString() ?? null,
    },
    order: {
      orderId: invoice.order.id,
      orderNumber: invoice.order.orderNumber,
      status: invoice.order.status,
      approvals: invoice.order.approvals.map((approval) => ({
        approverName: approval.approver.name,
        approverRole: approval.approver.platformRole,
        action: approval.action,
        reason: approval.reason,
        at: approval.createdAt.toISOString(),
      })),
    },
    auditTrail: audit.map((entry) => ({
      entity: entry.entityName,
      action: entry.actionType,
      actorRole: entry.actorRole,
      at: entry.createdAt.toISOString(),
    })),
  });
}
