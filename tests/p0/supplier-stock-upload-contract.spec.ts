import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { STOCK_MAX_ROWS, STOCK_TEMPLATE_HEADERS, validateStockRows } from "@/components/v2/supplier-stock-client";

const source = readFileSync(resolve(process.cwd(), "components/v2/supplier-stock-client.tsx"), "utf8");

const good = { sku: "A1", supplierSku: "S-A1", quantity: "12", unitOfMeasure: "box", location: "Cairo WH" };

describe("supplier stock upload contract (matches POST /api/v2/supplier/stock)", () => {
  it("template headers are exactly the endpoint fields", () => {
    expect([...STOCK_TEMPLATE_HEADERS]).toEqual(["sku", "supplierSku", "quantity", "unitOfMeasure", "location", "barcode", "gtin", "unspsc", "description", "images", "remarks"]);
  });

  it("accepts a valid row and maps header aliases, with optional fields only when present", () => {
    const { valid, errors } = validateStockRows([{ SKU: "A1", "Supplier SKU": "S-A1", Qty: "12", UOM: "box", Warehouse: "Cairo WH", Barcode: "6221" }]);
    expect(errors).toEqual([]);
    expect(valid[0].item).toEqual({ sku: "A1", supplierSku: "S-A1", quantity: 12, unitOfMeasure: "box", location: "Cairo WH", barcode: "6221" });
  });

  it("rejects rows the endpoint would reject, with the sheet row number", () => {
    const { valid, errors } = validateStockRows([
      good,
      { ...good, quantity: "-1" },
      { ...good, quantity: "2.5" },
      { ...good, quantity: "" },
      { ...good, location: "" },
      { ...good, supplierSku: "" },
      { ...good, gtin: "123456789012345" },
    ]);
    expect(valid).toHaveLength(1);
    expect(errors.map((e) => e.split(":")[0])).toEqual(["Row 3", "Row 4", "Row 5", "Row 6", "Row 7", "Row 8"]);
  });

  it("allows quantity 0, ignores blank rows, and enforces the 1000-row limit", () => {
    expect(validateStockRows([{ ...good, quantity: "0" }, {}]).valid).toHaveLength(1);
    const many = Array.from({ length: STOCK_MAX_ROWS + 1 }, () => good);
    const r = validateStockRows(many);
    expect(r.tooMany).toBe(true);
    expect(r.valid).toHaveLength(0);
  });

  it("reports an empty sheet instead of silently succeeding", () => {
    expect(validateStockRows([]).errors[0]).toMatch(/No stock rows/);
  });

  it("saves only through the real endpoint, after preview, once, without the dead photo route or credit/cash fields", () => {
    expect(source).toContain("/api/v2/supplier/stock'");
    expect(source).not.toContain("photo-map");
    expect(source).not.toMatch(/creditPrice|cashPrice|bufferBps/);
    expect(source).toContain("disabled={rows.length === 0 || saving || !!saved}");
    expect(source).toMatch(/source: isCsv \? 'CSV' : 'EXCEL'/);
    expect(source).toContain("Before uploading this file again, check your saved stock");
    expect(source).not.toMatch(/Nothing was saved|would be added again|saved once|cannot be saved twice|will not save the same file/);
  });

  it("reads saved stock from GET, refreshes after save outcomes and never shows a failed read as empty", () => {
    expect(source).toContain("fetch('/api/v2/supplier/stock', { cache: 'no-store' })");
    expect(source).toContain("Array.isArray(data.inventory)");
    expect(source.match(/void loadSavedStock\(\)/g)!.length).toBeGreaterThanOrEqual(5);
    expect(source).toContain("This does not mean the list is empty.");
    expect(source).toContain("No saved stock found on this account.");
  });

  it("shows the private note only when the server says PRIVATE and makes no publication promise", () => {
    expect(source).toContain("data.visibility === 'PRIVATE'");
    expect(source).toContain("savedStock.phase === 'ready' && savedStock.priv");
    expect(source).toContain("does not publish it to buyers or to the catalogue");
    expect(source).not.toMatch(/now live|visible to buyers|published to buyers\./i);
  });
});
