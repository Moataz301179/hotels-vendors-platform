/**
 * The release path, in order:
 *
 *   1. authorise (role limit, approval by a different person, delivery confirmed)
 *   2. derive the idempotency key and freeze the payload
 *   3. WRITE AHEAD: commit the INTENT row before any outbound call
 *   4. claim the release (INTENT -> SUBMITTING, compare-and-set)
 *   5. call the funder with the frozen key
 *   6. record the outcome: SUBMITTED / CONFIRMED / UNKNOWN_OUTCOME / FAILED
 *
 * Step 3 before step 5 is the whole point: a crash between them leaves a row
 * that says "we may have asked", never silence.
 */

import { canonicalJson, hashEventBody } from "./canonical";
import { FunderRejectedError, FunderUncertainError, StaleTransitionError } from "./errors";
import { deriveIdempotencyKey, payloadHash } from "./keys";
import { authoriseRelease, type ReleaseActor, type ReleaseApproval } from "./authorisation";
import type {
  FunderAdapter,
  ReleasePayload,
  ReleaseRecord,
  ReleaseStatus,
  ReleaseStore,
} from "./types";

export type ReleaseDeps = {
  store: ReleaseStore;
  funder: FunderAdapter;
  now?: () => Date;
  newId?: () => string;
};

export type ReleaseInvoiceInput = {
  id: string;
  invoiceNumber: string;
  etaUuid: string;
  amount: number;
  currency: string;
  orderId: string;
  supplierId: string;
  deliveryConfirmedAt: Date | null;
  supplier: ReleasePayload["supplier"];
  hotel: ReleasePayload["hotel"];
};

export type ReleaseInput = {
  actor: ReleaseActor;
  approval: ReleaseApproval | null;
  funder: string;
  invoice: ReleaseInvoiceInput;
};

export type ReleaseOutcome =
  | { ok: true; duplicate: boolean; release: ReleaseRecord }
  | { ok: false; code: string; message: string; release?: ReleaseRecord };

export function buildReleasePayload(invoice: ReleaseInvoiceInput): ReleasePayload {
  return {
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    etaUuid: invoice.etaUuid,
    grossAmount: Number(invoice.amount.toFixed(2)),
    currency: invoice.currency,
    supplier: invoice.supplier,
    hotel: invoice.hotel,
    orderId: invoice.orderId,
    deliveryConfirmedAt: (invoice.deliveryConfirmedAt as Date).toISOString(),
  };
}

export function releaseRecordHash(input: {
  tenantId: string;
  funder: string;
  invoiceId: string;
  amount: number;
  currency: string;
  idempotencyKey: string;
  payloadHash: string;
}): string {
  return hashEventBody(
    {
      tenantId: input.tenantId,
      funder: input.funder,
      invoiceId: input.invoiceId,
      amount: Number(input.amount.toFixed(2)),
      currency: input.currency,
      idempotencyKey: input.idempotencyKey,
      payloadHash: input.payloadHash,
    },
    null
  );
}

export function verifyReleaseRecordHash(record: ReleaseRecord): boolean {
  return (
    releaseRecordHash({
      tenantId: record.tenantId,
      funder: record.funder,
      invoiceId: record.invoiceId,
      amount: record.amount,
      currency: record.currency,
      idempotencyKey: record.idempotencyKey,
      payloadHash: record.payloadHash,
    }) === record.recordHash
  );
}

const CONFIRMED_FUNDER_STATES = new Set(["DISBURSED", "SETTLED", "PAID", "COMPLETED"]);

export async function releaseInvoice(deps: ReleaseDeps, input: ReleaseInput): Promise<ReleaseOutcome> {
  const now = deps.now ?? (() => new Date());
  const at = now();

  const auth = authoriseRelease({
    actor: input.actor,
    approval: input.approval,
    amount: input.invoice.amount,
    currency: input.invoice.currency,
    invoiceId: input.invoice.id,
    deliveryConfirmedAt: input.invoice.deliveryConfirmedAt,
    now: at,
  });
  if (!auth.ok) return { ok: false, code: auth.code, message: auth.message };

  const payload = buildReleasePayload(input.invoice);
  const idempotencyKey = deriveIdempotencyKey({
    tenantId: input.actor.tenantId,
    funder: input.funder,
    invoiceId: input.invoice.id,
  });
  const hash = payloadHash(payload);

  // One key per release: an existing row means this invoice was already released
  // or is mid-flight. Never a second instruction.
  const existing = await deps.store.getByKey(idempotencyKey);
  if (existing) {
    if (existing.payloadHash !== hash) {
      await deps.store.appendEvent({
        releaseId: existing.id,
        type: "KEY_REUSE_REJECTED",
        actor: input.actor.userId,
        at,
        body: { incomingPayloadHash: hash, recordedPayloadHash: existing.payloadHash },
      });
      return {
        ok: false,
        code: "IDEMPOTENCY_KEY_REUSE",
        message: "this invoice already has a release with a different amount or payload",
        release: existing,
      };
    }
    return { ok: true, duplicate: true, release: existing };
  }

  // Step 3: write ahead. Committed before the funder is contacted.
  const intent: ReleaseRecord = {
    id: deps.newId ? deps.newId() : `rel_${idempotencyKey.slice(-12)}`,
    tenantId: input.actor.tenantId,
    funder: input.funder,
    invoiceId: input.invoice.id,
    orderId: input.invoice.orderId,
    supplierId: input.invoice.supplierId,
    amount: payload.grossAmount,
    currency: payload.currency,
    status: "INTENT",
    idempotencyKey,
    payloadHash: hash,
    payloadSnapshot: canonicalJson(payload),
    recordHash: releaseRecordHash({
      tenantId: input.actor.tenantId,
      funder: input.funder,
      invoiceId: input.invoice.id,
      amount: payload.grossAmount,
      currency: payload.currency,
      idempotencyKey,
      payloadHash: hash,
    }),
    attemptCount: 0,
    version: 0,
    nextAttemptAt: null,
    lastError: null,
    funderInstructionId: null,
    funderFundingId: null,
    submittedAt: null,
    confirmedAt: null,
    releasedByUserId: input.actor.userId,
    releasedByRole: input.actor.role,
    approvedByUserId: input.approval?.userId ?? null,
    approvedByRole: input.approval?.role ?? null,
    approvedAt: input.approval?.at ?? null,
    anomaly: null,
    createdAt: at,
    updatedAt: at,
  };

  let record: ReleaseRecord;
  try {
    record = await deps.store.insertIntent(intent);
  } catch (error) {
    // A concurrent request won the write-ahead race. Same key, same release.
    const raced = await deps.store.getByKey(idempotencyKey);
    if (raced) return { ok: true, duplicate: true, release: raced };
    throw error;
  }

  await deps.store.appendEvent({
    releaseId: record.id,
    type: "INTENT_RECORDED",
    actor: input.actor.userId,
    at,
    body: { idempotencyKey, payloadHash: hash, amount: payload.grossAmount, currency: payload.currency },
  });

  return submitRecord(deps, record, payload, input.actor.userId);
}

