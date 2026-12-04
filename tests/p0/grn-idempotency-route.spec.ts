import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({
  actor: vi.fn(),
  permission: vi.fn(),
  transaction: vi.fn(),
  audit: vi.fn(),
  ledger: vi.fn(),
  txExecuteRaw: vi.fn(),
  txOrderFindFirst: vi.fn(),
  txGrnFindFirst: vi.fn(),
  txShipmentFindFirst: vi.fn(),
  txGrnLineFindMany: vi.fn(),
  txInvoiceFindFirst: vi.fn(),
  txEvidenceFileFindMany: vi.fn(),
  txGrnCreate: vi.fn(),
  txEvidenceCreate: vi.fn(),
  txOrderItemUpdate: vi.fn(),
  txOrderUpdateMany: vi.fn(),
  prismaGrnFindFirst: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: m.transaction,
    goodsReceiptNote: { findFirst: m.prismaGrnFindFirst },
  },
}));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/procurement/network-transaction-ledger", () => ({ appendNetworkTransactionEvent: m.ledger }));

import { POST } from "@/app/api/v2/grn/route";

const baseOrder = {
  id: "order-1",
  tenantId: "hotel-a",
  hotelId: "hotel-a",
  supplierId: "supplier-a",
  paymentGuaranteed: true,
  status: "IN_TRANSIT",
  items: [
    { id: "line-a", productId: "product-a", quantity: 10, receivedQuantity: 0 },
    { id: "line-b", productId: "product-b", quantity: 4, receivedQuantity: 0 },
  ],
};

const baseBody = {
  orderId: "order-1",
  shipmentId: "shipment-1",
  lines: [
    { orderItemId: "line-a", receivedQuantity: 3, acceptedQuantity: 3 },
    { orderItemId: "line-b", receivedQuantity: 0, acceptedQuantity: 0 },
  ],
  evidenceUrls: ["https://evidence.example/receipt.jpg"],
  evidenceFileIds: ["file12345678"],
};

const fullBody = {
  ...baseBody,
  lines: [
    { orderItemId: "line-a", receivedQuantity: 10, acceptedQuantity: 10 },
    { orderItemId: "line-b", receivedQuantity: 4, acceptedQuantity: 4 },
  ],
};

