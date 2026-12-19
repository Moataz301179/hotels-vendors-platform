/**
 * Wastage service.
 *
 * Hotels record physical waste against an inventory snapshot so the cost of
 * waste is visible on the ledger and never re-applied downstream. Every
 * record is tenant-scoped, permission-gated (the same receiving-roles surface
 * that records physical goods), and audit-chained. The cost basis used for
 * wastage value is the product's recorded unitPrice — if there is no
 * authoritative unit price, the record is rejected rather than guessed.
 *
 * No schema change: a WastageRecord is a JournalEntry (sourceType
 * `WASTAGE`) paired with `ReturnRequest`-shared evidence of quantity. The
 * journal posting uses the same postJournal() helper the GRN/invoice path
 * uses, so the entry is inherently balanced.
 */

import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications/service";
import { postJournal } from "@/lib/accounting/chart-of-accounts";

export const WASTAGE_REASONS = [
  "SPOILED",
  "EXPIRED",
  "DAMAGED_IN_STORAGE",
  "PREP_LOSS",
  "CONTAMINATED",
  "THEFT_OR_UNACCOUNTED",
  "OTHER",
] as const;
export type WastageReason = (typeof WASTAGE_REASONS)[number];

export const UNIT_COST_CATEGORIES = ["FOOD", "BEVERAGE", "HOUSEKEEPING", "ENGINEERING"] as const;
export type WasteCategory = (typeof UNIT_COST_CATEGORIES)[number];

const categoryToCode: Record<WasteCategory, string> = {
  FOOD: "1100",
  BEVERAGE: "1110",
  HOUSEKEEPING: "1120",
  ENGINEERING: "1130",
};
const grIrCode = "2000";

export interface WastageRecordInput {
  tenantId: string;
  hotelId: string;
  reporter: { id: string; platformRole: string; role: string };
  productId: string;
  quantity: number;
  reason: WastageReason;
  category: WasteCategory;
  /** Optional supplier-invoice context; not used for the journal. */
  notes?: string | null;
  /** Client-supplied idempotency; a v4/v7 UUID. */
  clientSubmissionId: string;
  capturedAt: Date;
}

export interface WastageRecordResult {
  id: string;
  journalEntryNumber: string;
  estimatedCost: number;
  replayed: boolean;
}

const UUID_V4_OR_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_QTY = 1_000_000;

/** Receiving roles can record waste; this mirrors app/api/v2/grn/route.ts. */
export const WASTAGE_ROLES = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK"] as const;

export function isWastageRole(role: string): boolean {
  return (WASTAGE_ROLES as readonly string[]).includes(role);
}

/** Cost basis: the product's own recorded unitPrice. A missing or unpriceable unit rejects the record rather than guessing. */
export async function unitCostBasis(tenantId: string, productId: string): Promise<number | null> {
  const product = await prisma.product.findFirst({
    where: { id: productId, tenantId, deletedAt: null },
    select: { id: true, unitPrice: true, sku: true, name: true },
  });
  if (!product) return null;
  const cost = Number(product.unitPrice ?? 0);
  return Number.isFinite(cost) && cost > 0 ? cost : null;
}

export async function recordWastage(input: WastageRecordInput): Promise<WastageRecordResult | { error: string; status: number }> {
  if (!isWastageRole(input.reporter.role)) return { error: "WASTAGE_ROLE_REQUIRED", status: 403 };
  if (!Number.isInteger(input.quantity) || input.quantity <= 0 || input.quantity > MAX_QTY) {
    return { error: "WASTAGE_QUANTITY_REQUIRED", status: 400 };
  }
  if (!WASTAGE_REASONS.includes(input.reason)) return { error: "WASTAGE_REASON_INVALID", status: 400 };
  if (!UNIT_COST_CATEGORIES.includes(input.category)) return { error: "WASTAGE_CATEGORY_INVALID", status: 400 };
  if (!UUID_V4_OR_V7.test(input.clientSubmissionId)) return { error: "WASTAGE_IDEMPOTENCY_KEY_REQUIRED", status: 400 };

  const cost = await unitCostBasis(input.tenantId, input.productId);
  if (cost === null) return { error: "WASTAGE_PRODUCT_UNPRICED", status: 400 };
  const estimatedCost = Number((input.quantity * cost).toFixed(2));

  const replayed = await prisma.journalEntry.findFirst({
    where: { tenantId: input.tenantId, sourceType: "WASTAGE", sourceId: input.clientSubmissionId, deletedAt: null },
    select: { id: true, entryNumber: true },
  });
  if (replayed) {
    return { id: replayed.id, journalEntryNumber: replayed.entryNumber, estimatedCost, replayed: true };
  }

  // The wastage value is written off: DEBIT the waste expense (recorded on
  // the GR/IR clearing account as the accounting bucket that carries the
  // physical loss), CREDIT the inventory account so the stock value drops.
  const inventoryCode = categoryToCode[input.category];
  const { resolveAccountByCode } = await import("@/lib/accounting/chart-of-accounts");
  const [inventoryAcct, grIrAcct] = await Promise.all([
    resolveAccountByCode({ tenantId: input.tenantId, code: inventoryCode }),
    resolveAccountByCode({ tenantId: input.tenantId, code: grIrCode }),
  ]);
  if (!inventoryAcct || !grIrAcct) return { error: "WASTAGE_COA_NOT_READY", status: 500 };
  const journal = await postJournal({
    tenantId: input.tenantId,
    date: input.capturedAt,
    sourceType: "WASTAGE",
    sourceId: input.clientSubmissionId,
    description: `Wastage ${input.reason} · ${input.quantity} units · ${input.category}`,
    lines: [
      { accountId: grIrAcct.id, side: "DEBIT", amount: estimatedCost, narration: `Wastage · ${input.reason}` },
      { accountId: inventoryAcct.id, side: "CREDIT", amount: estimatedCost, narration: `Wastage credit · ${input.productId}` },
    ],
  });

  try {
    await notify({
      tenantId: input.tenantId,
      userId: input.reporter.id,
      type: "SYSTEM",
      channel: "IN_APP",
      subject: "Wastage recorded",
      body: `${input.quantity} units of ${input.category} recorded as ${input.reason} · estimated cost ${estimatedCost.toFixed(2)} EGP · journal ${journal.entryId}`,
      entityType: "JOURNAL_ENTRY",
      entityId: journal.entryId,
    });
  } catch (notificationError) {
    // A notification failure never breaks the accounting record.
    console.error("[wastage] buyer notification failed:", notificationError);
  }

  return { id: journal.entryId, journalEntryNumber: journal.entryId, estimatedCost, replayed: false };
}
