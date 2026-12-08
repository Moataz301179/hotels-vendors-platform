/**
 * ERP and accounting export — unit tests.
 *
 * These fix the file contract Mozi asked for: the field set, one row per order
 * line, both VAT shapes, a per-line VAT column that reconciles to the order
 * VAT, no supplier fee fields, and the ETA invoice UUID only when an invoice
 * exists.
 */
import {
  ERP_EXPORT_COLUMNS,
  ERP_EXPORT_STATUSES,
  allocateVat,
  buildErpExport,
  erpExportFileName,
  type ErpExportOrder,
} from "@/lib/erp/order-export";

const order = (overrides: Partial<ErpExportOrder> = {}): ErpExportOrder => ({
  orderNumber: "PO-EG-1042",
  status: "APPROVED",
  currency: "EGP",
  createdAt: new Date("2026-11-30T09:15:00.000Z"),
  subtotal: "100.00",
  vatAmount: "14.00",
  total: "114.00",
  shippingCost: "0.00",
  costCenter: "CC-ROOMS-01",
  supplier: { name: "Nile Linen Co." },
  department: { name: "Housekeeping", code: "HK" },
  invoices: [],
  items: [
    { quantity: 1, unitPrice: "33.33", total: "33.33", product: { name: "Bath towel", sku: "LIN-001", unitOfMeasure: "piece" } },
    { quantity: 1, unitPrice: "33.33", total: "33.33", product: { name: "Hand towel", sku: "LIN-002", unitOfMeasure: "piece" } },
    { quantity: 1, unitPrice: "33.34", total: "33.34", product: { name: "Bath mat", sku: "LIN-003", unitOfMeasure: "piece" } },
  ],
  ...overrides,
});

test("export covers exactly the six approved statuses", () => {
  expect([...ERP_EXPORT_STATUSES]).toEqual([
    "APPROVED",
    "SUPPLIER_ACCEPTED",
    "CONFIRMED",
    "IN_TRANSIT",
    "PARTIALLY_DELIVERED",
    "DELIVERED",
  ]);
  expect(ERP_EXPORT_STATUSES).not.toContain("REJECTED");
  expect(ERP_EXPORT_STATUSES).not.toContain("CANCELLED");
});

test("every row carries the full column set and one row per line", () => {
  const { rows, totals } = buildErpExport([order()]);
  expect(rows).toHaveLength(3);
  expect(totals.lines).toBe(3);
  for (const row of rows) {
    for (const column of ERP_EXPORT_COLUMNS) {
      expect(row).toHaveProperty(column);
    }
  }
  expect(rows.map((row) => row["Item SKU"])).toEqual(["LIN-001", "LIN-002", "LIN-003"]);
  expect(rows[0]["Order reference"]).toBe("PO-EG-1042");
  expect(rows[0]["Supplier"]).toBe("Nile Linen Co.");
  expect(rows[0]["Department"]).toBe("Housekeeping");
  expect(rows[0]["Department code"]).toBe("HK");
  expect(rows[0]["Cost code"]).toBe("CC-ROOMS-01");
  expect(rows[0]["Order date"]).toBe("2026-11-30");
});

test("per-line VAT allocates the order VAT exactly, remainder on the last line", () => {
  const { rows, totals } = buildErpExport([order()]);
  const lineVat = rows.map((row) => Number(row["Line VAT"]));
  expect(lineVat).toEqual([4.67, 4.67, 4.66]);
  expect(lineVat.reduce((sum, value) => sum + Math.round(value * 100), 0)).toBe(1400);
  expect(totals.lineVat).toBe(14);
  expect(totals.vat).toBe(14);
});

test("both VAT shapes are present and the totals reconcile", () => {
  const { rows, totals, reconciles } = buildErpExport([order()]);
  expect(rows[0]["Order net"]).toBe(100);
  expect(rows[0]["Order VAT"]).toBe(14);
  expect(rows[0]["Order total"]).toBe(114);
  expect(totals).toEqual({
    orders: 1,
    lines: 3,
    net: 100,
    vat: 14,
    total: 114,
    lineNet: 100,
    lineVat: 14,
  });
  expect(reconciles).toBe(true);
});

test("no supplier fee field appears anywhere in the file", () => {
  const columns = ERP_EXPORT_COLUMNS.join(" ").toLowerCase();
  expect(columns).not.toContain("fee");
  expect(columns).not.toContain("commission");
  const { rows } = buildErpExport([order()]);
  const serialised = JSON.stringify(rows).toLowerCase();
  expect(serialised).not.toContain("feebase");
  expect(serialised).not.toContain("appliedfeerate");
  expect(serialised).not.toContain("feeamount");
});

test("ETA invoice UUID is blank without an invoice and filled from Invoice.etaUuid when one exists", () => {
  const withoutInvoice = buildErpExport([order()]).rows[0];
  expect(withoutInvoice["ETA invoice UUID"]).toBe("");
  expect(withoutInvoice["ETA invoice number"]).toBe("");

  const withInvoice = buildErpExport([
    order({ invoices: [{ etaUuid: "8c1f2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f", invoiceNumber: "INV-2026-0042" }] }),
  ]).rows[0];
  expect(withInvoice["ETA invoice UUID"]).toBe("8c1f2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f");
  expect(withInvoice["ETA invoice number"]).toBe("INV-2026-0042");
});

test("an order with no lines still appears, with the item columns blank", () => {
  const { rows, totals } = buildErpExport([order({ items: [] })]);
  expect(rows).toHaveLength(1);
  expect(rows[0]["Item SKU"]).toBe("");
  expect(rows[0]["Order net"]).toBe(100);
  expect(totals.orders).toBe(1);
  expect(totals.lines).toBe(0);
});

test("allocation handles zero VAT, zero net and a single line", () => {
  expect(allocateVat([3333, 3333, 3334], 1400)).toEqual([467, 467, 466]);
  expect(allocateVat([1000, 2000], 0)).toEqual([0, 0]);
  expect(allocateVat([0, 0], 500)).toEqual([0, 500]);
  expect(allocateVat([], 500)).toEqual([]);
});

test("file name carries the range and the format", () => {
  expect(erpExportFileName("2026-11-01", "2026-11-30", "csv")).toBe(
    "hotelsvendors-orders-2026-11-01-to-2026-11-30.csv",
  );
  expect(erpExportFileName("2026-11-01", "2026-11-30", "xlsx")).toBe(
    "hotelsvendors-orders-2026-11-01-to-2026-11-30.xlsx",
  );
});
