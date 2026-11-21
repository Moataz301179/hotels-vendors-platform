/**
 * Solver Layer — Batch 2 pass gates.
 *
 * Matrix anonymity, category mapping, offer-serial uniqueness, tenant
 * isolation, S1 (scraped/unverified never bindable) and the v1 POST route.
 * All persistence is mocked; no DB results are fabricated beyond the mock
 * stores needed to assert idempotency.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getActor: vi.fn(),
  requirePermission: vi.fn(),
  appendAuditEntry: vi.fn(),
  transaction: vi.fn(),
  executeRawUnsafe: vi.fn(),
  logFind: vi.fn(),
  logCreate: vi.fn(),
  itemFind: vi.fn(),
  itemUpsert: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.requirePermission }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.appendAuditEntry }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: m.transaction,
  },
}));

import { POST } from "@/app/api/v1/inventory/publishers/[slug]/items/route";
import {
  HV_SOLVER_ANONYMITY_DRIFT,
  assertSolverRowAnonymous,
  buildMatrixRow,
  deriveProductId,
  deriveProductKey,
  emitMatrixRows,
  isFixtureBindable,
  mapDnaToProductCategory,
  fixtureToMatrixInput,
  SOLVER_B2_BANNED_FIELDS,
  type MatrixRowInput,
} from "@/lib/procurement/solver/matrix";
import { buildProofFixtures, DNA_CATEGORIES } from "@/lib/procurement/solver/seed-fixtures";
import { rankProduct, type ProductMeta } from "@/lib/procurement/solver/verified-priority";

const actor = { id: "user-a", tenantId: "tenant-a", platformRole: "HOTEL", name: "A Hotel User" };
const slug = "pub-1";

type LogRow = {
  tenantId: string;
  category: string;
  sku: string;
  publisherSlug: string;
  keyHash: string;
  rowHash: string;
};

let logStore: Map<string, LogRow>;
let itemStore: Map<string, Record<string, unknown>>;
let forceProductKeyConflict: boolean;

function makeRequest(body: unknown) {
  return new Request(
    `http://localhost/api/v1/inventory/publishers/${slug}/items`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }
  );
}

const context = () => ({ params: Promise.resolve({ slug }) }) as Parameters<typeof POST>[1];

function validBody(category: (typeof DNA_CATEGORIES)[number] = "F&B") {
  const fixture = buildProofFixtures(actor.tenantId).find(
    (row) => row.category === category && row.supplierVerified
  );
  if (!fixture) throw new Error("no bindable fixture");
  return {
    category,
    publisherSlug: slug,
    rows: [
      {
        productId: deriveProductId(actor.tenantId, fixture.category, fixture.sku),
        productSku: fixture.sku,
      },
    ],
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  logStore = new Map();
  itemStore = new Map();
  forceProductKeyConflict = false;

  m.getActor.mockResolvedValue(actor);
  m.requirePermission.mockResolvedValue(undefined);
  m.appendAuditEntry.mockResolvedValue("audit-1");
  m.executeRawUnsafe.mockResolvedValue(0);

  m.logFind.mockImplementation(async ({ where }: { where: { keyHash: string } }) =>
    logStore.get(where.keyHash) ?? null
  );
  m.logCreate.mockImplementation(async ({ data }: { data: LogRow }) => {
    if (logStore.has(data.keyHash)) throw Object.assign(new Error("dup"), { code: "P2002" });
    logStore.set(data.keyHash, data);
    return data;
  });
  m.itemFind.mockImplementation(
    async ({ where }: { where: { tenantId_rowHash: { rowHash: string } } }) =>
      itemStore.get(where.tenantId_rowHash.rowHash) ?? null
  );
  m.itemUpsert.mockImplementation(
    async ({
      where,
      create,
    }: {
      where: { tenantId_rowHash: { rowHash: string } };
      create: Record<string, unknown>;
    }) => {
      if (forceProductKeyConflict) {
        throw Object.assign(new Error("productKey dup"), { code: "P2002" });
      }
      const key = where.tenantId_rowHash.rowHash;
      if (itemStore.has(key)) throw Object.assign(new Error("dup"), { code: "P2002" });
      itemStore.set(key, create);
      return create;
    }
  );
  m.transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
    fn({
      $executeRawUnsafe: m.executeRawUnsafe,
      publisherLogKey: { findUnique: m.logFind, create: m.logCreate },
      publisherItem: { findUnique: m.itemFind, upsert: m.itemUpsert },
    })
  );
});

describe("B2 matrix emitter", () => {
  it("emits exactly 60 rows (10 per DNA category) with the exact anonymous column set", () => {
    const rows = emitMatrixRows("tenant-a", slug);
    expect(rows).toHaveLength(60);
    for (const category of DNA_CATEGORIES) {
      expect(rows.filter((row) => row.dnaCategory === category)).toHaveLength(10);
    }
    const expectedKeys = [
      "tenantId",
      "supplierKey",
      "productId",
      "productSku",
      "dnaCategory",
      "productCategory",
      "capacity",
      "cost",
      "etaCleared",
      "offerSerial",
      "rowHash",
    ].sort();
    for (const row of rows) {
      expect(Object.keys(row).sort()).toEqual(expectedKeys);
      expect(() => assertSolverRowAnonymous(row)).not.toThrow();
      expect(row.rowHash).toMatch(/^[a-f0-9]{64}$/);
      expect(row.offerSerial).toMatch(/^OS-[A-F0-9]{16}$/);
    }
  });

  it("maps ONLY F&B to F_AND_B and leaves every other category UNMAPPED", () => {
    const rows = emitMatrixRows("tenant-a", slug);
    for (const row of rows) {
      expect(row.productCategory).toBe(
        row.dnaCategory === "F&B" ? "F_AND_B" : "UNMAPPED"
      );
    }
    for (const category of DNA_CATEGORIES.filter((c) => c !== "F&B")) {
      expect(mapDnaToProductCategory(category)).toBe("UNMAPPED");
    }
    expect(rows.filter((row) => row.productCategory === "F_AND_B")).toHaveLength(10);
    expect(rows.filter((row) => row.productCategory === "UNMAPPED")).toHaveLength(50);
  });

  it("derives distinct product keys and offer serials for identical SKUs in two tenants", () => {
    const a = emitMatrixRows("tenant-a", slug)[0];
    const b = emitMatrixRows("tenant-b", slug)[0];
    expect(a.productSku).toBe(b.productSku);
    expect(a.productId).not.toBe(b.productId);
    expect(deriveProductKey(a.productId)).not.toBe(deriveProductKey(b.productId));
    expect(a.offerSerial).not.toBe(b.offerSerial);
    expect(a.rowHash).not.toBe(b.rowHash);
  });

  it("offer serials are unique per (tenantId, dnaCategory, productKey)", () => {
    const rows = emitMatrixRows("tenant-a", slug);
    const keys = rows.map(
      (row) => `${row.tenantId}|${row.dnaCategory}|${deriveProductKey(row.productId)}`
    );
    expect(new Set(keys).size).toBe(rows.length);
    expect(new Set(rows.map((row) => row.offerSerial)).size).toBe(rows.length);
  });

  it("is deterministic for a tenant and publisher", () => {
    expect(emitMatrixRows("tenant-a", slug)).toEqual(emitMatrixRows("tenant-a", slug));
    expect(emitMatrixRows("tenant-a", slug)[0].rowHash).not.toBe(
      emitMatrixRows("tenant-a", "other-publisher")[0].rowHash
    );
  });

  it("normalizes equivalent cost strings to the same rowHash and stored cost", () => {
    const base = fixtureToMatrixInput(buildProofFixtures("tenant-a")[0]);
    const short = buildMatrixRow({ ...base, cost: "25" }, slug);
    const canonical = buildMatrixRow({ ...base, cost: "25.00" }, slug);
    expect(short.rowHash).toBe(canonical.rowHash);
    expect(short.offerSerial).toBe(canonical.offerSerial);
    expect(short.cost).toBe("25.00");
    expect(canonical.cost).toBe("25.00");
  });
});

describe("B2 strict anonymity assertion", () => {
  it.each(SOLVER_B2_BANNED_FIELDS)("rejects banned field %s", (field) => {
    expect(() =>
      assertSolverRowAnonymous({ tenantId: "tenant-a", [field]: "secret" })
    ).toThrow(HV_SOLVER_ANONYMITY_DRIFT);
  });

  it("rejects nested identity and accepts an anonymous matrix row", () => {
    expect(() =>
      assertSolverRowAnonymous({ supplier: { taxId: "123" } })
    ).toThrow(/HV_SOLVER_ANONYMITY_DRIFT/);
    const row = emitMatrixRows("tenant-a", slug)[0];
    expect(() => assertSolverRowAnonymous(row)).not.toThrow();
  });

  it("refuses to build a row straight from a fixture (generic name field)", () => {
    const fixture = buildProofFixtures("tenant-a")[0];
    expect(() =>
      buildMatrixRow(fixture as unknown as MatrixRowInput, slug)
    ).toThrow(/HV_SOLVER_ANONYMITY_DRIFT/);
  });
});

describe("B2 route — authentication, authorization and validation", () => {
  it("returns 401 without an actor and never opens a transaction", async () => {
    m.getActor.mockResolvedValueOnce(null);
    const response = await POST(makeRequest(validBody()), context());
    expect(response.status).toBe(401);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("returns 403 when the permission check fails and audits the rejection", async () => {
    m.requirePermission.mockRejectedValueOnce(new Error("denied"));
    const response = await POST(makeRequest(validBody()), context());
    expect(response.status).toBe(403);
    expect(m.requirePermission).toHaveBeenCalledWith(
      { userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole },
      "product:create"
    );
    expect(m.transaction).not.toHaveBeenCalled();
    expect(m.appendAuditEntry).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: "tenant-a", actionType: "REJECTED" })
    );
  });

  it("returns 400 on invalid Zod body or unknown keys (including a body tenantId)", async () => {
    const invalid = await POST(makeRequest({ category: "NOT_A_CATEGORY" }), context());
    expect(invalid.status).toBe(400);
    expect(m.transaction).not.toHaveBeenCalled();

    const leakedTenant = await POST(
      makeRequest({ ...validBody(), tenantId: "tenant-b" }),
      context()
    );
    expect(leakedTenant.status).toBe(400);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("rejects ETA UUID/tax-id and source URL fields in the body (status only)", async () => {
    const base = validBody();
    for (const banned of ["etaUuid", "etaTaxId", "sourceUrl", "supplierTaxId"]) {
      const response = await POST(
        makeRequest({
          ...base,
          rows: [{ ...base.rows[0], [banned]: "secret" }],
        }),
        context()
      );
      expect(response.status).toBe(400);
    }
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("rejects a client productId that differs from the server-derived value", async () => {
    const body = validBody();
    const response = await POST(
      makeRequest({
        ...body,
        rows: [{ ...body.rows[0], productId: "PFX-poisoned" }],
      }),
      context()
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "PRODUCT_ID_MISMATCH" });
    expect(m.transaction).not.toHaveBeenCalled();
    expect(m.itemUpsert).not.toHaveBeenCalled();
  });

  it("rejects client etaCleared:true and forces stored ETA status to false", async () => {
    const body = validBody();
    const denied = await POST(
      makeRequest({
        ...body,
        rows: [{ ...body.rows[0], etaCleared: true }],
      }),
      context()
    );
    expect(denied.status).toBe(400);
    expect(await denied.json()).toEqual({ error: "ETA_CLEARED_CLIENT_SUPPLIED" });
    expect(m.transaction).not.toHaveBeenCalled();

    const accepted = await POST(
      makeRequest({
        ...body,
        rows: [{ ...body.rows[0], etaCleared: false }],
      }),
      context()
    );
    expect(accepted.status).toBe(200);
    const create = (m.itemUpsert.mock.calls[0][0] as { create: Record<string, unknown> }).create;
    expect(create.etaCleared).toBe(false);
  });

  it("fails closed when the actor has no tenant context", async () => {
    m.getActor.mockResolvedValueOnce({ ...actor, tenantId: "" });
    const response = await POST(makeRequest(validBody()), context());
    expect(response.status).toBe(403);
    expect(m.transaction).not.toHaveBeenCalled();
  });
});

describe("B2 route — idempotent, tenant-scoped writes", () => {
  it("accepts a valid body, always uses the actor tenant and writes audit entries", async () => {
    const body = validBody();
    const response = await POST(makeRequest(body), context());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ created: 1, skipped: 0 });

    expect(m.itemUpsert).toHaveBeenCalledTimes(1);
    const upsertArgs = m.itemUpsert.mock.calls[0][0] as {
      where: { tenantId_rowHash: { tenantId: string; rowHash: string } };
      create: Record<string, unknown>;
    };
    expect(upsertArgs.where.tenantId_rowHash.tenantId).toBe("tenant-a");
    expect(upsertArgs.create).toEqual(
      expect.objectContaining({
        tenantId: "tenant-a",
        publisherSlug: slug,
        dnaCategory: "F&B",
        productCategory: "F_AND_B",
        etaCleared: false,
        rowHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        offerSerial: expect.stringMatching(/^OS-[A-F0-9]{16}$/),
      })
    );
    expect(upsertArgs.create.supplierKey).toMatch(/^[a-f0-9]{24}$/);
    expect(m.appendAuditEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-a",
        actionType: "CREATED",
        changes: expect.objectContaining({ event: "SOLVER_MATRIX_ROW_ACCEPTED" }),
      }),
      expect.anything()
    );
  });

  it("reruns idempotently by rowHash without a duplicate insert", async () => {
    const requestBody = validBody();
    const first = await POST(makeRequest(requestBody), context());
    const second = await POST(makeRequest(requestBody), context());
    expect(await first.json()).toEqual({ created: 1, skipped: 0 });
    expect(await second.json()).toEqual({ created: 0, skipped: 1 });
    expect(m.itemUpsert).toHaveBeenCalledTimes(1);
    expect(m.appendAuditEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        actionType: "NOOP",
        changes: expect.objectContaining({ reason: "ROW_HASH_ALREADY_PUBLISHED" }),
      }),
      expect.anything()
    );
  });

  it("skips the productKey unique-conflict branch with a tenant-scoped upsert where clause", async () => {
    forceProductKeyConflict = true;
    const response = await POST(makeRequest(validBody()), context());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ created: 0, skipped: 1 });
    expect(m.itemUpsert).toHaveBeenCalledTimes(1);

    const where = (
      m.itemUpsert.mock.calls[0][0] as {
        where: { tenantId_rowHash: { tenantId: string; rowHash: string } };
      }
    ).where;
    expect(where.tenantId_rowHash.tenantId).toBe("tenant-a");
    expect(where.tenantId_rowHash.rowHash).toMatch(/^[a-f0-9]{64}$/);
    expect(m.appendAuditEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-a",
        actionType: "NOOP",
        changes: expect.objectContaining({ reason: "OFFER_SERIAL_ALREADY_PUBLISHED" }),
      }),
      expect.anything()
    );
  });

  it("audits a failed write before returning 500", async () => {
    m.transaction.mockRejectedValueOnce(new Error("db unavailable"));
    const response = await POST(makeRequest(validBody()), context());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "PUBLISHER_MATRIX_WRITE_FAILED" });
    expect(m.appendAuditEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-a",
        changes: expect.objectContaining({ reason: "SOLVER_MATRIX_WRITE_FAILED" }),
      })
    );
  });

  it("isolates two tenants that submit identical SKUs", async () => {
    const body = validBody();
    const sku = body.rows[0].productSku;
    expect((await POST(makeRequest(body), context())).status).toBe(200);
    m.getActor.mockResolvedValueOnce({ ...actor, id: "user-b", tenantId: "tenant-b" });
    const tenantBBody = {
      ...body,
      rows: [{ ...body.rows[0], productId: deriveProductId("tenant-b", "F&B", sku) }],
    };
    expect((await POST(makeRequest(tenantBBody), context())).status).toBe(200);

    const creates = m.itemUpsert.mock.calls.map(
      (call: [{ create: Record<string, unknown> }]) => call[0].create
    );
    expect(creates).toHaveLength(2);
    expect(creates[0].tenantId).toBe("tenant-a");
    expect(creates[1].tenantId).toBe("tenant-b");
    expect(creates[0].rowHash).not.toBe(creates[1].rowHash);
    expect(creates[0].offerSerial).not.toBe(creates[1].offerSerial);
  });

  it("never binds or releases scraped/unverified supplier rows (S1)", async () => {
    const unverified = buildProofFixtures(actor.tenantId).find(
      (row) => row.category === "F&B" && !row.supplierVerified
    );
    if (!unverified) throw new Error("no unverified fixture");
    expect(isFixtureBindable(unverified)).toBe(false);
    const asProduct: ProductMeta = {
      id: deriveProductId(actor.tenantId, unverified.category, unverified.sku),
      tenantId: actor.tenantId,
      category: unverified.category,
      sku: unverified.sku,
      name: "generic descriptor",
      supplier: {
        id: unverified.supplierKey,
        isVerified: unverified.supplierVerified,
        status: "PENDING",
        deletedAt: null,
      },
      stockQuantity: unverified.capacity,
      reorderPoint: 0,
      avgDailyUsage: null,
      source: "FIXTURE",
    };
    expect(rankProduct(asProduct)).toBe("SCRAPED_NEVER_BINDABLE");

    const response = await POST(
      makeRequest({
        category: "F&B",
        publisherSlug: slug,
        rows: [
          {
            productId: asProduct.id,
            productSku: unverified.sku,
          },
        ],
      }),
      context()
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ created: 0, skipped: 1 });
    expect(m.itemUpsert).not.toHaveBeenCalled();
    expect(m.appendAuditEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-a",
        actionType: "REJECTED",
        changes: expect.objectContaining({ reason: "UNVERIFIABLE_SUPPLIER" }),
      }),
      expect.anything()
    );
  });
});
