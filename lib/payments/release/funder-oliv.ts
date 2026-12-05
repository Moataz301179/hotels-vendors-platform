/**
 * Oliv Finance as the release funder.
 *
 * Error classification matters more than the happy path here: an unknown
 * outcome must never look like a rejection, and a rejection must never look
 * like an unknown outcome, because resume behaves differently for each.
 */

import { olivFinanceAdapter } from "@/lib/payments/oliv";
import { FunderRejectedError, FunderUncertainError } from "./errors";
import type { FunderAdapter, FunderSubmitResult, ReleasePayload } from "./types";

function statusFromMessage(message: string): number | undefined {
  const match = /failed: (\d{3})/.exec(message);
  return match ? Number(match[1]) : undefined;
}

function classify(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  const status = statusFromMessage(message);
  if (status !== undefined && status >= 400 && status < 500) {
    throw new FunderRejectedError(message, status);
  }
  throw new FunderUncertainError(message, status);
}

export const olivReleaseFunder: FunderAdapter = {
  async submit(payload: ReleasePayload, idempotencyKey: string): Promise<FunderSubmitResult> {
    try {
      const result = await olivFinanceAdapter.submitInstruction(payload, { idempotencyKey });
      return {
        instructionId: result.instructionId,
        fundingId: result.partnerFundingId,
        status: "PENDING",
      };
    } catch (error) {
      if (error instanceof FunderRejectedError || error instanceof FunderUncertainError) throw error;
      classify(error);
    }
  },

  async findByInvoice(input: { invoiceId: string; idempotencyKey: string }): Promise<FunderSubmitResult | null> {
    try {
      const found = await olivFinanceAdapter.findInstructionByInvoice(input);
      if (!found) return null;
      return {
        instructionId: found.instructionId,
        fundingId: found.fundingId,
        status: found.status,
        disbursedAt: found.disbursedAt,
      };
    } catch (error) {
      if (error instanceof FunderRejectedError || error instanceof FunderUncertainError) throw error;
      classify(error);
    }
  },
};