function receiptRequest(body: Record<string, unknown> = baseBody, idempotencyKey = "receipt-key-001") {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (idempotencyKey) headers["x-idempotency-key"] = idempotencyKey;
  return new Request("https://hotelsvendors.com/api/v2/grn", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function makeTx() {
  return {
    $executeRaw: m.txExecuteRaw,
    order: { findFirst: m.txOrderFindFirst, updateMany: m.txOrderUpdateMany },
    goodsReceiptNote: { findFirst: m.txGrnFindFirst, create: m.txGrnCreate },
    shipment: { findFirst: m.txShipmentFindFirst },
    grnLineItem: { findMany: m.txGrnLineFindMany },
    invoice: { findFirst: m.txInvoiceFindFirst },
    receiptEvidenceFile: { findMany: m.txEvidenceFileFindMany },
    evidenceRecord: { create: m.txEvidenceCreate },
    orderItem: { update: m.txOrderItemUpdate },
  };
}

function bodyWithBlankOptionalFields(blank: unknown): Record<string, unknown> {
  const optional = blank === undefined ? {} : {
    batchNumber: blank,
    expiryDate: blank,
    conditionNotes: blank,
  };
  // A supplied blank shipmentId is an error under the original contract, so
  // only the line metadata is blanked here; the shipment stays valid/absent.
  const withShipment = blank === undefined
    ? Object.fromEntries(Object.entries(fullBody).filter(([key]) => key !== "shipmentId"))
    : { ...fullBody };
  return {
    ...withShipment,
    lines: fullBody.lines.map((line) => ({ ...line, ...optional })),
  };
}

function existingReplayGrn(overrides: Record<string, unknown> = {}) {
  return {
    id: "grn-existing",
    grnNumber: "GRN-EXISTING",
    status: "ACCEPTED",
    orderId: "order-1",
    hotelId: "hotel-a",
    supplierId: "supplier-a",
    tenantId: "hotel-a",
    receivedById: "receiver-a",
    shipmentId: "shipment-1",
    idempotencyKey: "receipt-key-001",
    requestFingerprint: overrides.requestFingerprint ?? "grn:v1:expected",
    createdAt: new Date("2026-11-24T00:00:00.000Z"),
    updatedAt: new Date("2026-11-24T00:00:00.000Z"),
    deletedAt: null,
    lineItems: [
      {
        id: "gli-1",
        orderItemId: "line-a",
        productId: "product-a",
        orderedQuantity: 10,
        receivedQuantity: 3,
        acceptedQuantity: 3,
        rejectedQuantity: 0,
        rejectionReason: null,
        batchNumber: null,
        expiryDate: null,
        conditionNotes: null,
      },
      {
        id: "gli-2",
        orderItemId: "line-b",
        productId: "product-b",
        orderedQuantity: 4,
        receivedQuantity: 0,
        acceptedQuantity: 0,
        rejectedQuantity: 0,
        rejectionReason: null,
        batchNumber: null,
        expiryDate: null,
        conditionNotes: null,
      },
    ],
    order: { status: "PARTIALLY_DELIVERED" },
    ...overrides,
  };
}

/** Build the stored-receipt fixture from a real create call, never a hand-built hash. */
function storedGrnFromCreate(data: any, overrides: Record<string, unknown> = {}) {
  return existingReplayGrn({
    requestFingerprint: data.requestFingerprint,
    orderId: data.orderId,
    hotelId: data.hotelId,
    supplierId: data.supplierId,
    tenantId: data.tenantId,
    idempotencyKey: data.idempotencyKey ?? "receipt-key-001",
    shipmentId: data.shipmentId,
    lineItems: data.lineItems.create.map((line: any, i: number) => ({
      id: `gli-${i}`,
      orderItemId: line.orderItemId,
      productId: line.productId,
      orderedQuantity: line.orderedQuantity,
      receivedQuantity: line.receivedQuantity,
      acceptedQuantity: line.acceptedQuantity,
      rejectedQuantity: line.rejectedQuantity,
      rejectionReason: line.rejectionReason,
      batchNumber: line.batchNumber,
      expiryDate: line.expiryDate,
      conditionNotes: line.conditionNotes,
    })),
    ...overrides,
  });
}

function createData(index = 0) {
  return m.txGrnCreate.mock.calls[index][0].data;
}

function resetMocks() {
  vi.resetAllMocks();
  m.actor.mockResolvedValue({ id: "receiver-a", tenantId: "hotel-a", platformRole: "HOTEL", role: "RECEIVING_CLERK" });
  m.permission.mockResolvedValue(undefined);
  m.audit.mockResolvedValue("audit-1");
  m.ledger.mockResolvedValue(undefined);
  m.txExecuteRaw.mockResolvedValue(1);
  m.txOrderFindFirst.mockResolvedValue(baseOrder);
  m.txGrnFindFirst.mockResolvedValue(null);
  m.txShipmentFindFirst.mockResolvedValue({ id: "shipment-1" });
  m.txGrnLineFindMany.mockResolvedValue([]);
  m.txInvoiceFindFirst.mockResolvedValue({ id: "invoice-1" });
  m.txEvidenceFileFindMany.mockResolvedValue([{ id: "file12345678", sha256: "hash-file" }]);
  m.txEvidenceCreate.mockImplementation(async ({ data }: any) => ({ id: `ev-${data.sourceReference || "url"}` }));
  m.txGrnCreate.mockImplementation(async ({ data }: any) => ({
    id: "grn-created",
    grnNumber: data.grnNumber,
    status: data.status,
    orderId: data.orderId,
    hotelId: data.hotelId,
    supplierId: data.supplierId,
    tenantId: data.tenantId,
    receivedById: data.receivedById,
    shipmentId: data.shipmentId,
    idempotencyKey: data.idempotencyKey,
    requestFingerprint: data.requestFingerprint,
    lineItems: data.lineItems.create.map((line: any, i: number) => ({ id: `gli-${i}`, ...line })),
  }));
  m.txOrderItemUpdate.mockResolvedValue({});
  m.txOrderUpdateMany.mockResolvedValue({ count: 1 });
  m.transaction.mockImplementation(async (callback: (tx: unknown) => unknown) => callback(makeTx()));
}

describe("GRN idempotency route", () => {
  beforeEach(resetMocks);

  it("exact replay returns original receipt with 200/idempotent and no writes", async () => {
    // First compute the real fingerprint by making one create, then replay with same body.
    const first = await POST(receiptRequest());
    expect(first.status).toBe(201);
    const createdBody = await first.json();
    const created = createData();
    const fingerprint = created.requestFingerprint;
    expect(typeof fingerprint).toBe("string");

    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created, {
      order: { status: "PARTIALLY_DELIVERED" },
    }));

    const replay = await POST(receiptRequest());
    expect(replay.status).toBe(200);
    const body = await replay.json();
    expect(body.idempotent).toBe(true);
    expect(body.orderStatus).toBe("PARTIALLY_DELIVERED");
    expect(body.grn.id).toBe("grn-existing");
    expect(body.grn).not.toHaveProperty("supplierId");
    expect(body.grn).not.toHaveProperty("order");
    expect(body.grn).not.toHaveProperty("requestFingerprint");
    expect(m.txGrnCreate).not.toHaveBeenCalled();
    expect(m.txEvidenceCreate).not.toHaveBeenCalled();
    expect(m.txOrderItemUpdate).not.toHaveBeenCalled();
    expect(m.txOrderUpdateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.ledger).not.toHaveBeenCalled();
    // Response shape keeps public client contract fields.
    expect(createdBody.grn).toHaveProperty("grnNumber");
    expect(body.grn).toHaveProperty("grnNumber");
  });

  it("same key with changed payload returns stable 409 conflict with no writes or receipt disclosure", async () => {
    const first = await POST(receiptRequest());
    expect(first.status).toBe(201);
    const created = createData();
    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));

    const response = await POST(receiptRequest({ ...baseBody, lines: [{ orderItemId: "line-a", receivedQuantity: 4, acceptedQuantity: 4 }, { orderItemId: "line-b", receivedQuantity: 0, acceptedQuantity: 0 }] }));
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body).toEqual({ error: "RECEIPT_IDEMPOTENCY_CONFLICT" });
    expect(body).not.toHaveProperty("grn");
    expect(m.txGrnCreate).not.toHaveBeenCalled();
    expect(m.txEvidenceCreate).not.toHaveBeenCalled();
    expect(m.txOrderItemUpdate).not.toHaveBeenCalled();
    expect(m.txOrderUpdateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.ledger).not.toHaveBeenCalled();
  });

  it("old row without fingerprint fails closed", async () => {
    m.txGrnFindFirst.mockResolvedValue(existingReplayGrn({ requestFingerprint: null }));

    const response = await POST(receiptRequest());
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "RECEIPT_IDEMPOTENCY_FINGERPRINT_UNKNOWN" });
    expect(m.txGrnCreate).not.toHaveBeenCalled();
  });

  it("an unknown requested line identity fails closed without receipt disclosure", async () => {
    const first = await POST(receiptRequest());
    expect(first.status).toBe(201);
    const created = createData();

    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));
    const unknownLineBody = {
      ...baseBody,
      lines: [{ ...baseBody.lines[0], orderItemId: "line-unknown" }, baseBody.lines[1]],
    };
    const response = await POST(receiptRequest(unknownLineBody));
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body).toEqual({ error: "RECEIPT_IDEMPOTENCY_FINGERPRINT_UNKNOWN" });
    expect(body).not.toHaveProperty("grn");
    expect(body).not.toHaveProperty("lineItems");
    expect(m.txGrnCreate).not.toHaveBeenCalled();
  });

  it("P2002 tenant/key unique is replay only on exact fingerprint match", async () => {
    // Capture fingerprint from a normal create.
    m.txEvidenceFileFindMany.mockResolvedValue([]);
    const first = await POST(receiptRequest({ ...baseBody, evidenceFileIds: [] }));
    expect(first.status).toBe(201);
    const created = createData();

    resetMocks();
    m.txEvidenceFileFindMany.mockResolvedValue([]);
    const p2002 = Object.assign(new Error("Unique constraint"), { code: "P2002", meta: { target: ["tenantId", "idempotencyKey"] } });
    m.txGrnCreate.mockRejectedValue(p2002);
    m.prismaGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));

    const response = await POST(receiptRequest({ ...baseBody, evidenceFileIds: [] }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.idempotent).toBe(true);
    expect(body.grn.id).toBe("grn-existing");
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.ledger).not.toHaveBeenCalled();
  });

  it("P2002 tenant/key unique with different fingerprint returns conflict, no receipt disclosure", async () => {
    m.txEvidenceFileFindMany.mockResolvedValue([]);
    const first = await POST(receiptRequest({ ...baseBody, evidenceFileIds: [] }));
    expect(first.status).toBe(201);
    const created = createData();

    resetMocks();
    m.txEvidenceFileFindMany.mockResolvedValue([]);
    const p2002 = Object.assign(new Error("Unique constraint"), { code: "P2002", meta: { target: ["tenantId", "idempotencyKey"] } });
    m.txGrnCreate.mockRejectedValue(p2002);
    m.prismaGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));

    const changed = { ...baseBody, evidenceFileIds: [] as string[], shipmentId: "shipment-2" };
    const response = await POST(receiptRequest(changed));
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body).toEqual({ error: "RECEIPT_IDEMPOTENCY_CONFLICT" });
    expect(body).not.toHaveProperty("grn");
  });

  it.each([
    ["other constraint", ["grnNumber"]],
    ["superset of key fields", ["tenantId", "idempotencyKey", "orderId"]],
    ["partial key fields", ["tenantId"]],
  ])("P2002 from %s is not treated as replay", async (_label, target) => {
    const p2002 = Object.assign(new Error("Unique constraint"), { code: "P2002", meta: { target } });
    m.txGrnCreate.mockRejectedValue(p2002);

    const response = await POST(receiptRequest({ ...baseBody, evidenceFileIds: [] }));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "RECEIPT_COULD_NOT_BE_RECORDED" });
    expect(m.prismaGrnFindFirst).not.toHaveBeenCalled();
  });

  it("null/absent idempotency key keeps current create behavior", async () => {
    const response = await POST(receiptRequest({ ...baseBody, evidenceFileIds: [] }, ""));
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.idempotent).toBe(false);
    expect(m.txGrnFindFirst).not.toHaveBeenCalled();
  });

  // ── Negative authorization / validation paths ───────────────────────────────

  it.each([
    ["missing auth", null, 401, "UNAUTHENTICATED"],
    ["wrong platform role", { id: "receiver-a", tenantId: "hotel-a", platformRole: "SUPPLIER", role: "OWNER" }, 403, "RECEIVING_ROLE_REQUIRED"],
    ["wrong receiving role", { id: "receiver-a", tenantId: "hotel-a", platformRole: "HOTEL", role: "DEPARTMENT_HEAD" }, 403, "RECEIVING_ROLE_REQUIRED"],
    ["missing permission", "permission-denied", 403, "RECEIPT_PERMISSION_REQUIRED"],
  ])("negative: %s", async (_label, actor, status, error) => {
    if (actor === "permission-denied") {
      m.permission.mockRejectedValue(new PermissionDeniedError("denied"));
    } else {
      m.actor.mockResolvedValue(actor);
    }
    const response = await POST(receiptRequest());
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(m.transaction).not.toHaveBeenCalled();
    expect(m.txGrnCreate).not.toHaveBeenCalled();
  });

  it("negative: wrong tenant cannot read or replay another tenant's receipt", async () => {
    m.actor.mockResolvedValue({ id: "receiver-b", tenantId: "hotel-b", platformRole: "HOTEL", role: "RECEIVING_CLERK" });
    // The tenant filter is part of the real Prisma query; emulate it here.
    m.txOrderFindFirst.mockImplementation(async ({ where }: any) => where.tenantId === "hotel-b" ? null : baseOrder);
    m.txGrnFindFirst.mockImplementation(async ({ where }: any) => where.tenantId === "hotel-a" ? existingReplayGrn() : null);

    const response = await POST(receiptRequest());
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "ORDER_NOT_FOUND" });
    expect(m.txGrnFindFirst).not.toHaveBeenCalled();
    expect(m.txGrnCreate).not.toHaveBeenCalled();
  });

  it.each(["abc", "!receipt-key-001", "-receipt-key-001"])(
    "negative: malformed idempotency key %s is rejected before any database work",
    async (key) => {
      // One Request carrying BOTH the base body and the malformed key; passing
      // the key as a second POST argument would be ignored by POST's signature.
      const response = await POST(receiptRequest(baseBody, key));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "RECEIPT_IDEMPOTENCY_KEY_INVALID" });
      expect(m.transaction).not.toHaveBeenCalled();
      expect(m.txGrnCreate).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["empty string", ""],
    ["null", null],
    ["non-string", 42],
  ])("negative: supplied %s shipmentId is rejected as invalid", async (_label, shipmentId) => {
    const response = await POST(receiptRequest({ ...baseBody, shipmentId }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "shipmentId must be a non-empty string when provided." });
    expect(m.transaction).not.toHaveBeenCalled();
    expect(m.txGrnCreate).not.toHaveBeenCalled();
  });

  it("ignores unknown extra properties on request lines", async () => {
    const body = {
      ...baseBody,
      lines: baseBody.lines.map((line) => ({ ...line, supplierHint: "secret", internalPrice: 42 })),
    };
    const first = await POST(receiptRequest(body));
    expect(first.status).toBe(201);
    const created = createData();
    expect(created.lineItems.create[0]).not.toHaveProperty("supplierHint");
    expect(created.lineItems.create[0]).not.toHaveProperty("internalPrice");

    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));
    const replay = await POST(receiptRequest(body));
    expect(replay.status).toBe(200);
    expect((await replay.json()).idempotent).toBe(true);
  });

  // ── Full-receipt create + identical retry, including blank optional fields ──

  const blankForms: Array<[string, unknown]> = [
    ["empty string", ""],
    ["null", null],
    ["omitted", undefined],
  ];

  it.each(blankForms)("full receipt plus identical retry with blank %s expiryDate after delivery", async (_label, blank) => {
    const body = bodyWithBlankOptionalFields(blank);
    const first = await POST(receiptRequest(body));
    expect(first.status).toBe(201);
    const firstBody = await first.json();
    expect(firstBody.orderStatus).toBe("DELIVERED");
    expect(firstBody.idempotent).toBe(false);
    const created = createData();
    expect(created.requestFingerprint).toMatch(/^grn:v1:/);
    // Original persistence contract: `value || null` / `value ? new Date(value) : null`.
    expect(created.shipmentId).toBe(blank === undefined ? null : "shipment-1");
    for (const line of created.lineItems.create) {
      expect(line.batchNumber).toBeNull();
      expect(line.expiryDate).toBeNull();
      expect(line.conditionNotes).toBeNull();
      expect(line.rejectionReason).toBeNull();
    }

    resetMocks();
    // Carry the ACTUAL post-create state into the retry: the first receipt
    // delivered the order and updated both received totals. Product identities
    // are also mutated to prove replay uses the stored receipt line snapshot.
    const deliveredOrder = {
      ...baseOrder,
      status: "DELIVERED",
      items: baseOrder.items.map((item, i) => ({
        ...item,
        productId: `${item.productId}-changed`,
        quantity: item.quantity + 7,
        receivedQuantity: i === 0 ? 10 : 4,
      })),
    };
    m.txOrderFindFirst.mockResolvedValue(deliveredOrder);
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created, { order: { status: "DELIVERED" } }));

    const replay = await POST(receiptRequest(body));
    expect(m.txOrderFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "order-1", tenantId: "hotel-a", deletedAt: null },
    }));
    expect(replay.status).toBe(200);
    const replayBody = await replay.json();
    expect(replayBody).toMatchObject({ idempotent: true, orderStatus: "DELIVERED" });
    expect(replayBody.grn.id).toBe("grn-existing");
    expect(m.txGrnCreate).not.toHaveBeenCalled();
    expect(m.txGrnLineFindMany).not.toHaveBeenCalled();
    expect(m.txOrderItemUpdate).not.toHaveBeenCalled();
    expect(m.txOrderUpdateMany).not.toHaveBeenCalled();
  });

  it("persists metadata exactly as supplied (untrimmed) and replays identically", async () => {
    const body = {
      ...fullBody,
      shipmentId: "  shipment-1  ",
      lines: fullBody.lines.map((line) => ({
        ...line,
        batchNumber: "  B1  ",
        // Dates are parsed by the original `new Date(value)` path; whitespace
        // is not a valid date. Only string metadata and identifiers stay untrimmed.
        expiryDate: "2027-01-01T00:00:00.000Z",
        conditionNotes: "  sealed  ",
      })),
    };
    const first = await POST(receiptRequest(body));
    expect(first.status).toBe(201);
    expect(m.txShipmentFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: "  shipment-1  " }),
    }));
    const created = createData();
    expect(created.shipmentId).toBe("  shipment-1  ");
    expect(created.lineItems.create[0]).toMatchObject({
      batchNumber: "  B1  ",
      conditionNotes: "  sealed  ",
    });
    expect(created.lineItems.create[0].expiryDate.toISOString()).toBe("2027-01-01T00:00:00.000Z");

    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created, { order: { status: "DELIVERED" } }));
    const replay = await POST(receiptRequest(body));
    expect(replay.status).toBe(200);
    expect((await replay.json()).idempotent).toBe(true);
  });

  it("persists the validator-trimmed rejectionReason and fingerprints it identically on retry", async () => {
    const body = {
      ...baseBody,
      lines: [
        { ...baseBody.lines[0], acceptedQuantity: 2, rejectionReason: "  damaged  " },
        baseBody.lines[1],
      ],
    };
    const first = await POST(receiptRequest(body));
    expect(first.status).toBe(201);
    const created = createData();
    expect(created.lineItems.create[0].rejectionReason).toBe("damaged");

    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));
    const replay = await POST(receiptRequest(body));
    expect(replay.status).toBe(200);
    expect((await replay.json()).idempotent).toBe(true);
  });

  // ── Order-2 fixture with a real stored fingerprint ──────────────────────────

  it("uses a properly scoped order-2 fixture for replay and conflicts with order-1", async () => {
    // Same tenant, different order: the scoped lookup must actually return the
    // order-2 row, not the default order-1/baseOrder fixture.
    const order2 = { ...baseOrder, id: "order-2" };
    m.txOrderFindFirst.mockResolvedValue(order2);
    const first = await POST(receiptRequest({ ...baseBody, orderId: "order-2" }));
    expect(first.status).toBe(201);
    expect(m.txOrderFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "order-2", tenantId: "hotel-a", deletedAt: null },
    }));
    const created = createData();
    expect(created.orderId).toBe("order-2");
    expect(created.requestFingerprint).toMatch(/^grn:v1:/);

    resetMocks();
    m.txOrderFindFirst.mockResolvedValue(order2);
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created, {
      orderId: "order-2",
      order: { status: "PARTIALLY_DELIVERED" },
    }));
    const replay = await POST(receiptRequest({ ...baseBody, orderId: "order-2" }));
    expect(m.txOrderFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "order-2", tenantId: "hotel-a", deletedAt: null },
    }));
    expect(replay.status).toBe(200);
    expect(await replay.json()).toMatchObject({ idempotent: true, orderStatus: "PARTIALLY_DELIVERED" });

    // The same key bound to order-2 must not replay for order-1; both are
    // derived from the real create-path fingerprint, not a sentinel hash.
    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created, { orderId: "order-2" }));
    const wrongOrder = await POST(receiptRequest());
    expect(wrongOrder.status).toBe(409);
    expect(await wrongOrder.json()).toEqual({ error: "RECEIPT_IDEMPOTENCY_CONFLICT" });
    expect(m.txGrnCreate).not.toHaveBeenCalled();
  });

  // ── Changed-field conflicts at the route level (both replay branches) ────────

  const changedBodies: Array<[string, Record<string, unknown>]> = [
    ["shipmentId", { ...baseBody, shipmentId: "shipment-2" }],
    [
      "shipmentId omitted",
      Object.fromEntries(Object.entries(baseBody).filter(([key]) => key !== "shipmentId")),
    ],
    ["receivedQuantity", { ...baseBody, lines: [{ orderItemId: "line-a", receivedQuantity: 4, acceptedQuantity: 4 }, baseBody.lines[1]] }],
    ["acceptedQuantity", { ...baseBody, lines: [{ orderItemId: "line-a", receivedQuantity: 3, acceptedQuantity: 2, rejectionReason: "damaged" }, baseBody.lines[1]] }],
    ["batchNumber", { ...baseBody, lines: [{ ...baseBody.lines[0], batchNumber: "B2" }, baseBody.lines[1]] }],
    ["expiryDate", { ...baseBody, lines: [{ ...baseBody.lines[0], expiryDate: "2027-01-01T00:00:00.000Z" }, baseBody.lines[1]] }],
    ["conditionNotes", { ...baseBody, lines: [{ ...baseBody.lines[0], conditionNotes: "opened" }, baseBody.lines[1]] }],
    ["rejectionReason", { ...baseBody, lines: [{ ...baseBody.lines[0], acceptedQuantity: 2, rejectionReason: "damaged" }, baseBody.lines[1]] }],
    ["evidenceUrls", { ...baseBody, evidenceUrls: ["https://evidence.example/other.jpg"] }],
    ["evidenceFileIds", { ...baseBody, evidenceFileIds: [] }],
  ];

  it.each(changedBodies)("route conflicts when %s changes on ordinary replay and P2002 recovery", async (_label, body) => {
    // Build the stored receipt from a real create of the baseline payload.
    const first = await POST(receiptRequest());
    expect(first.status).toBe(201);
    const created = createData();

    // Branch 1: existing receipt found by the in-transaction replay lookup.
    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));
    const ordinary = await POST(receiptRequest(body));
    expect(ordinary.status).toBe(409);
    expect(await ordinary.json()).toEqual({ error: "RECEIPT_IDEMPOTENCY_CONFLICT" });
    expect(m.txGrnCreate).not.toHaveBeenCalled();
    expect(m.txEvidenceCreate).not.toHaveBeenCalled();
    expect(m.txOrderItemUpdate).not.toHaveBeenCalled();
    expect(m.txOrderUpdateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.ledger).not.toHaveBeenCalled();

    // Branch 2: exact unique violation on insert, then the recovery lookup.
    // This is mock-level branch coverage, not a claim of real DB contention or
    // a rollback; the thrown P2002 stands in for the constraint violation.
    resetMocks();
    const p2002 = Object.assign(new Error("Unique constraint"), { code: "P2002", meta: { target: ["tenantId", "idempotencyKey"] } });
    m.txGrnCreate.mockRejectedValue(p2002);
    m.prismaGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));
    const recovery = await POST(receiptRequest(body));
    expect(recovery.status).toBe(409);
    expect(await recovery.json()).toEqual({ error: "RECEIPT_IDEMPOTENCY_CONFLICT" });
    expect(m.prismaGrnFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { tenantId: "hotel-a", idempotencyKey: "receipt-key-001", deletedAt: null },
    }));
    expect(m.txEvidenceCreate).not.toHaveBeenCalled();
    expect(m.txOrderItemUpdate).not.toHaveBeenCalled();
    expect(m.txOrderUpdateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.ledger).not.toHaveBeenCalled();
  });

  it("replays reordered lines without conflict (canonical line order)", async () => {
    const first = await POST(receiptRequest());
    expect(first.status).toBe(201);
    const created = createData();

    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created));
    const reordered = { ...baseBody, lines: [...baseBody.lines].reverse() };
    const replay = await POST(receiptRequest(reordered));
    expect(replay.status).toBe(200);
    expect((await replay.json()).idempotent).toBe(true);
  });

  // ── Invariance of side effects ──────────────────────────────────────────────

  it("replay does not change quantity totals, evidence, audit entries or ledger counts", async () => {
    const first = await POST(receiptRequest(fullBody));
    expect(first.status).toBe(201);
    const created = createData();
    expect(m.txOrderItemUpdate).toHaveBeenCalledTimes(2);
    expect(m.txOrderUpdateMany).toHaveBeenCalledTimes(1);
    expect(m.txEvidenceCreate).toHaveBeenCalledTimes(2);
    expect(m.audit).toHaveBeenCalledTimes(2);
    expect(m.ledger).toHaveBeenCalledTimes(1);

    resetMocks();
    m.txGrnFindFirst.mockResolvedValue(storedGrnFromCreate(created, { order: { status: "DELIVERED" } }));
    const replay = await POST(receiptRequest(fullBody));
    expect(replay.status).toBe(200);
    const replayBody = await replay.json();
    expect(replayBody).toMatchObject({ idempotent: true, orderStatus: "DELIVERED" });

    expect(m.txGrnCreate).not.toHaveBeenCalled();
    expect(m.txGrnLineFindMany).not.toHaveBeenCalled();
    expect(m.txOrderItemUpdate).not.toHaveBeenCalled();
    expect(m.txOrderUpdateMany).not.toHaveBeenCalled();
    expect(m.txEvidenceCreate).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.ledger).not.toHaveBeenCalled();
  });
});
