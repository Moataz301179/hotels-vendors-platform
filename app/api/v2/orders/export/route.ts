import { NextResponse } from "next/server";
import { ActionType, EntityName, type OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { ERP_EXPORT_STATUSES, buildErpExport, erpExportFileName, type ErpExportOrder } from "@/lib/erp/order-export";
import { toCsv, toXlsxBuffer } from "@/lib/erp/order-export-file";

export const runtime = "nodejs";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ORDERS = 5000;

const decimalToPlain = (value: { toString(): string } | number | string | null): string | null => {
  if (value === null || value === undefined) return null;
  return typeof value === "string" ? value : value.toString();
};

export async function GET(request: Request) {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try {
    await requirePermission(
      { userId: user.id, tenantId: user.tenantId, platformRole: user.platformRole },
      "order:read",
    );
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return NextResponse.json({ error: "ORDER_READ_PERMISSION_REQUIRED" }, { status: 403 });
    }
    throw error;
  }

  // This is the hotel's accounting file. A supplier identity never receives it.
  if (user.platformRole === "SUPPLIER") {
    return NextResponse.json({ error: "ORDER_EXPORT_HOTEL_ONLY" }, { status: 403 });
  }

  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!from || !to || !DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) {
    return NextResponse.json({ error: "INVALID_DATE_RANGE" }, { status: 400 });
  }
  const fromDate = new Date(`${from}T00:00:00.000Z`);
  const toDate = new Date(`${to}T23:59:59.999Z`);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime()) || fromDate > toDate) {
    return NextResponse.json({ error: "INVALID_DATE_RANGE" }, { status: 400 });
  }
  const format = url.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";

  let tenantId: string;
  if (user.platformRole === "ADMIN") {
    const manageable = await managedHotelTenants(user.tenantId);
    if (!manageable) {
      return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403 });
    }
    const requested = url.searchParams.get("tenantId");
    if (!requested) return NextResponse.json({ error: "HOTEL_TENANT_REQUIRED" }, { status: 400 });
    if (!manageable.some((tenant) => tenant.id === requested)) {
      return NextResponse.json({ error: "HOTEL_TENANT_NOT_FOUND" }, { status: 404 });
    }
    tenantId = requested;
  } else {
    tenantId = user.tenantId;
  }

  const where = {
    tenantId,
    deletedAt: null,
    status: { in: [...ERP_EXPORT_STATUSES] as OrderStatus[] },
    createdAt: { gte: fromDate, lte: toDate },
  };

  const count = await prisma.order.count({ where });
  if (count > MAX_ORDERS) {
    return NextResponse.json(
      { error: "ORDER_EXPORT_RANGE_TOO_LARGE", maxOrders: MAX_ORDERS, matchedOrders: count },
      { status: 413 },
    );
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "asc" },
    take: MAX_ORDERS,
    include: {
      supplier: { select: { name: true } },
      department: { select: { name: true, code: true } },
      items: {
        where: { deletedAt: null },
        include: { product: { select: { name: true, sku: true, unitOfMeasure: true } } },
      },
      invoices: { where: { deletedAt: null }, select: { etaUuid: true, invoiceNumber: true } },
    },
  });

  const exportOrders: ErpExportOrder[] = orders.map((order) => ({
    orderNumber: order.orderNumber,
    status: order.status,
    currency: order.currency,
    createdAt: order.createdAt,
    subtotal: decimalToPlain(order.subtotal),
    vatAmount: decimalToPlain(order.vatAmount),
    total: decimalToPlain(order.total),
    shippingCost: decimalToPlain(order.shippingCost),
    costCenter: order.costCenter,
    etaSubmissionId: order.etaSubmissionId,
    supplier: order.supplier ? { name: order.supplier.name } : null,
    department: order.department ? { name: order.department.name, code: order.department.code } : null,
    invoices: order.invoices.map((invoice) => ({
      etaUuid: invoice.etaUuid,
      invoiceNumber: invoice.invoiceNumber,
    })),
    items: order.items.map((item) => ({
      quantity: item.quantity,
      unitPrice: decimalToPlain(item.unitPrice),
      total: decimalToPlain(item.total),
      product: {
        name: item.product.name,
        sku: item.product.sku,
        unitOfMeasure: item.product.unitOfMeasure,
      },
    })),
  }));

  const { rows, totals, reconciles } = buildErpExport(exportOrders);
  if (!reconciles) {
    // A file whose line VAT does not sum to the order VAT is worse than no file.
    return NextResponse.json(
      { error: "ORDER_EXPORT_TOTALS_DO_NOT_RECONCILE", totals },
      { status: 409 },
    );
  }

  const fileName = erpExportFileName(from, to, format);
  // The audit enums on this schema carry no export-specific members, so the
  // download is recorded as an ORDER export and the range and format go in
  // entityId and changes. Adding enum values would need a migration.
  await appendAuditEntry({
    entityName: EntityName.ORDER,
    entityId: `${tenantId}:${from}:${to}`,
    actionType: ActionType.EXPORT,
    tenantId,
    actorId: user.id,
    actorRole: user.platformRole,
    changes: {
      from,
      to,
      format,
      orders: totals.orders,
      lines: totals.lines,
      net: totals.net,
      vat: totals.vat,
      total: totals.total,
    },
  });

  const headers = {
    "content-disposition": `attachment; filename="${fileName}"`,
    "cache-control": "no-store",
  };

  if (format === "csv") {
    return new NextResponse(toCsv(rows), {
      status: 200,
      headers: { ...headers, "content-type": "text/csv; charset=utf-8" },
    });
  }

  const xlsx = await toXlsxBuffer(rows);
  return new NextResponse(new Blob([xlsx as unknown as BlobPart]), {
    status: 200,
    headers: {
      ...headers,
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
