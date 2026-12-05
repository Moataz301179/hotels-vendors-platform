import ExcelJS from "exceljs";
import Papa from "papaparse";
import { ERP_EXPORT_COLUMNS, type ErpExportRow } from "./order-export";

/**
 * File serialisation for the ERP export, kept out of the route so the exact
 * bytes a hotel downloads can be produced and inspected in a test.
 */

export const ERP_EXPORT_MONEY_COLUMNS = new Set<string>([
  "Unit price",
  "Line net",
  "Line VAT",
  "Order net",
  "Order VAT",
  "Order total",
  "Shipping",
]);

/** CSV with a UTF-8 BOM so Excel opens it in the right encoding first time. */
export function toCsv(rows: ErpExportRow[]): string {
  const csv = Papa.unparse({
    fields: [...ERP_EXPORT_COLUMNS],
    data: rows.map((row) => ERP_EXPORT_COLUMNS.map((column) => row[column])),
  });
  return `\uFEFF${csv}`;
}

/** XLSX with a frozen bold header row and money cells formatted as numbers. */
export async function toXlsxBuffer(rows: ErpExportRow[]): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Approved orders");
  sheet.columns = ERP_EXPORT_COLUMNS.map((column) => ({
    header: column,
    key: column,
    width: Math.max(14, Math.min(40, column.length + 6)),
  }));
  for (const row of rows) sheet.addRow(row);
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  ERP_EXPORT_COLUMNS.forEach((column, index) => {
    if (ERP_EXPORT_MONEY_COLUMNS.has(column)) sheet.getColumn(index + 1).numFmt = "#,##0.00";
    if (column === "Quantity") sheet.getColumn(index + 1).numFmt = "0";
  });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as ArrayBuffer);
}
