/**
 * ERP connector contract — local interface slice.
 *
 * Every DTO is explicitly versioned. Nothing in this module opens a network
 * connection: adapters are defined in `lib/erp/adapters.ts` as offline stubs.
 */

export const ERP_CONTRACT_VERSION = "v1" as const;
export type ErpContractVersion = typeof ERP_CONTRACT_VERSION;

export type ErpConnectorId = "OPERA" | "SAP";

export type ErpOperation =
  | "PUSH_ORDERS"
  | "PUSH_INVOICES"
  | "PUSH_STOCK_LEVELS"
  | "PULL_SUPPLIERS"
  | "PULL_PRODUCTS";

export type DecimalLike = string | number | { toString(): string } | null | undefined;

export interface ErpErrorBody {
  code: string;
  message: string;
  connector?: ErpConnectorId;
  operation?: ErpOperation;
}

export interface ErpResponse<
  TOperation extends ErpOperation = ErpOperation,
  TPayload = unknown,
  TResult = unknown,
> {
  contractVersion: ErpContractVersion;
  operation: TOperation;
  connector: ErpConnectorId;
  dryRun: boolean;
  mode: "DRY_RUN" | "OFFLINE_STUB";
  transport: "NONE";
  idempotencyKey: string;
  idempotencyFingerprint: string;
  replay: boolean;
  recordCount: number;
  payload: TPayload | null;
  result: TResult | null;
  note: string;
  error: ErpErrorBody | null;
}

export interface ErpPushResult {
  accepted: number;
  externalReferences: string[];
}

// ── Push orders ───────────────────────────────────────────────

export interface ErpOrderLine {
  id: string;
  productId: string;
  sku: string | null;
  quantity: number;
  unitPrice: string | null;
}

export interface ErpOrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  hotelId: string;
  supplierId: string;
  poNumber: string | null;
  paymentGuaranteed: boolean;
  subtotal: string | null;
  total: string | null;
  createdAt: string;
  lines: ErpOrderLine[];
}

export interface OrderPushPayload {
  contractVersion: ErpContractVersion;
  operation: "PUSH_ORDERS";
  connector: ErpConnectorId;
  tenantId: string;
  idempotencyKey: string;
  dryRun: boolean;
  orders: ErpOrderRecord[];
}

export interface OrderPushRequest extends OrderPushPayload {
  transport: "NONE";
}

export type OrderPushResponse = ErpResponse<"PUSH_ORDERS", OrderPushPayload, ErpPushResult>;

// ── Push invoices ─────────────────────────────────────────────

export interface ErpInvoiceRecord {
  id: string;
  invoiceNumber: string;
  status: string;
  currency: string;
  issueDate: string;
  dueDate: string | null;
  orderId: string;
  hotelId: string;
  supplierId: string;
  subtotal: string | null;
  vatAmount: string | null;
  total: string | null;
  taxInvoiceVerified: boolean;
}

export interface InvoicePushPayload {
  contractVersion: ErpContractVersion;
  operation: "PUSH_INVOICES";
  connector: ErpConnectorId;
  tenantId: string;
  idempotencyKey: string;
  dryRun: boolean;
  invoices: ErpInvoiceRecord[];
}

export interface InvoicePushRequest extends InvoicePushPayload {
  transport: "NONE";
}

export type InvoicePushResponse = ErpResponse<"PUSH_INVOICES", InvoicePushPayload, ErpPushResult>;

// ── Push stock levels ─────────────────────────────────────────

export interface ErpStockLevelRecord {
  id: string;
  supplierId: string;
  productId: string | null;
  sku: string;
  supplierSku: string;
  quantity: number;
  unitOfMeasure: string;
  location: string | null;
  status: string;
  capturedAt: string;
}

export interface StockLevelPushPayload {
  contractVersion: ErpContractVersion;
  operation: "PUSH_STOCK_LEVELS";
  connector: ErpConnectorId;
  tenantId: string;
  idempotencyKey: string;
  dryRun: boolean;
  supplierId: string;
  stockLevels: ErpStockLevelRecord[];
}

export interface StockLevelPushRequest extends StockLevelPushPayload {
  transport: "NONE";
}

export type StockLevelPushResponse = ErpResponse<
  "PUSH_STOCK_LEVELS",
  StockLevelPushPayload,
  ErpPushResult
>;

// ── Pull master data (offline descriptors only in this slice) ──

export interface SupplierPullFilters {
  supplierIds?: string[];
  changedSince?: string | null;
}

export interface SupplierPullPayload {
  contractVersion: ErpContractVersion;
  operation: "PULL_SUPPLIERS";
  connector: ErpConnectorId;
  tenantId: string;
  idempotencyKey: string;
  dryRun: boolean;
  filters: SupplierPullFilters;
}

export interface SupplierPullRequest extends SupplierPullPayload {
  transport: "NONE";
}

export type SupplierPullResponse = ErpResponse<"PULL_SUPPLIERS", SupplierPullPayload, never>;

export interface ProductPullFilters {
  supplierId: string;
  productIds?: string[];
}

export interface ProductPullPayload {
  contractVersion: ErpContractVersion;
  operation: "PULL_PRODUCTS";
  connector: ErpConnectorId;
  tenantId: string;
  idempotencyKey: string;
  dryRun: boolean;
  filters: ProductPullFilters;
}

export interface ProductPullRequest extends ProductPullPayload {
  transport: "NONE";
}

export type ProductPullResponse = ErpResponse<"PULL_PRODUCTS", ProductPullPayload, never>;

export type ErpRequest =
  | OrderPushRequest
  | InvoicePushRequest
  | StockLevelPushRequest
  | SupplierPullRequest
  | ProductPullRequest;

export type ErpResponseUnion =
  | OrderPushResponse
  | InvoicePushResponse
  | StockLevelPushResponse
  | SupplierPullResponse
  | ProductPullResponse;

/**
 * The typed contract a real ERP adapter must implement. Offline stubs implement
 * every method but throw `ERP_CONNECTOR_UNCONFIGURED` before doing any work.
 */
export interface ErpConnector {
  readonly id: ErpConnectorId;
  readonly shape: string;
  readonly status: "OFFLINE_STUB";
  readonly contractVersion: ErpContractVersion;
  pushOrders(request: OrderPushRequest): Promise<OrderPushResponse>;
  pushInvoices(request: InvoicePushRequest): Promise<InvoicePushResponse>;
  pushStockLevels(request: StockLevelPushRequest): Promise<StockLevelPushResponse>;
  pullSuppliers(request: SupplierPullRequest): Promise<SupplierPullResponse>;
  pullProducts(request: ProductPullRequest): Promise<ProductPullResponse>;
}
