import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { tenantWhereClause } from "@/lib/tenant/scope";
import type { TenantContext } from "@/lib/tenant/scope";

import { getErpConnector } from "./adapters";
import {
  buildInvoicePushPayload,
  buildOrderPushPayload,
  buildProductPullPayload,
  buildStockLevelPushPayload,
  buildSupplierPullPayload,
} from "./payloads";
import type { ErpBodyFor } from "./schemas";
import type {
  ErpConnectorId,
  ErpOperation,
  ErpPushResult,
  ErpRequest,
  ErpResponseUnion,
} from "./types";

export interface ErpExecution {
  operation: ErpOperation;
  connector: ErpConnectorId;
  dryRun: boolean;
  recordCount: number;
  payload: unknown;
  result: ErpPushResult | null;
  connectorResponse: ErpResponseUnion | null;
}

async function invokeConnector(
  connector: ReturnType<typeof getErpConnector>,
  request: ErpRequest,
): Promise<ErpResponseUnion> {
  switch (request.operation) {
    case "PUSH_ORDERS":
      return connector.pushOrders(request);
    case "PUSH_INVOICES":
      return connector.pushInvoices(request);
    case "PUSH_STOCK_LEVELS":
      return connector.pushStockLevels(request);
    case "PULL_SUPPLIERS":
      return connector.pullSuppliers(request);
    case "PULL_PRODUCTS":
      return connector.pullProducts(request);
  }
}

/**
 * Builds versioned payloads from tenant-scoped local data. A dry run never
 * reaches an adapter; a non-dry run reaches an offline stub which fails.
 */
export async function executeErpOperation<O extends ErpOperation>(
  operation: O,
  ctx: TenantContext,
  body: ErpBodyFor<O>,
  idempotencyKey: string,
): Promise<ErpExecution> {
  switch (operation) {
    case "PUSH_ORDERS": {
      const input = body as ErpBodyFor<"PUSH_ORDERS">;
      const rows = await prisma.order.findMany({
        where: tenantWhereClause(ctx, {
          id: { in: input.orderIds },
          deletedAt: null,
        }) as unknown as Prisma.OrderWhereInput,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          currency: true,
          hotelId: true,
          supplierId: true,
          tenantId: true,
          poNumber: true,
          paymentGuaranteed: true,
          subtotal: true,
          total: true,
          createdAt: true,
          items: {
            where: { deletedAt: null },
            select: {
              id: true,
              productId: true,
              quantity: true,
              unitPrice: true,
              product: { select: { sku: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      const payload = buildOrderPushPayload(ctx, input.connector, idempotencyKey, rows);
      const request = { ...payload, dryRun: input.dryRun, transport: "NONE" as const };
      const connectorResponse = input.dryRun
        ? null
        : await invokeConnector(getErpConnector(input.connector), request);
      return {
        operation,
        connector: input.connector,
        dryRun: input.dryRun,
        recordCount: payload.orders.length,
        payload,
        result: (connectorResponse?.result as ErpPushResult | null | undefined) ?? null,
        connectorResponse,
      };
    }

    case "PUSH_INVOICES": {
      const input = body as ErpBodyFor<"PUSH_INVOICES">;
      const rows = await prisma.invoice.findMany({
        where: tenantWhereClause(ctx, {
          id: { in: input.invoiceIds },
          deletedAt: null,
        }) as unknown as Prisma.InvoiceWhereInput,
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          currency: true,
          issueDate: true,
          dueDate: true,
          orderId: true,
          hotelId: true,
          supplierId: true,
          tenantId: true,
          subtotal: true,
          vatAmount: true,
          total: true,
          taxInvoiceVerified: true,
        },
        orderBy: { issueDate: "desc" },
      });
      const payload = buildInvoicePushPayload(ctx, input.connector, idempotencyKey, rows);
      const request = { ...payload, dryRun: input.dryRun, transport: "NONE" as const };
      const connectorResponse = input.dryRun
        ? null
        : await invokeConnector(getErpConnector(input.connector), request);
      return {
        operation,
        connector: input.connector,
        dryRun: input.dryRun,
        recordCount: payload.invoices.length,
        payload,
        result: (connectorResponse?.result as ErpPushResult | null | undefined) ?? null,
        connectorResponse,
      };
    }

    case "PUSH_STOCK_LEVELS": {
      const input = body as ErpBodyFor<"PUSH_STOCK_LEVELS">;
      const rows = await prisma.supplierStock.findMany({
        where: tenantWhereClause(ctx, {
          supplierId: input.supplierId,
          deletedAt: null,
          ...(input.productIds ? { productId: { in: input.productIds } } : {}),
        }) as unknown as Prisma.SupplierStockWhereInput,
        select: {
          id: true,
          tenantId: true,
          supplierId: true,
          productId: true,
          sku: true,
          supplierSku: true,
          quantity: true,
          unitOfMeasure: true,
          location: true,
          status: true,
          capturedAt: true,
        },
        orderBy: { capturedAt: "desc" },
      });
      const payload = buildStockLevelPushPayload(
        ctx,
        input.connector,
        idempotencyKey,
        input.supplierId,
        rows,
      );
      const request = { ...payload, dryRun: input.dryRun, transport: "NONE" as const };
      const connectorResponse = input.dryRun
        ? null
        : await invokeConnector(getErpConnector(input.connector), request);
      return {
        operation,
        connector: input.connector,
        dryRun: input.dryRun,
        recordCount: payload.stockLevels.length,
        payload,
        result: (connectorResponse?.result as ErpPushResult | null | undefined) ?? null,
        connectorResponse,
      };
    }

    case "PULL_SUPPLIERS": {
      const input = body as ErpBodyFor<"PULL_SUPPLIERS">;
      const filters = {
        ...(input.supplierIds ? { supplierIds: input.supplierIds } : {}),
        ...(input.changedSince ? { changedSince: input.changedSince } : {}),
      };
      const payload = buildSupplierPullPayload(ctx, input.connector, idempotencyKey, filters);
      const request = { ...payload, dryRun: input.dryRun, transport: "NONE" as const };
      const connectorResponse = input.dryRun
        ? null
        : await invokeConnector(getErpConnector(input.connector), request);
      return {
        operation,
        connector: input.connector,
        dryRun: input.dryRun,
        recordCount: 0,
        payload,
        result: null,
        connectorResponse,
      };
    }

    case "PULL_PRODUCTS": {
      const input = body as ErpBodyFor<"PULL_PRODUCTS">;
      const filters = {
        supplierId: input.supplierId,
        ...(input.productIds ? { productIds: input.productIds } : {}),
      };
      const payload = buildProductPullPayload(ctx, input.connector, idempotencyKey, filters);
      const request = { ...payload, dryRun: input.dryRun, transport: "NONE" as const };
      const connectorResponse = input.dryRun
        ? null
        : await invokeConnector(getErpConnector(input.connector), request);
      return {
        operation,
        connector: input.connector,
        dryRun: input.dryRun,
        recordCount: 0,
        payload,
        result: null,
        connectorResponse,
      };
    }
  }
}
