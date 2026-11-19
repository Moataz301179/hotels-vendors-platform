export interface POLineItem {
  id: string;
  orderId: string;
  productId: string;
  sku: string;
  quantity: number;
  unitPrice: number | string | null;
  creditPrice: number | string | null;
  cashPrice: number | string | null;
  bufferRateBps: number;
  size?: string;
  batch?: string;
  expiry?: string;
}

export interface SupplierPackingLine {
  id: string;
  supplierId: string;
  barcode: string;
  size: string | null;
  batch: string | null;
  expiry: string | null;
  quantity: number;
}

export interface ConfirmPackingResult {
  orderId: string;
  correlationId: string;
  packingLines: SupplierPackingLine[];
  validated: boolean;
  blocked: boolean;
  matchResults: Array<{ matched: boolean; reason: string; barcode: string }>;
}

export interface ReceiveScanInput {
  orderId: string;
  barcode: string;
  weight: number;
  probeTemp: number;
  photo?: string;
  damaged?: boolean;
  quantity?: number;
}

export type TempGrade = "GREEN" | "YELLOW" | "RED";

export interface ReceiveScanResult {
  grade: TempGrade;
  accepted: boolean;
  hold: boolean;
  reasons: string[];
  attestation: string;
}

export function tempGrade(probeTemp: number): TempGrade {
  if (probeTemp >= 2 && probeTemp <= 4) return "GREEN";
  if (probeTemp > 4 && probeTemp <= 6) return "YELLOW";
  if (probeTemp > 6) return "RED";
  if (probeTemp < 2) return "RED"; // Below 2°C is also out of range
  return "RED";
}