/**
 * Claim and execute one outbound submission for an already-persisted release.
 * Exported so resume can reuse it after it has checked the funder's own state.
 */
export async function submitRecord(
  deps: ReleaseDeps,
  record: ReleaseRecord,
  payload: ReleasePayload,
  actorId: string
): Promise<ReleaseOutcome> {
  const now = deps.now ?? (() => new Date());

  let claimed: ReleaseRecord;
  try {
    claimed = await deps.store.transition(record.id, record.version, ["INTENT", "UNKNOWN_OUTCOME"], "SUBMITTING", {
      attemptCount: record.attemptCount + 1,
      lastError: null,
      nextAttemptAt: null,
    });
  } catch (error) {
    if (error instanceof StaleTransitionError) {
      const current = await deps.store.getById(record.id);
      return {
        ok: false,
        code: "RELEASE_NOT_CLAIMABLE",
        message: "another worker holds this release",
        release: current ?? record,
      };
    }
    throw error;
  }

  const attemptNo = claimed.attemptCount;
  const startedAt = now();
  await deps.store.appendEvent({
    releaseId: claimed.id,
    type: "SUBMIT_STARTED",
    actor: actorId,
    at: startedAt,
    body: { attemptNo, idempotencyKey: claimed.idempotencyKey },
  });

  try {
    const result = await deps.funder.submit(payload, claimed.idempotencyKey);
    const confirmed = CONFIRMED_FUNDER_STATES.has(result.status.toUpperCase());
    const finishedAt = now();
    const next: ReleaseStatus = confirmed ? "CONFIRMED" : "SUBMITTED";
    const updated = await deps.store.transition(claimed.id, claimed.version, ["SUBMITTING"], next, {
      funderInstructionId: result.instructionId,
      funderFundingId: result.fundingId,
      submittedAt: finishedAt,
      confirmedAt: confirmed ? (result.disbursedAt ?? finishedAt) : null,
      lastError: null,
    });
    await deps.store.addAttempt({
      releaseId: claimed.id,
      attemptNo,
      idempotencyKey: claimed.idempotencyKey,
      startedAt,
      finishedAt,
      outcome: confirmed ? "CONFIRMED" : "SUBMITTED",
      httpStatus: null,
      funderInstructionId: result.instructionId,
      errorClass: null,
      errorMessage: null,
    });
    await deps.store.appendEvent({
      releaseId: claimed.id,
      type: next,
      actor: actorId,
      at: finishedAt,
      body: {
        attemptNo,
        funderInstructionId: result.instructionId,
        funderFundingId: result.fundingId,
        funderStatus: result.status,
      },
    });
    return { ok: true, duplicate: false, release: updated };
  } catch (error) {
    const finishedAt = now();
    const uncertain = error instanceof FunderUncertainError || !(error instanceof FunderRejectedError);
    const next: ReleaseStatus = uncertain ? "UNKNOWN_OUTCOME" : "FAILED";
    const message = error instanceof Error ? error.message : String(error);
    const updated = await deps.store.transition(claimed.id, claimed.version, ["SUBMITTING"], next, {
      lastError: message,
      nextAttemptAt: uncertain ? new Date(finishedAt.getTime() + 60_000) : null,
    });
    await deps.store.addAttempt({
      releaseId: claimed.id,
      attemptNo,
      idempotencyKey: claimed.idempotencyKey,
      startedAt,
      finishedAt,
      outcome: uncertain ? "UNKNOWN" : "REJECTED",
      httpStatus: error instanceof FunderUncertainError || error instanceof FunderRejectedError ? (error.httpStatus ?? null) : null,
      funderInstructionId: null,
      errorClass: error instanceof Error ? error.name : "Error",
      errorMessage: message.slice(0, 500),
    });
    await deps.store.appendEvent({
      releaseId: claimed.id,
      type: uncertain ? "OUTCOME_UNKNOWN" : "FUNDER_REJECTED",
      actor: actorId,
      at: finishedAt,
      body: { attemptNo, errorClass: error instanceof Error ? error.name : "Error", message: message.slice(0, 200) },
    });
    return {
      ok: false,
      code: uncertain ? "OUTCOME_UNKNOWN" : "FUNDER_REJECTED",
      message,
      release: updated,
    };
  }
}
