import { ErpTenantScopeError } from "./errors";
import { ERP_CONTRACT_VERSION } from "./types";
import type {
  DecimalLike,
  ErpConnectorId,
  ErpInvoiceRecord,
  ErpOrderLine,
  ErpOrderRecord,
  ErpStockLevelRecord,
  InvoicePushPayload,
  OrderPushPayload,
  ProductPullPayload,
  ProductPullFilters,
  StockLevelPushPayload,
  SupplierPullFilters,
  SupplierPullPayload,
} from "./types";

export interface TenantScope {
  tenantId: string;
}

export interface OrderSourceRow {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  hotelId: string;
  supplierId: string;
  tenantId: string;
  poNumber: string | null;
  paymentGuaranteed: boolean;
  subtotal: DecimalLike;
  total: DecimalLike;
  createdAt: Date | string;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    unitPrice: DecimalLike;
    product: { sku: string | null } | null;
  }>;
}

export interface InvoiceSourceRow {
  id: string;
  invoiceNumber: string;
  status: string;
  currency: string;
  issueDate: Date | string;
  dueDate: Date | string | null;
  orderId: string;
  hotelId: string;
  supplierId: string;
  tenantId: string;
  subtotal: DecimalLike;
  vatAmount: DecimalLike;
  total: DecimalLike;
  taxInvoiceVerified: boolean;
}

export interface StockSourceRow {
  id: string;
  tenantId: string;
  supplierId: string;
  productId: string | null;
  sku: string;
  supplierSku: string;
  quantity: number;
  unitOfMeasure: string;
  location: string | null;
  status: string;
  capturedAt: Date | string;
}

function assertTenant(scope: TenantScope, tenantId: string): void {
  if (tenantId !== scope.tenantId) throw new ErpTenantScopeError();
}

function decimal(value: DecimalLike): string | null {
  return value === null || value === undefined ? null : String(value);
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : value;
}

function nullableIso(value: Date | string | null): string | null {
  return value === null ? null : iso(value);
}

function mapOrderLine(line: OrderSourceRow["items"][number]): ErpOrderLine {
  return {
    id: line.id,
    productId: line.productId,
    sku: line.product?.sku ?? null,
    quantity: line.quantity,
    unitPrice: decimal(line.unitPrice),
  };
}

function mapOrder(scope: TenantScope, row: OrderSourceRow): ErpOrderRecord {
  assertTenant(scope, row.tenantId);
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    status: String(row.status),
    currency: row.currency,
    hotelId: row.hotelId,
    supplierId: row.supplierId,
    poNumber: row.poNumber,
    paymentGuaranteed: row.paymentGuaranteed,
    subtotal: decimal(row.subtotal),
    total: decimal(row.total),
    createdAt: iso(row.createdAt),
    lines: row.items.map(mapOrderLine),
  };
}

function mapInvoice(scope: TenantScope, row: InvoiceSourceRow): ErpInvoiceRecord {
  assertTenant(scope, row.tenantId);
  return {
    id: row.id,
    invoiceNumber: row.invoiceNumber,
    status: String(row.status),
    currency: row.currency,
    issueDate: iso(row.issueDate),
    dueDate: nullableIso(row.dueDate),
    orderId: row.orderId,
    hotelId: row.hotelId,
    supplierId: row.supplierId,
    subtotal: decimal(row.subtotal),
    vatAmount: decimal(row.vatAmount),
    total: decimal(row.total),
    taxInvoiceVerified: row.taxInvoiceVerified,
  };
}

function mapStock(scope: TenantScope, row: StockSourceRow): ErpStockLevelRecord {
  assertTenant(scope, row.tenantId);
  return {
    id: row.id,
    supplierId: row.supplierId,
    productId: row.productId,
    sku: row.sku,
    supplierSku: row.supplierSku,
    quantity: row.quantity,
    unitOfMeasure: row.unitOfMeasure,
    status: row.status,
    capturedAt: iso(row.capturedAt),
    location: row.location,
  };
}

export function buildOrderPushPayload(
  scope: TenantScope,
  connector: ErpConnectorId,
  idempotencyKey: string,
  rows: OrderSourceRow[],
): OrderPushPayload {
  return {
    contractVersion: ERP_CONTRACT_VERSION,
    operation: "PUSH_ORDERS",
    connector,
    tenantId: scope.tenantId,
    idempotencyKey,
    dryRun: true,
    orders: rows.map((row) => mapOrder(scope, row)),
  };
}

export function buildInvoicePushPayload(
  scope: TenantScope,
  connector: ErpConnectorId,
  idempotencyKey: string,
  rows: InvoiceSourceRow[],
): InvoicePushPayload {
  return {
    contractVersion: ERP_CONTRACT_VERSION,
    operation: "PUSH_INVOICES",
    connector,
    tenantId: scope.tenantId,
    idempotencyKey,
    dryRun: true,
    invoices: rows.map((row) => mapInvoice(scope, row)),
  };
}

export function buildStockLevelPushPayload(
  scope: TenantScope,
  connector: ErpConnectorId,
  idempotencyKey: string,
  supplierId: string,
  rows: StockSourceRow[],
): StockLevelPushPayload {
  rows.forEach((row) => {
    assertTenant(scope, row.tenantId);
    if (row.supplierId !== supplierId) throw new ErpTenantScopeError();
  });
  return {
    contractVersion: ERP_CONTRACT_VERSION,
    operation: "PUSH_STOCK_LEVELS",
    connector,
    tenantId: scope.tenantId,
    idempotencyKey,
    dryRun: true,
    supplierId,
    stockLevels: rows.map((row) => mapStock(scope, row)),
  };
}

export function buildSupplierPullPayload(
  scope: TenantScope,
  connector: ErpConnectorId,
  idempotencyKey: string,
  filters: SupplierPullFilters,
): SupplierPullPayload {
  return {
    contractVersion: ERP_CONTRACT_VERSION,
    operation: "PULL_SUPPLIERS",
    connector,
    tenantId: scope.tenantId,
    idempotencyKey,
    dryRun: true,
    filters,
  };
}

export function buildProductPullPayload(
  scope: TenantScope,
  connector: ErpConnectorId,
  idempotencyKey: string,
  filters: ProductPullFilters,
): ProductPullPayload {
  return {
    contractVersion: ERP_CONTRACT_VERSION,
    operation: "PULL_PRODUCTS",
    connector,
    tenantId: scope.tenantId,
    idempotencyKey,
    dryRun: true,
    filters,
  };
}
