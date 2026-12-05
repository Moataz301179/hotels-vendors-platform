/**
 * ERP export file serialisation — unit tests.
 *
 * These open the bytes a hotel would download: the CSV is parsed back and the
 * XLSX is loaded into a workbook, so a file that Excel would choke on fails
 * here rather than in Mozi's accounting team's inbox.
 */
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { ERP_EXPORT_COLUMNS, buildErpExport, type ErpExportOrder } from "@/lib/erp/order-export";
import { ERP_EXPORT_MONEY_COLUMNS, toCsv, toXlsxBuffer } from "@/lib/erp/order-export-file";

const fixture = (): ErpExportOrder[] => [
  {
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
    invoices: [{ etaUuid: "8c1f2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f", invoiceNumber: "INV-2026-0042" }],
    items: [
      { quantity: 2, unitPrice: "50.00", total: "100.00", product: { name: "Bath towel", sku: "LIN-001", unitOfMeasure: "piece" } },
    ],
  },
];

test("CSV opens with a BOM, carries every column and parses back to the rows", () => {
  const { rows } = buildErpExport(fixture());
  const csv = toCsv(rows);
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  const parsed = Papa.parse<string[]>(csv.replace(/^\uFEFF/, ""), { skipEmptyLines: true });
  expect(parsed.errors).toEqual([]);
  expect(parsed.data[0]).toEqual([...ERP_EXPORT_COLUMNS]);
  expect(parsed.data).toHaveLength(2);
  const record = parsed.data[1];
  const value = (column: string) => record[ERP_EXPORT_COLUMNS.indexOf(column as never)];
  expect(value("Order reference")).toBe("PO-EG-1042");
  expect(value("Supplier")).toBe("Nile Linen Co.");
  expect(value("Cost code")).toBe("CC-ROOMS-01");
  expect(value("Department")).toBe("Housekeeping");
  expect(value("Line net")).toBe("100");
  expect(value("Line VAT")).toBe("14");
  expect(value("ETA invoice UUID")).toBe("8c1f2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f");
});

test("XLSX loads as a workbook with the right sheet, headers, numbers and money formats", async () => {
  const { rows } = buildErpExport(fixture());
  const buffer = await toXlsxBuffer(rows);
  expect(buffer.byteLength).toBeGreaterThan(1000);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(buffer) as unknown as ArrayBuffer);
  const sheet = workbook.getWorksheet("Approved orders");
  expect(sheet).toBeDefined();
  if (!sheet) throw new Error("sheet missing");

  expect(sheet.rowCount).toBe(2);
  expect(sheet.getRow(1).values).toEqual([undefined, ...ERP_EXPORT_COLUMNS]);
  expect(sheet.getRow(1).font?.bold).toBe(true);

  const header = sheet.getRow(1).values as Array<string | undefined>;
  const columnIndex = (name: string) => header.indexOf(name);
  const first = sheet.getRow(2);
  expect(first.getCell(columnIndex("Order reference")).value).toBe("PO-EG-1042");
  expect(first.getCell(columnIndex("Quantity")).value).toBe(2);
  expect(first.getCell(columnIndex("Unit price")).value).toBe(50);
  expect(first.getCell(columnIndex("Order VAT")).value).toBe(14);

  for (const column of ERP_EXPORT_MONEY_COLUMNS) {
    const index = columnIndex(column);
    expect(index).toBeGreaterThan(0);
    expect(sheet.getColumn(index).numFmt).toBe("#,##0.00");
  }
});
