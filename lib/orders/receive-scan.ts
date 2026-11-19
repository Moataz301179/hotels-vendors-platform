/**
 * Receiving scan: HOVIN scan + weight + probe temp + photo for exceptions.
 * OCR = helper only. If OCR fails (frost/glare/handwriting) → HOLD.
 * Detector = damage/count/pack-type suggestion only, human decides.
 * Temp = probe, not camera.
 *
 * Temp grades:
 *   GREEN: 2–4 °C — accept
 *   YELLOW: 4.1–6.0 °C — HOLD, accept + photo + notify
 *   RED: > 6.0 °C — REJECT, auto claim, photo, audit, human decides Reject vs Partial
 */

import { tempGrade, type ReceiveScanInput, type ReceiveScanResult } from "./types";

/**
 * Perform receiving scan for a delivery item.
 * Returns grade, accept/hold/reject, reasons, attestation.
 */
export function receiveScan(input: ReceiveScanInput): ReceiveScanResult {
  const { probeTemp, damaged, quantity } = input;
  const grade = tempGrade(probeTemp);
  const reasons: string[] = [];

  let accepted = true;
  let hold = false;

  if (grade === "RED") {
    accepted = false;
    reasons.push(`Temp ${probeTemp} °C exceeds 6.0 °C — REJECT`);
  } else if (grade === "YELLOW") {
    hold = true;
    reasons.push(`Temp ${probeTemp} °C in 4.1–6.0 °C — HOLD, accept + photo + notify`);
  } else {
    reasons.push(`Temp ${probeTemp} °C in 2–4 °C — GREEN`);
  }

  if (damaged) {
    reasons.push("Damaged detected — human decides Reject vs Partial");
  }

  if (quantity !== undefined && quantity <= 0) {
    reasons.push("Zero quantity — HOLD");
    hold = true;
    accepted = false;
  }

  if (!input.photo && grade !== "GREEN") {
    reasons.push("Photo required for exception — HOLD");
    hold = true;
  }

  const attestation = `SCAN-${createAttestationId(input.orderId, input.barcode)}`;

  return { grade, accepted, hold, reasons, attestation };
}

function createAttestationId(orderId: string, barcode: string): string {
  const data = `${orderId}:${barcode}:${Date.now()}`;
  const hash = Array.from(new Uint8Array(
    new TextEncoder().encode(data)
  )).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
  return hash;
}

/**
 * Determine if OCR failed due to frost/glare/handwriting.
 * Returns true if the scanner should HOLD for human read + photo.
 */
export function ocrFailed(reason: string | null): boolean {
  if (!reason) return false;
  const failureReasons = ["frost", "glare", "handwriting", "blur", "unreadable"];
  return failureReasons.some((r) => reason.toLowerCase().includes(r));
}

/**
 * Detector suggests damage/count/pack-type, but human decides.
 * Returns recommendation only — never blocks alone.
 */
export function detectorSuggest(damage: boolean, countMismatch: boolean, packTypeMismatch: boolean): string {
  const issues = [];
  if (damage) issues.push("damage");
  if (countMismatch) issues.push("count mismatch");
  if (packTypeMismatch) issues.push("pack type mismatch");
  return issues.length > 0 ? `Detector suggests human review: ${issues.join(", ")}` : "Detector OK";
}