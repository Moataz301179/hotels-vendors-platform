/**
 * Domain types for the payment release path.
 *
 * A release is HV's instruction to the funder to pay a supplier against a
 * delivered invoice. HV never holds or moves the money: the record here is the
 * platform's own evidence of what it asked for, what came back, and what the
 * funder's statement later showed.
 */

export type ReleaseStatus =
  | "INTENT"
  | "SUBMITTING"
  | "UNKNOWN_OUTCOME"
  | "SUBMITTED"
  | "CONFIRMED"
  | "FAILED"
  | "VOID";

export type ReleaseAnomaly =
  | "EXECUTED_NOT_RECORDED"
  | "RECORDED_NOT_EXECUTED"
  | "AMOUNT_MISMATCH"
  | "DOUBLE_RELEASE"
  | "DUPLICATE_STATEMENT_ROW";

export type ReleaseRecord = {
  id: string;
  tenantId: string;
  funder: string;
  invoiceId: string;
  orderId: string | null;
  supplierId: string | null;
  amount: number;
  currency: string;
  status: ReleaseStatus;
  idempotencyKey: string;
  payloadHash: string;
  payloadSnapshot: string;
  recordHash: string;
  attemptCount: number;
  version: number;
  nextAttemptAt: Date | null;
  lastError: string | null;
  funderInstructionId: string | null;
  funderFundingId: string | null;
  submittedAt: Date | null;
  confirmedAt: Date | null;
  releasedByUserId: string | null;
  releasedByRole: string | null;
  approvedByUserId: string | null;
  approvedByRole: string | null;
  approvedAt: Date | null;
  anomaly: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ReleaseAttempt = {
  releaseId: string;
  attemptNo: number;
  idempotencyKey: string;
  startedAt: Date;
  finishedAt: Date | null;
  outcome: string;
  httpStatus: number | null;
  funderInstructionId: string | null;
  errorClass: string | null;
  errorMessage: string | null;
};

export type ReleaseEvent = {
  releaseId: string;
  seq: number;
  type: string;
  prevHash: string | null;
  hash: string;
  at: Date;
  actor: string | null;
  detail: string | null;
  body: Record<string, unknown>;
};

export type FunderEventRecord = {
  funder: string;
  eventId: string;
  eventType: string;
  payloadHash: string;
  receivedAt: Date;
  processedAt: Date | null;
  outcome: string | null;
};

/** What HV sends the funder. Frozen into payloadSnapshot before the first call. */
export type ReleasePayload = {
  invoiceId: string;
  invoiceNumber: string;
  etaUuid: string;
  grossAmount: number;
  currency: string;
  supplier: { name: string; taxId: string; bankAccount: string; bankName: string };
  hotel: { name: string; taxId: string };
  orderId: string;
  deliveryConfirmedAt: string;
};

export type FunderSubmitResult = {
  instructionId: string;
  fundingId: string;
  status: string;
  disbursedAt?: Date;
};

export interface FunderAdapter {
  /** Must send the idempotency key and the funder must deduplicate on it. */
  submit(payload: ReleasePayload, idempotencyKey: string): Promise<FunderSubmitResult>;
  /** Authoritative read: does the funder already hold an instruction for this key/invoice? */
  findByInvoice(input: { invoiceId: string; idempotencyKey: string }): Promise<FunderSubmitResult | null>;
}

export type TransitionPatch = Partial<Omit<ReleaseRecord, "id" | "version">>;

export interface ReleaseStore {
  insertIntent(record: ReleaseRecord): Promise<ReleaseRecord>;
  getById(id: string): Promise<ReleaseRecord | null>;
  getByKey(idempotencyKey: string): Promise<ReleaseRecord | null>;
  getByFunderInstructionId(funder: string, funderInstructionId: string): Promise<ReleaseRecord | null>;
  transition(
    id: string,
    expectedVersion: number,
    expected: ReleaseStatus[],
    next: ReleaseStatus,
    patch: TransitionPatch
  ): Promise<ReleaseRecord>;
  update(id: string, expectedVersion: number, patch: TransitionPatch): Promise<ReleaseRecord>;
  addAttempt(attempt: ReleaseAttempt): Promise<void>;
  listAttempts(releaseId: string): Promise<ReleaseAttempt[]>;
  appendEvent(input: {
    releaseId: string;
    type: string;
    actor?: string | null;
    detail?: string | null;
    body?: Record<string, unknown>;
    at?: Date;
  }): Promise<ReleaseEvent>;
  listEvents(releaseId: string): Promise<ReleaseEvent[]>;
  listByStatus(statuses: ReleaseStatus[], limit?: number): Promise<ReleaseRecord[]>;
  listForFunder(funder: string, limit?: number): Promise<ReleaseRecord[]>;
  hasFunderEvent(funder: string, eventId: string): Promise<boolean>;
  addFunderEvent(record: FunderEventRecord): Promise<void>;
}
