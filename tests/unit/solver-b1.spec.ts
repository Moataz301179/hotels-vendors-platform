/**
 * Solver Layer — Batch 1 pass gates (B1a log keys + B1b factoring hook).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  rowCreate: vi.fn(),
  rowFindUnique: vi.fn(),
  evaluateFactoringGate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    funderReadinessRow: { create: m.rowCreate, findUnique: m.rowFindUnique },
  },
}));

vi.mock("@/lib/fintech/factoring-gate", () => ({
  evaluateFactoringGate: m.evaluateFactoringGate,
}));

import {
  computeKeyHash,
  computeRowHash,
  advisoryLockKey,
  insertPublisherLogKey,
} from "@/lib/procurement/solver/log-keys";
import {
  DNA_CATEGORIES,
  buildProofFixtures,
  fixtureRowContent,
} from "@/lib/procurement/solver/seed-fixtures";
import {
  onReadinessResultRecorded,
  DEFERRED_REASON,
  DLQ_DEADLINE_DAYS,
  type ReadinessTransition,
} from "@/lib/procurement/solver/factoring-hook";

function makeTx(overrides: Partial<Parameters<typeof insertPublisherLogKey>[0]> = {}) {
  const store = new Map<string, { tenantId: string; category: string; sku: string; publisherSlug: string; keyHash: string; rowHash: string }>();
  const tx = {
    $executeRawUnsafe: vi.fn().mockResolvedValue(0),
    publisherLogKey: {
      findUnique: vi.fn(async ({ where }: { where: { keyHash: string } }) => store.get(where.keyHash) ?? null),
      create: vi.fn(async ({ data }: { data: { tenantId: string; category: string; sku: string; publisherSlug: string; keyHash: string; rowHash: string } }) => {
        if (store.has(data.keyHash)) {
          const err = Object.assign(new Error("unique"), { code: "P2002" });
          throw err;
        }
        store.set(data.keyHash, data);
        return data;
      }),
    },
    ...overrides,
  };
  return { tx, store };
}

const baseInput = {
  tenantId: "tenant-a",
  category: "F&B",
  sku: "SKU-1",
  publisherSlug: "pub-1",
};

describe("B1a — proof fixtures", () => {
  it("builds exactly 10 anonymous rows per DNA category (60 total)", () => {
    const rows = buildProofFixtures("tenant-a");
    expect(DNA_CATEGORIES).toHaveLength(6);
    expect(rows).toHaveLength(60);
    for (const category of DNA_CATEGORIES) {
      expect(rows.filter((r) => r.category === category)).toHaveLength(10);
    }
  });

  it("emits no supplier identity and marks unverified stubs never-bindable", () => {
    const rows = buildProofFixtures("tenant-a");
    expect(rows.every((r) => /^[a-z0-9]{24}$/.test(r.supplierKey))).toBe(true);
    expect(rows.every((r) => !("supplierName" in r) && !("supplierUrl" in r))).toBe(true);
    expect(rows.filter((r) => !r.supplierVerified).every((r) => r.flags.includes("NEVER_BINDABLE"))).toBe(true);
  });

  it("requires a tenant id and is deterministic for a tenant", () => {
    expect(() => buildProofFixtures("")).toThrow(/tenantId/i);
    expect(buildProofFixtures("tenant-a")).toEqual(buildProofFixtures("tenant-a"));
    expect(buildProofFixtures("tenant-a")).not.toEqual(buildProofFixtures("tenant-b"));
  });
});

describe("B1a — publisher log keys", () => {
  it("hashes the stable tenant-scoped key and uses a bounded advisory lock", () => {
    const a = computeKeyHash(baseInput);
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(computeKeyHash(baseInput)).toBe(a);
    expect(computeKeyHash({ ...baseInput, tenantId: "tenant-b" })).not.toBe(a);
    expect(advisoryLockKey(a) <= BigInt("0x7fffffffffffffff")).toBe(true);
  });

  it("is idempotent across reruns and takes the advisory lock", async () => {
    const { tx } = makeTx();
    const content = "v1";
    const first = await insertPublisherLogKey(tx, baseInput, content);
    const second = await insertPublisherLogKey(tx, baseInput, content);
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.record.keyHash).toBe(first.record.keyHash);
    expect(tx.$executeRawUnsafe).toHaveBeenCalledTimes(2);
    expect(tx.publisherLogKey.create).toHaveBeenCalledTimes(1);
  });

  it("changes the row backstop digest when row content changes but keeps the key", async () => {
    const { tx } = makeTx();
    const first = await insertPublisherLogKey(tx, baseInput, "v1");
    expect(computeRowHash(baseInput, "v2")).not.toBe(first.record.rowHash);
    expect(computeKeyHash(baseInput)).toBe(first.record.keyHash);
  });

  it("falls back to the unique constraint when a concurrent writer wins", async () => {
    const { tx } = makeTx();
    const winner = { ...baseInput, keyHash: computeKeyHash(baseInput), rowHash: "winner" };
    tx.publisherLogKey.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(winner);
    tx.publisherLogKey.create.mockRejectedValueOnce(Object.assign(new Error("dup"), { code: "P2002" }));
    const result = await insertPublisherLogKey(tx, baseInput, "v1");
    expect(result.created).toBe(false);
    expect(result.record.rowHash).toBe("winner");
  });

  it("keeps different tenants on different keys even with identical SKUs", async () => {
    const { tx } = makeTx();
    const a = await insertPublisherLogKey(tx, baseInput, "v1");
    const b = await insertPublisherLogKey(tx, { ...baseInput, tenantId: "tenant-b" }, "v1");
    expect(a.record.keyHash).not.toBe(b.record.keyHash);
  });

  it("hashes every fixture row without leaking a supplier name or URL", () => {
    for (const row of buildProofFixtures("tenant-a")) {
      const content = fixtureRowContent(row);
      expect(content).not.toMatch(/https?:\/\//);
      expect(computeRowHash(row, content)).toMatch(/^[a-f0-9]{64}$/);
    }
  });
});

describe("B1b — factoring gate hook", () => {
  const transition: ReadinessTransition = {
    tenantId: "tenant-a",
    readinessId: "readiness-1",
    status: "RESULT_RECORDED",
    resultStatus: "completed",
    actorId: "staff-1",
    actorRole: "ADMIN",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    m.rowCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "row-1", ...data }));
    m.rowFindUnique.mockResolvedValue(null);
    m.evaluateFactoringGate.mockResolvedValue({
      decision: { proceed: false, reason: "No ETA UUID bound — ETA clearance required before factoring.", priceBasis: "NONE", automationPrice: 0 },
      price: { scenario: "CASH_ONLY", resolvedBufferBps: 0 },
      released: false,
      auditEntryId: "audit-1",
      disclaimer: "technical orchestrator",
    });
  });

  it("skips non-RESULT_RECORDED or missing resultStatus transitions", async () => {
    const result = await onReadinessResultRecorded({ ...transition, status: "HANDED_OFF" });
    expect(result.outcome).toBe("SKIPPED");
    expect(m.evaluateFactoringGate).not.toHaveBeenCalled();
    expect(m.rowCreate).not.toHaveBeenCalled();
  });

  it("fails closed with a deferred reason and a 7-day deadline at readiness stage", async () => {
    const now = new Date("2026-11-21T00:00:00Z");
    const result = await onReadinessResultRecorded(transition, null, now);
    expect(result.outcome).toBe("BLOCKED");
    expect(result.reason).toBe(DEFERRED_REASON);
    expect(result.auditEntryId).toBe("audit-1");
    expect(m.rowCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: "tenant-a",
          funderReadinessId: "readiness-1",
          gateOutcome: "BLOCKED",
          deadlineAt: new Date(now.getTime() + DLQ_DEADLINE_DAYS * 86_400_000),
        }),
      })
    );
    // The empty context must contain no fabricated ETA/facility/price data.
    expect(m.evaluateFactoringGate).toHaveBeenCalledWith(
      expect.objectContaining({ etaUuid: null, etaAccepted: false, facilityStatus: "PENDING" })
    );
  });

  it("records RELEASED only when the real gate releases", async () => {
    m.evaluateFactoringGate.mockResolvedValueOnce({
      decision: { proceed: true, reason: "ok", priceBasis: "CASH", automationPrice: 88 },
      price: { scenario: "BOTH", resolvedBufferBps: 1200 },
      released: true,
      auditEntryId: "audit-2",
      disclaimer: "technical orchestrator",
    });
    const result = await onReadinessResultRecorded(transition, {
      entityId: "invoice-1",
      etaUuid: "eta-uuid-1",
      etaAccepted: true,
      facilityStatus: "ACTIVE",
      alreadyFactorized: false,
      supplierCreditPrice: 100,
      supplierCashPrice: 88,
      supplierConfirmedConversion: false,
      invoiceAmount: 100,
    });
    expect(result.outcome).toBe("RELEASED");
    expect(m.rowCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ deadlineAt: null }) })
    );
  });

  it("is idempotent when the bridge row already exists", async () => {
    m.rowCreate.mockRejectedValueOnce(Object.assign(new Error("dup"), { code: "P2002" }));
    m.rowFindUnique.mockResolvedValueOnce({ id: "existing-row", gateOutcome: "BLOCKED", gateReason: DEFERRED_REASON });
    const result = await onReadinessResultRecorded(transition);
    expect(result.created).toBe(false);
    expect(result.rowId).toBe("existing-row");
  });

  it("never persists a dual-price decision onto a FactoringRequest at readiness", () => {
    // No FactoringRequest exists at the readiness stage; the hook must not call
    // persistDualPriceDecision or issue any settlement instruction.
    const source = require("node:fs").readFileSync(
      new URL("../../lib/procurement/solver/factoring-hook.ts", import.meta.url),
      "utf8"
    ) as string;
    expect(source).not.toContain("persistDualPriceDecision(");
  });
});
