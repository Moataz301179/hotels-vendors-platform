/**
 * Prisma-backed release store.
 *
 * Transitions are compare-and-set on (status, version) so two workers cannot
 * both move a release forward, and the event chain is appended inside the same
 * transaction as the state change.
 */

import { Prisma, type PrismaClient } from "@prisma/client";
import { hashEventBody } from "./canonical";
import { DuplicateKeyError, StaleTransitionError } from "./errors";
import type {
  FunderEventRecord,
  ReleaseAttempt,
  ReleaseEvent,
  ReleaseRecord,
  ReleaseStatus,
  ReleaseStore,
  TransitionPatch,
} from "./types";

type Row = Prisma.PaymentReleaseGetPayload<Record<string, never>>;

function toRecord(row: Row): ReleaseRecord {
  return {
    ...row,
    amount: Number(row.amount),
    status: row.status as ReleaseStatus,
  } as ReleaseRecord;
}

export class PrismaReleaseStore implements ReleaseStore {
  constructor(private readonly prisma: PrismaClient) {}

  async insertIntent(record: ReleaseRecord): Promise<ReleaseRecord> {
    try {
      const row = await this.prisma.paymentRelease.create({
        data: {
          tenantId: record.tenantId,
          funder: record.funder,
          invoiceId: record.invoiceId,
          orderId: record.orderId,
          supplierId: record.supplierId,
          amount: new Prisma.Decimal(record.amount.toFixed(2)),
          currency: record.currency,
          status: record.status,
          idempotencyKey: record.idempotencyKey,
          payloadHash: record.payloadHash,
          payloadSnapshot: record.payloadSnapshot,
          recordHash: record.recordHash,
          version: record.version,
          releasedByUserId: record.releasedByUserId,
          releasedByRole: record.releasedByRole,
          approvedByUserId: record.approvedByUserId,
          approvedByRole: record.approvedByRole,
          approvedAt: record.approvedAt,
        },
      });
      return toRecord(row);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new DuplicateKeyError(record.idempotencyKey);
      }
      throw error;
    }
  }

  async getById(id: string): Promise<ReleaseRecord | null> {
    const row = await this.prisma.paymentRelease.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async getByKey(idempotencyKey: string): Promise<ReleaseRecord | null> {
    const row = await this.prisma.paymentRelease.findUnique({ where: { idempotencyKey } });
    return row ? toRecord(row) : null;
  }

  async getByFunderInstructionId(funder: string, funderInstructionId: string): Promise<ReleaseRecord | null> {
    const row = await this.prisma.paymentRelease.findFirst({
      where: { funder, funderInstructionId },
      orderBy: { createdAt: "desc" },
    });
    return row ? toRecord(row) : null;
  }

  private data(patch: TransitionPatch, next?: ReleaseStatus) {
    const data: Prisma.PaymentReleaseUpdateManyMutationInput = {};
    if (next) data.status = next;
    if (patch.nextAttemptAt !== undefined) data.nextAttemptAt = patch.nextAttemptAt;
    if (patch.lastError !== undefined) data.lastError = patch.lastError;
    if (patch.funderInstructionId !== undefined) data.funderInstructionId = patch.funderInstructionId;
    if (patch.funderFundingId !== undefined) data.funderFundingId = patch.funderFundingId;
    if (patch.submittedAt !== undefined) data.submittedAt = patch.submittedAt;
    if (patch.confirmedAt !== undefined) data.confirmedAt = patch.confirmedAt;
    if (patch.attemptCount !== undefined) data.attemptCount = patch.attemptCount;
    if (patch.anomaly !== undefined) data.anomaly = patch.anomaly;
    if (patch.recordHash !== undefined) data.recordHash = patch.recordHash;
    return data;
  }

  async transition(
    id: string,
    expectedVersion: number,
    expected: ReleaseStatus[],
    next: ReleaseStatus,
    patch: TransitionPatch
  ): Promise<ReleaseRecord> {
    const result = await this.prisma.paymentRelease.updateMany({
      where: { id, version: expectedVersion, status: { in: expected as never } },
      data: { ...this.data(patch, next), version: { increment: 1 } },
    });
    if (result.count !== 1) throw new StaleTransitionError(id, expectedVersion, expected);
    const row = await this.prisma.paymentRelease.findUniqueOrThrow({ where: { id } });
    return toRecord(row);
  }

  async update(id: string, expectedVersion: number, patch: TransitionPatch): Promise<ReleaseRecord> {
    const result = await this.prisma.paymentRelease.updateMany({
      where: { id, version: expectedVersion },
      data: { ...this.data(patch), version: { increment: 1 } },
    });
    if (result.count !== 1) throw new StaleTransitionError(id, expectedVersion, ["VERSION"]);
    const row = await this.prisma.paymentRelease.findUniqueOrThrow({ where: { id } });
    return toRecord(row);
  }

  async addAttempt(attempt: ReleaseAttempt): Promise<void> {
    await this.prisma.paymentReleaseAttempt.create({
      data: {
        releaseId: attempt.releaseId,
        attemptNo: attempt.attemptNo,
        idempotencyKey: attempt.idempotencyKey,
        startedAt: attempt.startedAt,
        finishedAt: attempt.finishedAt,
        outcome: attempt.outcome,
        httpStatus: attempt.httpStatus,
        funderInstructionId: attempt.funderInstructionId,
        errorClass: attempt.errorClass,
        errorMessage: attempt.errorMessage,
      },
    });
  }

  async listAttempts(releaseId: string): Promise<ReleaseAttempt[]> {
    const rows = await this.prisma.paymentReleaseAttempt.findMany({
      where: { releaseId },
      orderBy: { attemptNo: "asc" },
    });
    return rows.map(r => ({ ...r }));
  }

  async appendEvent(input: {
    releaseId: string;
    type: string;
    actor?: string | null;
    detail?: string | null;
    body?: Record<string, unknown>;
    at?: Date;
  }): Promise<ReleaseEvent> {
    return this.prisma.$transaction(async tx => {
      const last = await tx.paymentReleaseEvent.findFirst({
        where: { releaseId: input.releaseId },
        orderBy: { seq: "desc" },
        select: { seq: true, hash: true },
      });
      const prevHash = last?.hash ?? null;
      const seq = (last?.seq ?? 0) + 1;
      const at = input.at ?? new Date();
      const body = input.body ?? {};
      const hash = hashEventBody({ seq, type: input.type, at: at.toISOString(), body }, prevHash);
      const row = await tx.paymentReleaseEvent.create({
        data: {
          releaseId: input.releaseId,
          seq,
          type: input.type,
          prevHash,
          hash,
          at,
          actor: input.actor ?? null,
          detail: input.detail ?? null,
        },
      });
      return { ...row, body };
    });
  }

  async listEvents(releaseId: string): Promise<ReleaseEvent[]> {
    const rows = await this.prisma.paymentReleaseEvent.findMany({
      where: { releaseId },
      orderBy: { seq: "asc" },
    });
    return rows.map(r => ({ ...r, body: {} }));
  }

  async listByStatus(statuses: ReleaseStatus[], limit = 100): Promise<ReleaseRecord[]> {
    const rows = await this.prisma.paymentRelease.findMany({
      where: { status: { in: statuses as never } },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.map(toRecord);
  }

  async listForFunder(funder: string, limit = 500): Promise<ReleaseRecord[]> {
    const rows = await this.prisma.paymentRelease.findMany({
      where: { funder },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.map(toRecord);
  }

  async hasFunderEvent(funder: string, eventId: string): Promise<boolean> {
    const row = await this.prisma.funderEventLog.findUnique({
      where: { funder_eventId: { funder, eventId } },
      select: { id: true },
    });
    return Boolean(row);
  }

  async addFunderEvent(record: FunderEventRecord): Promise<void> {
    try {
      await this.prisma.funderEventLog.create({
        data: {
          funder: record.funder,
          eventId: record.eventId,
          eventType: record.eventType,
          payloadHash: record.payloadHash,
          receivedAt: record.receivedAt,
          processedAt: record.processedAt,
          outcome: record.outcome,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new DuplicateKeyError(`${record.funder}:${record.eventId}`);
      }
      throw error;
    }
  }
}
