/**
 * Payment release protections.
 *
 * These tests exercise the release path against an in-memory store and a fake
 * funder, so the ordering guarantees (write-ahead before the call), the single
 * idempotency key, resume-by-asking, reconciliation and the tamper-evident
 * chain are all proven without a database or the live funder.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { MemoryReleaseStore } from "@/lib/payments/release/store-memory";
import { releaseInvoice, verifyReleaseRecordHash, type ReleaseDeps } from "@/lib/payments/release/service";
import { resumeRelease } from "@/lib/payments/release/resume";
import { reconcileStatement, type StatementRow } from "@/lib/payments/release/reconcile";
import { guardFunderEvent } from "@/lib/payments/release/webhook-guard";
import { createReleaseRateLimiter } from "@/lib/payments/release/rate-limit";
import { verifyEventChain } from "@/lib/payments/release/canonical";
import { RELEASE_FAILURE_MODES, RELEASE_NAMED_MODES } from "@/lib/payments/release/failure-modes";
import { deriveIdempotencyKey } from "@/lib/payments/release/keys";
import { FunderRejectedError, FunderUncertainError } from "@/lib/payments/release/errors";
import type { FunderAdapter, FunderSubmitResult, ReleasePayload, ReleaseRecord } from "@/lib/payments/release/types";

const T0 = new Date("2026-12-05T00:00:00.000Z");
let clock = T0;
const now = () => new Date(clock);

class FakeFunder implements FunderAdapter {
  calls: { key: string; payload: ReleasePayload }[] = [];
  stored = new Map<string, FunderSubmitResult>();
  behavior: "ok" | "uncertain" | "reject" = "ok";
  storeBeforeThrow = true;
  beforeSubmit?: (key: string) => Promise<void>;

  async submit(payload: ReleasePayload, key: string): Promise<FunderSubmitResult> {
    this.calls.push({ key, payload });
    if (this.beforeSubmit) await this.beforeSubmit(key);
    const result: FunderSubmitResult = {
      instructionId: `instr_${this.calls.length}`,
      fundingId: `fund_${this.calls.length}`,
      status: "PENDING",
    };
    if (this.behavior === "uncertain") {
      if (this.storeBeforeThrow) this.stored.set(key, result);
      throw new FunderUncertainError("socket hang up", 504);
    }
    if (this.behavior === "reject") throw new FunderRejectedError("invoice not eligible", 422);
    this.stored.set(key, result);
    return result;
  }

  async findByInvoice(input: { invoiceId: string; idempotencyKey: string }): Promise<FunderSubmitResult | null> {
    return this.stored.get(input.idempotencyKey) ?? null;
  }
}

const actor = { userId: "user-release", role: "FINANCE_MANAGER", tenantId: "tenant-1" };

function makeInvoice(id = "inv-1", amount = 1000) {
  return {
    id,
    invoiceNumber: `NUM-${id}`,
    etaUuid: `eta-${id}`,
    amount,
    currency: "EGP",
    orderId: `order-${id}`,
    supplierId: "sup-1",
    deliveryConfirmedAt: new Date("2026-12-04T09:00:00.000Z"),
    supplier: { name: "Supplier A", taxId: "TAX-SUP", bankAccount: "EG3800", bankName: "CIB" },
    hotel: { name: "Hotel H", taxId: "TAX-HOTEL" },
  };
}

function makeApproval(invoiceId = "inv-1", amount = 1000) {
  return {
    userId: "user-approver",
    role: "FINANCE_DIRECTOR",
    amount,
    currency: "EGP",
    at: new Date(T0.getTime() - 60 * 60 * 1000),
    invoiceId,
  };
}

let store: MemoryReleaseStore;
let funder: FakeFunder;
let deps: ReleaseDeps;

beforeEach(() => {
  clock = T0;
  store = new MemoryReleaseStore();
  funder = new FakeFunder();
  deps = { store, funder, now };
});

describe("write-ahead record and idempotency key", () => {
  it("commits the intent row before it contacts the funder", async () => {
    let rowAtCallTime: ReleaseRecord | null = null;
    let statusAtCallTime = "";
    funder.beforeSubmit = async key => {
      rowAtCallTime = await store.getByKey(key);
      statusAtCallTime = rowAtCallTime?.status ?? "";
    };

    const outcome = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });

    expect(outcome.ok).toBe(true);
    expect(rowAtCallTime).not.toBeNull();
    expect(statusAtCallTime).toBe("SUBMITTING");
  });

  it("sends one derived key and freezes the payload", async () => {
    await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });

    const expectedKey = deriveIdempotencyKey({ tenantId: actor.tenantId, funder: "OLIV", invoiceId: "inv-1" });
    expect(funder.calls).toHaveLength(1);
    expect(funder.calls[0].key).toBe(expectedKey);
    expect(funder.calls[0].payload.grossAmount).toBe(1000);
    const row = await store.getByKey(expectedKey);
    expect(row?.payloadSnapshot).toContain("\"grossAmount\":1000");
  });

  it("returns the existing release for a repeated request and never calls the funder twice", async () => {
    const first = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });
    const second = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });

    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.duplicate).toBe(true);
    expect(second.release.id).toBe(first.release.id);
    expect(funder.calls).toHaveLength(1);
  });

  it("refuses the same key with a different amount", async () => {
    await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });
    const changed = await releaseInvoice(deps, {
      actor,
      approval: makeApproval("inv-1", 1200),
      funder: "OLIV",
      invoice: makeInvoice("inv-1", 1200),
    });

    expect(changed.ok).toBe(false);
    if (changed.ok) return;
    expect(changed.code).toBe("IDEMPOTENCY_KEY_REUSE");
    expect(funder.calls).toHaveLength(1);
  });
});

describe("resume after a crash", () => {
  it("records an unknown outcome instead of guessing, then adopts the funder's state", async () => {
    funder.behavior = "uncertain";
    const outcome = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });

    expect(outcome.ok).toBe(false);
    if (outcome.ok || !outcome.release) return;
    expect(outcome.code).toBe("OUTCOME_UNKNOWN");
    expect(outcome.release.status).toBe("UNKNOWN_OUTCOME");

    const resumed = await resumeRelease(deps, { releaseId: outcome.release.id, actorId: "user-ops" });
    expect(resumed.ok).toBe(true);
    if (!resumed.ok) return;
    expect(resumed.action).toBe("ADOPTED_FUNDER_STATE");
    expect(resumed.release.status).toBe("SUBMITTED");
    expect(funder.calls).toHaveLength(1);
  });

  it("re-sends with the same key when the funder holds nothing", async () => {
    funder.behavior = "uncertain";
    funder.storeBeforeThrow = false;
    const outcome = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });
    if (outcome.ok || !outcome.release) throw new Error("expected unknown outcome");

    funder.behavior = "ok";
    const resumed = await resumeRelease(deps, { releaseId: outcome.release.id, actorId: "user-ops" });

    expect(resumed.ok).toBe(true);
    if (!resumed.ok) return;
    expect(resumed.action).toBe("RESENT");
    expect(funder.calls).toHaveLength(2);
    expect(new Set(funder.calls.map(c => c.key)).size).toBe(1);
  });

  it("keeps a definitive rejection closed", async () => {
    funder.behavior = "reject";
    const outcome = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });
    expect(outcome.ok).toBe(false);
    if (outcome.ok || !outcome.release) return;
    expect(outcome.release.status).toBe("FAILED");

    const resumed = await resumeRelease(deps, { releaseId: outcome.release.id, actorId: "user-ops" });
    expect(resumed.ok).toBe(false);
    if (resumed.ok) return;
    expect(resumed.code).toBe("RELEASE_CLOSED");
  });
});

describe("who may release, and for how much", () => {
  it("refuses the same person approving and releasing", async () => {
    const selfApproved = { ...makeApproval(), userId: actor.userId };
    const outcome = await releaseInvoice(deps, { actor, approval: selfApproved, funder: "OLIV", invoice: makeInvoice() });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.code).toBe("SEPARATION_OF_DUTIES");
    expect(await store.getByKey(deriveIdempotencyKey({ tenantId: actor.tenantId, funder: "OLIV", invoiceId: "inv-1" }))).toBeNull();
  });

  it("refuses an amount above the releaser's role limit", async () => {
    const outcome = await releaseInvoice(deps, {
      actor,
      approval: makeApproval("inv-1", 300_000),
      funder: "OLIV",
      invoice: makeInvoice("inv-1", 300_000),
    });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.code).toBe("AMOUNT_ABOVE_ROLE_LIMIT");
    expect(funder.calls).toHaveLength(0);
  });

  it("refuses a release with no approval and one without confirmed delivery", async () => {
    const noApproval = await releaseInvoice(deps, { actor, approval: null, funder: "OLIV", invoice: makeInvoice() });
    expect(noApproval.ok).toBe(false);
    if (!noApproval.ok) expect(noApproval.code).toBe("APPROVAL_REQUIRED");

    const noDelivery = await releaseInvoice(deps, {
      actor,
      approval: makeApproval(),
      funder: "OLIV",
      invoice: { ...makeInvoice(), deliveryConfirmedAt: null },
    });
    expect(noDelivery.ok).toBe(false);
    if (!noDelivery.ok) expect(noDelivery.code).toBe("DELIVERY_NOT_CONFIRMED");
    expect(funder.calls).toHaveLength(0);
  });

  it("refuses an analyst and an approval older than the window", async () => {
    const analyst = await releaseInvoice(deps, {
      actor: { ...actor, role: "FINANCE_ANALYST" },
      approval: makeApproval(),
      funder: "OLIV",
      invoice: makeInvoice(),
    });
    expect(analyst.ok).toBe(false);
    if (!analyst.ok) expect(analyst.code).toBe("RELEASE_ROLE_REQUIRED");

    const stale = await releaseInvoice(deps, {
      actor,
      approval: { ...makeApproval(), at: new Date(T0.getTime() - 96 * 60 * 60 * 1000) },
      funder: "OLIV",
      invoice: makeInvoice(),
    });
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.code).toBe("APPROVAL_EXPIRED");
  });
});

describe("reconciliation", () => {
  async function releaseFor(invoiceId: string, amount: number) {
    const outcome = await releaseInvoice(deps, {
      actor,
      approval: makeApproval(invoiceId, amount),
      funder: "OLIV",
      invoice: makeInvoice(invoiceId, amount),
    });
    if (!outcome.ok) throw new Error(`release failed: ${outcome.code}`);
    return outcome.release;
  }

  it("classifies matched, hv-only, funder-only, mismatch and duplicate statement rows", async () => {
    const a = await releaseFor("inv-a", 1000);
    await releaseFor("inv-b", 800);
    await releaseFor("inv-c", 500);

    const rows: StatementRow[] = [
      { instructionId: a.funderInstructionId ?? "instr_1", invoiceId: "inv-a", amount: 1000, currency: "EGP", status: "DISBURSED" },
      { instructionId: a.funderInstructionId ?? "instr_1", invoiceId: "inv-a", amount: 1000, currency: "EGP", status: "DISBURSED" },
      { invoiceId: "inv-c", amount: 400, currency: "EGP", status: "SUBMITTED" },
      { invoiceId: "inv-d", amount: 700, currency: "EGP", status: "DISBURSED" },
    ];

    const report = await reconcileStatement(deps, { funder: "OLIV", rows, actorId: "user-ops" });

    expect(report.counts.MATCHED).toBe(2);
    expect(report.counts.DUPLICATE_STATEMENT_ROW).toBe(1);
    expect(report.counts.AMOUNT_MISMATCH).toBe(1);
    expect(report.counts.FUNDER_ONLY).toBe(1);
    expect(report.counts.HV_ONLY).toBe(1);

    const matched = await store.getById(a.id);
    expect(matched?.status).toBe("CONFIRMED");

    const hvOnly = (await store.listForFunder("OLIV")).find(r => r.invoiceId === "inv-b");
    expect(hvOnly?.anomaly).toBe("RECORDED_NOT_EXECUTED");
    expect(hvOnly?.nextAttemptAt).toBeInstanceOf(Date);

    const adopted = (await store.listForFunder("OLIV")).find(r => r.invoiceId === "inv-d");
    expect(adopted?.anomaly).toBe("EXECUTED_NOT_RECORDED");
    expect(adopted?.status).toBe("CONFIRMED");
  });

  it("flags two live records for one invoice as a double release", async () => {
    const base = await releaseFor("inv-dup", 1000);
    await store.insertIntent({
      ...base,
      id: "rel_second",
      idempotencyKey: "hvrel_manual_second",
      funderInstructionId: "instr_second",
      version: 0,
      status: "SUBMITTED",
    });

    const report = await reconcileStatement(deps, {
      funder: "OLIV",
      rows: [{ instructionId: base.funderInstructionId ?? "instr_1", invoiceId: "inv-dup", amount: 1000, currency: "EGP", status: "DISBURSED" }],
      actorId: "user-ops",
    });

    expect(report.counts.DOUBLE_RELEASE).toBe(1);
    const records = (await store.listForFunder("OLIV")).filter(r => r.invoiceId === "inv-dup");
    expect(records.every(r => r.anomaly === "DOUBLE_RELEASE")).toBe(true);
  });
});

describe("tamper-evident records and replay protection", () => {
  it("verifies the event chain and reports where a tampered event breaks it", async () => {
    const outcome = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });
    if (!outcome.ok) throw new Error("release failed");

    const events = await store.listEvents(outcome.release.id);
    expect(events.length).toBeGreaterThanOrEqual(3);
    expect(verifyEventChain(events)).toEqual({ ok: true });

    const tampered = events.map((event, index) =>
      index === 2 ? { ...event, body: { ...event.body, amount: 999_999 } } : event
    );
    const verification = verifyEventChain(tampered);
    expect(verification.ok).toBe(false);
    expect(verification.brokenAtSeq).toBe(3);
    expect(verification.reason).toBe("HASH_MISMATCH");
  });

  it("detects an edited amount on the release record itself", async () => {
    const outcome = await releaseInvoice(deps, { actor, approval: makeApproval(), funder: "OLIV", invoice: makeInvoice() });
    if (!outcome.ok) throw new Error("release failed");

    expect(verifyReleaseRecordHash(outcome.release)).toBe(true);
    expect(verifyReleaseRecordHash({ ...outcome.release, amount: 1 })).toBe(false);
  });

  it("refuses a bad signature, a stale event and a replayed event", async () => {
    const base = {
      funder: "OLIV",
      eventId: "evt-1",
      eventType: "funding.disbursed",
      payload: { instruction_id: "instr_1" },
      occurredAt: now(),
      now: now(),
    };

    expect((await guardFunderEvent(store, { ...base, signatureValid: false })).reason).toBe("SIGNATURE_INVALID");

    const stale = await guardFunderEvent(store, {
      ...base,
      signatureValid: true,
      occurredAt: new Date(now().getTime() - 30 * 60 * 1000),
    });
    expect(stale.accepted).toBe(false);
    expect(stale.reason).toBe("TIMESTAMP_OUTSIDE_WINDOW");

    const first = await guardFunderEvent(store, { ...base, signatureValid: true });
    expect(first).toMatchObject({ accepted: true, duplicate: false });
    const replay = await guardFunderEvent(store, { ...base, signatureValid: true });
    expect(replay).toMatchObject({ accepted: true, duplicate: true, reason: "ALREADY_PROCESSED" });
  });
});

describe("rate limits on the release endpoints", () => {
  it("stops one user after the per-user limit and one tenant after the per-tenant limit", async () => {
    const limiter = createReleaseRateLimiter({ perUserPerWindow: 2, perTenantPerWindow: 3, windowMs: 60_000, now });

    expect((await limiter.check({ tenantId: "t1", userId: "u1" })).allowed).toBe(true);
    expect((await limiter.check({ tenantId: "t1", userId: "u1" })).allowed).toBe(true);
    const third = await limiter.check({ tenantId: "t1", userId: "u1" });
    expect(third.allowed).toBe(false);
    expect(third.reason).toBe("USER_LIMIT");

    expect((await limiter.check({ tenantId: "t1", userId: "u2" })).allowed).toBe(true);
    const tenantCapped = await limiter.check({ tenantId: "t1", userId: "u3" });
    expect(tenantCapped.allowed).toBe(false);
    expect(tenantCapped.reason).toBe("TENANT_LIMIT");
  });
});

describe("named failure modes", () => {
  it("has a written remedy for every named failure mode", () => {
    const haystack = RELEASE_FAILURE_MODES.map(entry => entry.mode.toLowerCase()).join(" | ");
    for (const mode of RELEASE_NAMED_MODES) {
      expect(haystack).toContain(mode);
    }
    for (const entry of RELEASE_FAILURE_MODES) {
      expect(entry.detection.length).toBeGreaterThan(20);
      expect(entry.automaticAction.length).toBeGreaterThan(20);
      expect(entry.humanSees.length).toBeGreaterThan(10);
    }
  });
});
