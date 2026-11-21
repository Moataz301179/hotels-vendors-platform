/**
 * Procurement + Budgetary — PO Journey (M2): transition table + history writer.
 */
import { prisma } from "@/lib/prisma";
import type { PoJourneyState, PurchaseOrder, PurchaseOrderHistory } from "@prisma/client";

export type PoTransition = {
  from: PoJourneyState;
  to: PoJourneyState;
  effects: Array<"PO_SUBMITTED" | "PO_APPROVED" | "PO_CONFIRMED" | "PO_IN_TRANSIT" | "PO_RECEIVED" | "PO_CLOSED">;
};

export const PO_TRANSITIONS: PoTransition[] = [
  { from: "DRAFT", to: "SUBMITTED", effects: ["PO_SUBMITTED"] },
  { from: "SUBMITTED", to: "APPROVAL_PENDING", effects: ["PO_APPROVED"] },
  { from: "APPROVAL_PENDING", to: "APPROVED", effects: ["PO_APPROVED"] },
  { from: "APPROVED", to: "CONFIRMED", effects: ["PO_CONFIRMED"] },
  { from: "CONFIRMED", to: "IN_TRANSIT", effects: ["PO_IN_TRANSIT"] },
  { from: "IN_TRANSIT", to: "RECEIVED", effects: ["PO_RECEIVED"] },
  { from: "RECEIVED", to: "SETTLED", effects: ["PO_CLOSED"] },
  { from: "APPROVAL_PENDING", to: "REJECTED", effects: ["PO_CLOSED"] },
  { from: "APPROVED", to: "REJECTED", effects: ["PO_CLOSED"] },
  { from: "CONFIRMED", to: "REJECTED", effects: ["PO_CLOSED"] },
  { from: "IN_TRANSIT", to: "REJECTED", effects: ["PO_CLOSED"] },
  { from: "RECEIVED", to: "DISPUTE", effects: [] },
  { from: "DISPUTE", to: "CLOSED", effects: ["PO_CLOSED"] },
];

export function findPoTransition(from: PoJourneyState, to: PoJourneyState): PoTransition | undefined {
  return PO_TRANSITIONS.find((t) => t.from === from && t.to === to);
}

export function nextPoTransitions(from: PoJourneyState): PoTransition[] {
  return PO_TRANSITIONS.filter((t) => t.from === from);
}

/** M2-G2: every PoJourneyState transition writes ≥1 PurchaseOrderHistory entry (§1.1 F5). */
export async function writePoHistory(
  po: PurchaseOrder,
  action: string,
  opts: { previousState: PoJourneyState | null; newState: PoJourneyState | null; actorName: string; text?: string },
): Promise<PurchaseOrderHistory | null> {
  const entry = await prisma.purchaseOrderHistory.create({
    data: {
      purchaseOrderId: po.id,
      action,
      previousState: opts.previousState,
      newState: opts.newState,
      approverName: opts.actorName,
      text: opts.text ?? null,
      quotedAmounts: po.totalAmount != null ? { unit: String(po.totalAmount) } : null,
    },
  });
  return entry;
}
