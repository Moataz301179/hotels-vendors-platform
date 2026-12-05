/**
 * Resume after a crash.
 *
 * The rule: ask the funder what actually happened before doing anything. A row
 * in UNKNOWN_OUTCOME or SUBMITTING means HV may have sent an instruction; the
 * funder's answer decides whether we adopt an existing instruction or re-send
 * with the SAME idempotency key.
 */

import { StaleTransitionError } from "./errors";
import { submitRecord, type ReleaseDeps } from "./service";
import type { ReleasePayload, ReleaseRecord } from "./types";

export type ResumeOutcome =
  | { ok: true; action: "ALREADY_SETTLED" | "ADOPTED_FUNDER_STATE" | "RESENT"; release: ReleaseRecord }
  | { ok: false; code: string; message: string; release?: ReleaseRecord };

const CLOSED: ReleaseRecord["status"][] = ["FAILED", "VOID"];

export async function resumeRelease(
  deps: ReleaseDeps,
  input: { releaseId: string; actorId: string }
): Promise<ResumeOutcome> {
  const now = deps.now ?? (() => new Date());
  const record = await deps.store.getById(input.releaseId);
  if (!record) return { ok: false, code: "RELEASE_NOT_FOUND", message: "no such release" };
  if (record.status === "SUBMITTED" || record.status === "CONFIRMED") {
    return { ok: true, action: "ALREADY_SETTLED", release: record };
  }
  if (CLOSED.includes(record.status)) {
    return { ok: false, code: "RELEASE_CLOSED", message: `release is ${record.status}`, release: record };
  }

  const payload = JSON.parse(record.payloadSnapshot) as ReleasePayload;

  // Authoritative read before any retry.
  let funderState: Awaited<ReturnType<ReleaseDeps["funder"]["findByInvoice"]>> = null;
  let readError: string | null = null;
  try {
    funderState = await deps.funder.findByInvoice({
      invoiceId: record.invoiceId,
      idempotencyKey: record.idempotencyKey,
    });
  } catch (error) {
    readError = error instanceof Error ? error.message : String(error);
  }

  if (funderState) {
    const confirmed = ["DISBURSED", "SETTLED", "PAID", "COMPLETED"].includes(funderState.status.toUpperCase());
    try {
      const adopted = await deps.store.transition(
        record.id,
        record.version,
        ["INTENT", "SUBMITTING", "UNKNOWN_OUTCOME"],
        confirmed ? "CONFIRMED" : "SUBMITTED",
        {
          funderInstructionId: funderState.instructionId,
          funderFundingId: funderState.fundingId,
          submittedAt: record.submittedAt ?? now(),
          confirmedAt: confirmed ? (funderState.disbursedAt ?? now()) : null,
          lastError: null,
          nextAttemptAt: null,
        }
      );
      await deps.store.appendEvent({
        releaseId: record.id,
        type: "RESUME_ADOPTED_FUNDER_STATE",
        actor: input.actorId,
        at: now(),
        body: { funderInstructionId: funderState.instructionId, funderStatus: funderState.status },
      });
      return { ok: true, action: "ADOPTED_FUNDER_STATE", release: adopted };
    } catch (error) {
      if (error instanceof StaleTransitionError) {
        const current = await deps.store.getById(record.id);
        return { ok: true, action: "ALREADY_SETTLED", release: current ?? record };
      }
      throw error;
    }
  }

  await deps.store.appendEvent({
    releaseId: record.id,
    type: "RESUME_NO_FUNDER_STATE",
    actor: input.actorId,
    at: now(),
    body: { readError },
  });

  // The funder holds nothing for this key: re-send the frozen payload with the
  // same key, so a duplicate can only ever be deduplicated, never doubled.
  const outcome = await submitRecord(deps, record, payload, input.actorId);
  if (!outcome.ok) return { ok: false, code: outcome.code, message: outcome.message, release: outcome.release };
  return { ok: true, action: "RESENT", release: outcome.release };
}
