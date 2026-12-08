/**
 * ERP and accounting export for approved orders.
 *
 * One row per order line. Order-level figures repeat on every line so a
 * spreadsheet import can read either shape: order-level net and VAT columns
 * come straight from Order.subtotal and Order.vatAmount, and the per-line VAT
 * column is that order VAT allocated across its lines at the order effective
 * rate. The last line takes the rounding remainder, so the line VAT always sums
 * to the order VAT exactly and the totals reconcile against the source.
 *
 * The supplier fee fields on Order (feeBase, appliedFeeRate, feeAmount) are
 * deliberately absent: the supplier carries the fee, and no hotel-facing file
 * may show it.
 */

export const ERP_EXPORT_STATUSES = [
  "APPROVED",
  "SUPPLIER_ACCEPTED",
  "CONFIRMED",
  "IN_TRANSIT",
  "PARTIALLY_DELIVERED",
  "DELIVERED",
] as const;

export type ErpExportStatus = (typeof ERP_EXPORT_STATUSES)[number];

export const ERP_EXPORT_COLUMNS = [
  "Order reference",
  "Order status",
  "Order date",
  "Supplier",
  "Department",
  "Department code",
  "Cost code",
  "Item SKU",
  "Item name",
  "Unit of measure",
  "Quantity",
  "Unit price",
  "Line net",
  "Line VAT",
  "Order net",
  "Order VAT",
  "Order total",
  "Shipping",
  "Currency",
  "ETA invoice UUID",
  "ETA invoice number",
] as const;

export type ErpExportColumn = (typeof ERP_EXPORT_COLUMNS)[number];
export type ErpExportRow = Record<ErpExportColumn, string | number>;

export type ErpExportItem = {
  quantity: number;
  unitPrice: number | string | null;
  total: number | string | null;
  product: { name: string; sku: string; unitOfMeasure?: string | null };
};

export type ErpExportOrder = {
  orderNumber: string;
  status: string;
  currency: string | null;
  createdAt: Date;
  subtotal: number | string | null;
  vatAmount: number | string | null;
  total: number | string | null;
  shippingCost?: number | string | null;
  costCenter?: string | null;
  etaSubmissionId?: string | null;
  supplier?: { name: string } | null;
  department?: { name: string; code: string } | null;
  invoices?: Array<{ etaUuid?: string | null; invoiceNumber?: string | null }>;
  items: ErpExportItem[];
};

export type ErpExportTotals = {
  orders: number;
  lines: number;
  net: number;
  vat: number;
  total: number;
  lineNet: number;
  lineVat: number;
};

export type ErpExportResult = {
  rows: ErpExportRow[];
  totals: ErpExportTotals;
  reconciles: boolean;
};

const toCents = (value: number | string | null | undefined): number => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
};

const fromCents = (cents: number): number => Math.round(cents) / 100;

const isoDate = (value: Date): string => {
  const year = value.getUTCFullYear();
  const month = `${value.getUTCMonth() + 1}`.padStart(2, "0");
  const day = `${value.getUTCDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const lineNetCents = (item: ErpExportItem): number => {
  const stated = toCents(item.total);
  if (stated !== 0) return stated;
  return item.quantity * toCents(item.unitPrice);
};

/**
 * Allocate an order VAT amount across its line nets so the parts sum to the
 * whole exactly. Zero-net orders and zero-VAT orders allocate nothing.
 */
export function allocateVat(lineNets: number[], vatCents: number): number[] {
  if (lineNets.length === 0) return [];
  const totalNet = lineNets.reduce((sum, cents) => sum + cents, 0);
  if (vatCents === 0) return lineNets.map(() => 0);
  if (totalNet === 0) {
    return lineNets.map((_, index) => (index === lineNets.length - 1 ? vatCents : 0));
  }
  const allocated: number[] = [];
  let running = 0;
  for (let index = 0; index < lineNets.length; index += 1) {
    if (index === lineNets.length - 1) {
      allocated.push(vatCents - running);
      break;
    }
    const share = Math.round((vatCents * lineNets[index]) / totalNet);
    allocated.push(share);
    running += share;
  }
  return allocated;
}

export function buildErpExport(orders: ErpExportOrder[]): ErpExportResult {
  const rows: ErpExportRow[] = [];
  let orderCount = 0;
  let lineCount = 0;
  let netTotal = 0;
  let vatTotal = 0;
  let grossTotal = 0;
  let lineNetTotal = 0;
  let lineVatTotal = 0;

  for (const order of orders) {
    orderCount += 1;
    const lineNets = order.items.map(lineNetCents);
    const computedNet = lineNets.reduce((sum, cents) => sum + cents, 0);
    const orderNet = toCents(order.subtotal) || computedNet;
    const orderVat = toCents(order.vatAmount);
    const shipping = toCents(order.shippingCost);
    const orderGross = toCents(order.total) || orderNet + orderVat + shipping;
    const lineVats = allocateVat(lineNets, orderVat);
    const invoice = (order.invoices ?? []).find((candidate) => Boolean(candidate.etaUuid));
    const base: ErpExportRow = {
      "Order reference": order.orderNumber,
      "Order status": order.status,
      "Order date": isoDate(order.createdAt),
      Supplier: order.supplier?.name ?? "",
      Department: order.department?.name ?? "",
      "Department code": order.department?.code ?? "",
      "Cost code": order.costCenter ?? "",
      "Item SKU": "",
      "Item name": "",
      "Unit of measure": "",
      Quantity: 0,
      "Unit price": 0,
      "Line net": 0,
      "Line VAT": 0,
      "Order net": fromCents(orderNet),
      "Order VAT": fromCents(orderVat),
      "Order total": fromCents(orderGross),
      Shipping: fromCents(shipping),
      Currency: order.currency ?? "EGP",
      "ETA invoice UUID": invoice?.etaUuid ?? "",
      "ETA invoice number": invoice?.invoiceNumber ?? "",
    };

    netTotal += orderNet;
    vatTotal += orderVat;
    grossTotal += orderGross;

    if (order.items.length === 0) {
      rows.push(base);
      continue;
    }

    order.items.forEach((item, index) => {
      const net = lineNets[index];
      const vat = lineVats[index] ?? 0;
      lineNetTotal += net;
      lineVatTotal += vat;
      lineCount += 1;
      rows.push({
        ...base,
        "Item SKU": item.product.sku,
        "Item name": item.product.name,
        "Unit of measure": item.product.unitOfMeasure ?? "",
        Quantity: item.quantity,
        "Unit price": fromCents(toCents(item.unitPrice)),
        "Line net": fromCents(net),
        "Line VAT": fromCents(vat),
      });
    });
  }

  const totals: ErpExportTotals = {
    orders: orderCount,
    lines: lineCount,
    net: fromCents(netTotal),
    vat: fromCents(vatTotal),
    total: fromCents(grossTotal),
    lineNet: fromCents(lineNetTotal),
    lineVat: fromCents(lineVatTotal),
  };

  return {
    rows,
    totals,
    reconciles: lineNetTotal === netTotal && lineVatTotal === vatTotal,
  };
}

export function erpExportFileName(from: string, to: string, format: "csv" | "xlsx"): string {
  return `hotelsvendors-orders-${from}-to-${to}.${format}`;
}
