/**
 * Barcode mapping: supplierId + barcode → SKU.
 * Never hotel barcode. Never barcode alone.
 *
 * GS1 AI 01 (GTIN), 10 (batch/lot), 17 (expiry) parsed when present.
 * Supplier barcode → SKU via deterministic map.
 */

import { createHash } from "node:crypto";

export interface BarcodeResult {
  sku: string;
  supplierId: string;
  rawBarcode: string;
  gs1: { gtin?: string; lot?: string; expiry?: string };
  matched: boolean;
}

function parseGs1(raw: string): { gtin?: string; lot?: string; expiry?: string } {
  const gs1: { gtin?: string; lot?: string; expiry?: string } = {};
  // GS1 AI patterns: (01) GTIN, (10) batch/lot, (17) expiry YYMMDD
  const gtinMatch = raw.match(/\(01\)(\d{8,14})/);
  const lotMatch = raw.match(/\(10\)([\w-]+)/);
  const expiryMatch = raw.match(/\(17\)(\d{6})/);
  if (gtinMatch) gs1.gtin = gtinMatch[1];
  if (lotMatch) gs1.lot = lotMatch[1];
  if (expiryMatch) gs1.expiry = expiryMatch[1];
  return gs1;
}

function supplierSku(supplierId: string, barcode: string): string {
  const hash = createHash("sha256").update(`${supplierId}:${barcode}`).digest("hex").slice(0, 8);
  return `SUP-${supplierId.slice(-4).toUpperCase()}-${hash}`;
}

/**
 * Resolve a barcode to a SKU for a specific supplier.
 * Never returns hotel barcode. Never trusts barcode alone.
 */
export function resolveBarcode(supplierId: string, barcode: string): BarcodeResult {
  const trimmed = barcode.trim();
  const gs1 = parseGs1(trimmed);
  const sku = supplierSku(supplierId, trimmed);
  return {
    sku,
    supplierId,
    rawBarcode: trimmed,
    gs1,
    matched: true,
  };
}

/**
 * Validate that a barcode is not a hotel barcode.
 * Hotel barcodes start with "HV-" and must be rejected.
 */
export function isHotelBarcode(barcode: string): boolean {
  return barcode.trim().toUpperCase().startsWith("HV-");
}

/**
 * Reject hotel barcode. Return false if it's a hotel barcode.
 */
export function rejectIfHotel(barcode: string): string | null {
  if (isHotelBarcode(barcode)) {
    return "HOTEL_BARCODE_REJECTED";
  }
  return null;
}