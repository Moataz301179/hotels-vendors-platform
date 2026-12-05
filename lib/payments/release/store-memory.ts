/**
 * In-memory release store. Same contract as the Prisma store, used by the unit
 * tests so the protection logic is exercised without a database.
 */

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

export class MemoryReleaseStore implements ReleaseStore {
  private releases = new Map<string, ReleaseRecord>();
  private keys = new Map<string, string>();
  private attempts: ReleaseAttempt[] = [];
  private events = new Map<string, ReleaseEvent[]>();
  private funderEvents = new Set<string>();

  constructor(private readonly newId: () => string = () => `rel_${Math.random().toString(36).slice(2, 12)}`) {}

  async insertIntent(record: ReleaseRecord): Promise<ReleaseRecord> {
    if (this.keys.has(record.idempotencyKey)) throw new DuplicateKeyError(record.idempotencyKey);
    const stored: ReleaseRecord = { ...record, id: record.id ?? this.newId() };
    this.releases.set(stored.id, stored);
    this.keys.set(stored.idempotencyKey, stored.id);
    return { ...stored };
  }

  async getById(id: string): Promise<ReleaseRecord | null> {
    const row = this.releases.get(id);
    return row ? { ...row } : null;
  }

  async getByKey(idempotencyKey: string): Promise<ReleaseRecord | null> {
    const id = this.keys.get(idempotencyKey);
    return id ? this.getById(id) : null;
  }

  async getByFunderInstructionId(funder: string, funderInstructionId: string): Promise<ReleaseRecord | null> {
    for (const row of this.releases.values()) {
      if (row.funder === funder && row.funderInstructionId === funderInstructionId) return { ...row };
    }
    return null;
  }

  async transition(
    id: string,
    expectedVersion: number,
    expected: ReleaseStatus[],
    next: ReleaseStatus,
    patch: TransitionPatch
  ): Promise<ReleaseRecord> {
    const row = this.releases.get(id);
    if (!row || row.version !== expectedVersion || !expected.includes(row.status)) {
      throw new StaleTransitionError(id, expectedVersion, expected);
    }
    const updated: ReleaseRecord = {
      ...row,
      ...patch,
      status: next,
      version: row.version + 1,
      updatedAt: patch.updatedAt ?? new Date(),
    };
    this.releases.set(id, updated);
    return { ...updated };
  }

  async update(id: string, expectedVersion: number, patch: TransitionPatch): Promise<ReleaseRecord> {
    const row = this.releases.get(id);
    if (!row || row.version !== expectedVersion) {
      throw new StaleTransitionError(id, expectedVersion, [row?.status ?? "MISSING"]);
    }
    const updated: ReleaseRecord = { ...row, ...patch, version: row.version + 1, updatedAt: new Date() };
    this.releases.set(id, updated);
    return { ...updated };
  }

  async addAttempt(attempt: ReleaseAttempt): Promise<void> {
    this.attempts.push({ ...attempt });
  }

  async listAttempts(releaseId: string): Promise<ReleaseAttempt[]> {
    return this.attempts.filter(a => a.releaseId === releaseId).map(a => ({ ...a }));
  }

  async appendEvent(input: {
    releaseId: string;
    type: string;
    actor?: string | null;
    detail?: string | null;
    body?: Record<string, unknown>;
    at?: Date;
  }): Promise<ReleaseEvent> {
    const chain = this.events.get(input.releaseId) ?? [];
    const prevHash = chain.length ? chain[chain.length - 1].hash : null;
    const seq = chain.length + 1;
    const at = input.at ?? new Date();
    const body = input.body ?? {};
    const hash = hashEventBody({ seq, type: input.type, at: at.toISOString(), body }, prevHash);
    const event: ReleaseEvent = {
      releaseId: input.releaseId,
      seq,
      type: input.type,
      prevHash,
      hash,
      at,
      actor: input.actor ?? null,
      detail: input.detail ?? null,
      body,
    };
    chain.push(event);
    this.events.set(input.releaseId, chain);
    return { ...event };
  }

  async listEvents(releaseId: string): Promise<ReleaseEvent[]> {
    return (this.events.get(releaseId) ?? []).map(e => ({ ...e }));
  }

  async listByStatus(statuses: ReleaseStatus[], limit = 100): Promise<ReleaseRecord[]> {
    return [...this.releases.values()].filter(r => statuses.includes(r.status)).slice(0, limit).map(r => ({ ...r }));
  }

  async listForFunder(funder: string, limit = 500): Promise<ReleaseRecord[]> {
    return [...this.releases.values()].filter(r => r.funder === funder).slice(0, limit).map(r => ({ ...r }));
  }

  async hasFunderEvent(funder: string, eventId: string): Promise<boolean> {
    return this.funderEvents.has(`${funder}:${eventId}`);
  }

  async addFunderEvent(record: FunderEventRecord): Promise<void> {
    const key = `${record.funder}:${record.eventId}`;
    if (this.funderEvents.has(key)) throw new DuplicateKeyError(key);
    this.funderEvents.add(key);
  }
}
