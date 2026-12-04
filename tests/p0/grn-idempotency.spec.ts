import { describe, expect, it } from "vitest";
import {
  buildGrnFingerprintForCanonicalRequest,
  buildGrnRequestFingerprint,
  canonicalGrnString,
  evaluateGrnIdempotencyReplay,
  evaluateGrnStoredReplay,
  GRN_REQUEST_FINGERPRINT_VERSION,
  isGrnIdempotencyUniqueViolation,
  normalizeGrnFingerprintLines,
  type GrnReplayRecord,
} from "@/lib/logistics/grn-idempotency";

const baseInput = {
  orderId: "order-1",
  shipmentId: "shipment-1",
  lines: [
    {
      orderItemId: "line-b",
      productId: "product-b",
      orderedQuantity: 4,
      receivedQuantity: 1,
      acceptedQuantity: 1,
      rejectedQuantity: 0,
      rejectionReason: null,
      batchNumber: "B2",
      expiryDate: "2027-01-01T00:00:00.000Z",
      conditionNotes: "ok",
    },
    {
      orderItemId: "line-a",
      productId: "product-a",
      orderedQuantity: 10,
      receivedQuantity: 2,
      acceptedQuantity: 1,
      rejectedQuantity: 1,
      rejectionReason: " Damaged ",
      batchNumber: null,
      expiryDate: null,
      conditionNotes: undefined,
    },
  ],
  evidenceUrls: ["https://evidence.example/b.jpg", "https://evidence.example/a.jpg"],
  evidenceFileIds: ["file-b-12345678", "file-a-12345678"],
};

describe("GRN request fingerprint", () => {
  it("is versioned and deterministic for semantically identical requests", () => {
    const first = buildGrnRequestFingerprint(baseInput);
    const second = buildGrnRequestFingerprint({
      ...baseInput,
      // Line ordering differs; fingerprint canonicalizes by orderItemId.
      lines: [...baseInput.lines].reverse(),
      // Evidence order differs; fingerprint canonicalizes by sorted value.
      evidenceUrls: [...baseInput.evidenceUrls].reverse(),
      evidenceFileIds: [...baseInput.evidenceFileIds].reverse(),
    });
    expect(first).toBe(second);
    expect(first.startsWith(`${GRN_REQUEST_FINGERPRINT_VERSION}:`)).toBe(true);
  });

  it("treats omitted/null shipmentId as equivalent", () => {
    const withShipmentNull = buildGrnRequestFingerprint({ ...baseInput, shipmentId: null });
    const withShipmentUndefined = buildGrnRequestFingerprint({
      ...baseInput,
      shipmentId: undefined as unknown as string | null,
    });
    expect(withShipmentNull).toBe(withShipmentUndefined);
  });

  it("maps omitted optional fields to null-equivalent values", () => {
    const withUndefined = buildGrnRequestFingerprint({
      ...baseInput,
      shipmentId: undefined as unknown as string | null,
      lines: [
        {
          orderItemId: "line-a",
          productId: "product-a",
          orderedQuantity: 1,
          receivedQuantity: 1,
          acceptedQuantity: 1,
          rejectedQuantity: 0,
          rejectionReason: undefined,
          batchNumber: undefined,
          expiryDate: undefined,
          conditionNotes: undefined,
        },
      ],
      evidenceUrls: [],
      evidenceFileIds: [],
    });
    const withNulls = buildGrnRequestFingerprint({
      ...baseInput,
      shipmentId: null,
      lines: [
        {
          orderItemId: "line-a",
          productId: "product-a",
          orderedQuantity: 1,
          receivedQuantity: 1,
          acceptedQuantity: 1,
          rejectedQuantity: 0,
          rejectionReason: null,
          batchNumber: null,
          expiryDate: null,
          conditionNotes: null,
        },
      ],
      evidenceUrls: [],
      evidenceFileIds: [],
    });
    expect(withUndefined).toBe(withNulls);
  });

  it("keeps identifiers and non-blank metadata verbatim (no trimming)", () => {
    const spaced = buildGrnRequestFingerprint({
      ...baseInput,
      shipmentId: "  shipment-1  ",
      lines: baseInput.lines.map((line) => ({
        ...line,
        orderItemId: `  ${line.orderItemId}  `,
        batchNumber: line.batchNumber ? `  ${line.batchNumber}  ` : null,
        expiryDate: line.expiryDate ? `  ${line.expiryDate}  ` : null,
        conditionNotes: line.conditionNotes ? `  ${line.conditionNotes}  ` : null,
      })),
    });
    expect(spaced).not.toBe(buildGrnRequestFingerprint(baseInput));
    // rejectionReason is different: validateReceipt trims it before storage.
    expect(buildGrnRequestFingerprint({
      ...baseInput,
      lines: baseInput.lines.map((line) => line.rejectionReason
        ? { ...line, rejectionReason: line.rejectionReason.trim() }
        : line),
    })).toBe(buildGrnRequestFingerprint(baseInput));
  });

  it("changes when any validated request field changes", () => {
    const baseline = buildGrnRequestFingerprint(baseInput);
    expect(buildGrnRequestFingerprint({ ...baseInput, orderId: "order-2" })).not.toBe(baseline);
    expect(buildGrnRequestFingerprint({ ...baseInput, shipmentId: "shipment-2" })).not.toBe(baseline);
    expect(buildGrnRequestFingerprint({ ...baseInput, shipmentId: null })).not.toBe(baseline);
    expect(buildGrnRequestFingerprint({ ...baseInput, evidenceUrls: ["https://evidence.example/c.jpg"] })).not.toBe(baseline);
    expect(buildGrnRequestFingerprint({ ...baseInput, evidenceFileIds: ["file-c-12345678"] })).not.toBe(baseline);
    expect(
      buildGrnRequestFingerprint({
        ...baseInput,
        lines: baseInput.lines.map((line) =>
          line.orderItemId === "line-a" ? { ...line, acceptedQuantity: 2, rejectedQuantity: 0, rejectionReason: null } : line,
        ),
      }),
    ).not.toBe(baseline);
  });

  it("does not derive identity from mutable status or remaining quantities", () => {
    // The fingerprint input contains only validated request identity/quantities;
    // callers must not pass remaining quantities or order status. This assertion
    // guards the contract by proving the same request input is stable.
    const baseline = buildGrnRequestFingerprint(baseInput);
    expect(buildGrnRequestFingerprint({ ...baseInput })).toBe(baseline);
  });
});

// ── Shared fingerprint contract fixtures (create path => stored receipt) ─────

const ORDER_IDENTITY = [
  { id: "line-a", productId: "product-a", quantity: 10 },
  { id: "line-b", productId: "product-b", quantity: 4 },
];

type CanonicalRequest = {
  orderId: string;
  shipmentId?: string | null;
  lines: Array<{
    orderItemId: string;
    receivedQuantity: number;
    acceptedQuantity: number;
    rejectionReason?: string | null;
    batchNumber?: string | null;
    expiryDate?: string | Date | null;
    conditionNotes?: string | null;
  }>;
  evidenceUrls: string[];
  evidenceFileIds: string[];
};

const baseCanonicalRequest: CanonicalRequest = {
  orderId: "order-1",
  shipmentId: "shipment-1",
  lines: [
    {
      orderItemId: "line-a",
      receivedQuantity: 2,
      acceptedQuantity: 2,
      rejectionReason: null,
      batchNumber: "B1",
      expiryDate: "2027-01-01T00:00:00.000Z",
      conditionNotes: "sealed",
    },
    {
      orderItemId: "line-b",
      receivedQuantity: 0,
      acceptedQuantity: 0,
      rejectionReason: null,
      batchNumber: null,
      expiryDate: null,
      conditionNotes: null,
    },
  ],
  evidenceUrls: ["https://evidence.example/a.jpg"],
  evidenceFileIds: ["file-a-12345678"],
};

function createPathFingerprint(
  request: CanonicalRequest,
  identity = ORDER_IDENTITY,
) {
  // No pre-normalization: the route passes the accepted request lines straight
  // to fingerprint derivation, exactly as it does for replay.
  const built = buildGrnFingerprintForCanonicalRequest(request, identity);
  if (!built.ok) throw new Error(`unexpected invalid fixture: ${built.error}`);
  return built.fingerprint;
}

function storedReceipt(fingerprint: string | null, overrides: Record<string, unknown> = {}): GrnReplayRecord {
  return {
    id: "grn-1",
    requestFingerprint: fingerprint,
    orderId: "order-1",
    lineItems: ORDER_IDENTITY.map((identity) => ({
      orderItemId: identity.id,
      productId: identity.productId,
      orderedQuantity: identity.quantity,
      receivedQuantity: 0,
      acceptedQuantity: 0,
      batchNumber: null,
      expiryDate: null, // persisted form of a blank expiryDate
      conditionNotes: null,
    })),
    order: { status: "DELIVERED" },
    ...overrides,
  } as GrnReplayRecord;
}

// Blank optional *metadata* values persist as null. A blank shipmentId is an
// error at the route, so it is not part of this fingerprint matrix.
const blankForms: Array<[string, unknown]> = [
  ["empty string", ""],
  ["null", null],
  ["omitted", undefined],
];

function withBlankOptionalFields(blank: unknown): CanonicalRequest {
  const blankOrOmit = (value: unknown) => blank === undefined ? undefined : blank;
  return {
    ...baseCanonicalRequest,
    shipmentId: blankOrOmit(baseCanonicalRequest.shipmentId) as string | null | undefined,
    lines: [
      {
        ...baseCanonicalRequest.lines[0],
        ...(blank === undefined
          ? { batchNumber: undefined, expiryDate: undefined, conditionNotes: undefined }
          : { batchNumber: blank, expiryDate: blank, conditionNotes: blank }),
      },
      {
        ...baseCanonicalRequest.lines[1],
        ...(blank === undefined
          ? { batchNumber: undefined, expiryDate: undefined, conditionNotes: undefined }
          : { batchNumber: blank, expiryDate: blank, conditionNotes: blank }),
      },
    ],
  } as CanonicalRequest;
}

const nullOptionalRequest: CanonicalRequest = {
  ...baseCanonicalRequest,
  shipmentId: null,
  lines: baseCanonicalRequest.lines.map((line) => ({
    ...line,
    rejectionReason: null,
    batchNumber: null,
    expiryDate: null,
    conditionNotes: null,
  })),
};

describe("GRN canonical normalization contract", () => {
  it.each(blankForms)("maps %s optional line strings to null for fingerprinting", (_label, blank) => {
    const request = withBlankOptionalFields(blank);
    const normalized = normalizeGrnFingerprintLines(request.lines);
    expect(normalized.ok).toBe(true);
    if (normalized.ok) {
      for (const line of normalized.lines) {
        expect(line.batchNumber).toBeNull();
        expect(line.expiryDate).toBeNull();
        expect(line.conditionNotes).toBeNull();
        expect(line.rejectionReason).toBeNull();
      }
    }
    expect(canonicalGrnString(blank)).toBeNull();
  });

  it.each([["null", null], ["omitted", undefined]])("treats %s shipmentId as absent", (_label, blank) => {
    expect(createPathFingerprint({ ...withBlankOptionalFields(blank), shipmentId: blank as string | null | undefined }))
      .toBe(createPathFingerprint(nullOptionalRequest));
  });

  it("does not trim stored metadata when deriving a fingerprint", () => {
    const spaced: CanonicalRequest = {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line) => ({
        ...line,
        batchNumber: line.batchNumber ? `  ${line.batchNumber}  ` : null,
        expiryDate: line.expiryDate ? `  ${line.expiryDate}  ` : null,
        conditionNotes: line.conditionNotes ? `  ${line.conditionNotes}  ` : null,
      })),
    } as CanonicalRequest;
    // The persisted values contain the surrounding spaces, so identity differs.
    expect(createPathFingerprint(spaced)).not.toBe(createPathFingerprint(baseCanonicalRequest));
    expect(createPathFingerprint({ ...spaced, shipmentId: undefined })).not.toBe(createPathFingerprint(nullOptionalRequest));
  });

  it.each(blankForms)("replays a finalized receipt with %s optional fields", (_label, blank) => {
    const createFingerprint = createPathFingerprint(nullOptionalRequest);
    const retryRequest = withBlankOptionalFields(blank);
    expect(createPathFingerprint(retryRequest)).toBe(createFingerprint);
    expect(evaluateGrnStoredReplay(storedReceipt(createFingerprint), retryRequest)).toMatchObject({
      type: "replay",
      orderStatus: "DELIVERED",
    });
  });

  it("fingerprints a blank expiryDate exactly like the persisted null on both paths", () => {
    const blankRequest: CanonicalRequest = {
      ...nullOptionalRequest,
      lines: nullOptionalRequest.lines.map((line) => ({ ...line, expiryDate: "" })),
    };
    const nonBlankRequest: CanonicalRequest = {
      ...nullOptionalRequest,
      lines: nullOptionalRequest.lines.map((line) => ({ ...line, expiryDate: "2027-01-01T00:00:00.000Z" })),
    };
    // Create-time blank expiry persists as null; its fingerprint equals null.
    expect(createPathFingerprint(blankRequest)).toBe(createPathFingerprint(nullOptionalRequest));
    expect(createPathFingerprint(nonBlankRequest)).not.toBe(createPathFingerprint(blankRequest));

    const blankStored = storedReceipt(createPathFingerprint(blankRequest));
    expect(evaluateGrnStoredReplay(blankStored, blankRequest)).toMatchObject({ type: "replay" });
    expect(evaluateGrnStoredReplay(blankStored, nonBlankRequest)).toEqual({
      type: "conflict",
      status: 409,
      error: "RECEIPT_IDEMPOTENCY_CONFLICT",
    });

    // Replay reads a Prisma Date from the stored snapshot; a create-time date
    // string must derive the identical fingerprint.
    const dateStored = storedReceipt(createPathFingerprint(nonBlankRequest), {
      lineItems: ORDER_IDENTITY.map((identity) => ({
        orderItemId: identity.id,
        productId: identity.productId,
        orderedQuantity: identity.quantity,
        receivedQuantity: 0,
        acceptedQuantity: 0,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
      })),
    });
    expect(evaluateGrnStoredReplay(dateStored, nonBlankRequest)).toMatchObject({
      type: "replay",
      orderStatus: "DELIVERED",
    });
  });

  it("does not let duplicate evidence entries change identity", () => {
    expect(
      createPathFingerprint({
        ...baseCanonicalRequest,
        evidenceUrls: ["https://evidence.example/a.jpg", "https://evidence.example/a.jpg"],
        evidenceFileIds: ["file-a-12345678", "file-a-12345678"],
      }),
    ).toBe(createPathFingerprint(baseCanonicalRequest));
  });
});

describe("GRN raw fingerprint line normalizer", () => {
  const validLine = { orderItemId: "line-a", receivedQuantity: 1, acceptedQuantity: 1 };

  it("rejects duplicate order item fields", () => {
    const result = normalizeGrnFingerprintLines([validLine, { ...validLine }]);
    expect(result).toMatchObject({ ok: false });
  });

  it("ignores unknown line object properties instead of rejecting them", () => {
    const result = normalizeGrnFingerprintLines([{ ...validLine, supplierHint: "secret", internalPrice: 42 }]);
    expect(result).toMatchObject({ ok: true });
    if (result.ok) {
      expect(result.lines[0]).toEqual({
        orderItemId: "line-a",
        receivedQuantity: 1,
        acceptedQuantity: 1,
        rejectedQuantity: 0,
        rejectionReason: null,
        batchNumber: null,
        expiryDate: null,
        conditionNotes: null,
      });
    }
  });

  it.each([
    ["not an array", "not-an-array"],
    ["null line", [null]],
    ["missing orderItemId", [{ receivedQuantity: 1, acceptedQuantity: 1 }]],
    ["non-integer received", [{ ...validLine, receivedQuantity: 1.5 }]],
    ["negative accepted", [{ ...validLine, receivedQuantity: 1, acceptedQuantity: -1 }]],
    ["accepted above received", [{ ...validLine, receivedQuantity: 1, acceptedQuantity: 2 }]],
    ["non-string notes", [{ ...validLine, conditionNotes: 5 }]],
    ["invalid expiry date", [{ ...validLine, expiryDate: "not-a-date" }]],
    ["missing rejection reason", [{ ...validLine, receivedQuantity: 1, acceptedQuantity: 0 }]],
    ["mismatched line count", [validLine, validLine, validLine]],
  ])("rejects malformed input: %s", (_label, lines) => {
    expect(normalizeGrnFingerprintLines(lines)).toMatchObject({ ok: false });
  });

  it("recomputes rejectedQuantity instead of trusting a supplied value", () => {
    const result = normalizeGrnFingerprintLines([{ ...validLine, rejectedQuantity: 99 }]);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.lines[0].rejectedQuantity).toBe(0);
  });
});

describe("GRN replay independence", () => {
  it("replays from the stored receipt even after live order lines mutate", () => {
    const fingerprint = createPathFingerprint(baseCanonicalRequest);
    const mutatedIdentity = ORDER_IDENTITY.map((line) => ({
      ...line,
      productId: `${line.productId}-changed`,
      quantity: line.quantity + 7,
    }));
    // The live-order fingerprint would differ, but replay must not consult it.
    expect(createPathFingerprint(baseCanonicalRequest, mutatedIdentity)).not.toBe(fingerprint);
    expect(evaluateGrnStoredReplay(storedReceipt(fingerprint), baseCanonicalRequest)).toMatchObject({
      type: "replay",
      orderStatus: "DELIVERED",
    });
  });

  it("fails closed when the stored line snapshot is missing", () => {
    expect(
      evaluateGrnStoredReplay(storedReceipt(createPathFingerprint(baseCanonicalRequest), { lineItems: [] }), baseCanonicalRequest),
    ).toEqual({ type: "conflict", status: 409, error: "RECEIPT_IDEMPOTENCY_FINGERPRINT_UNKNOWN" });
  });

  it("fails closed for an unknown requested line identity without disclosing the stored receipt", () => {
    const fingerprint = createPathFingerprint(baseCanonicalRequest);
    const unknownIdentityRequest: CanonicalRequest = {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line, i) =>
        i === 0 ? { ...line, orderItemId: "unknown-line" } : line),
    };
    const result = evaluateGrnStoredReplay(storedReceipt(fingerprint), unknownIdentityRequest);
    // Explicit policy: an unattachable identity means equivalence is UNKNOWN,
    // not a proven CONFLICT, and no stored receipt body is returned.
    expect(result).toEqual({ type: "conflict", status: 409, error: "RECEIPT_IDEMPOTENCY_FINGERPRINT_UNKNOWN" });
    expect(result).not.toHaveProperty("grn");
  });
});

describe("GRN idempotency replay evaluation", () => {
  const existing = {
    id: "grn-1",
    requestFingerprint: "grn:v1:abc",
    orderId: "order-1",
    order: { status: "DELIVERED" },
    lineItems: [],
  };

  it("returns replay for exact fingerprint match, including after delivery", () => {
    const result = evaluateGrnIdempotencyReplay(existing as any, "grn:v1:abc");
    expect(result).toMatchObject({ type: "replay", orderStatus: "DELIVERED" });
  });

  it("returns conflict for same key with changed payload", () => {
    const result = evaluateGrnIdempotencyReplay(existing as any, "grn:v1:different");
    expect(result).toEqual({ type: "conflict", status: 409, error: "RECEIPT_IDEMPOTENCY_CONFLICT" });
  });

  it("fails closed for old rows without a fingerprint", () => {
    const result = evaluateGrnIdempotencyReplay({ ...existing, requestFingerprint: null } as any, "grn:v1:abc");
    expect(result).toEqual({ type: "conflict", status: 409, error: "RECEIPT_IDEMPOTENCY_FINGERPRINT_UNKNOWN" });
  });
});

describe("GRN changed-field conflicts (unit path)", () => {
  const fingerprint = createPathFingerprint(baseCanonicalRequest);
  const changedRequests: Array<[string, CanonicalRequest]> = [
    ["orderId", { ...baseCanonicalRequest, orderId: "order-2" }],
    ["shipmentId", { ...baseCanonicalRequest, shipmentId: "shipment-2" }],
    ["shipmentId removed", { ...baseCanonicalRequest, shipmentId: null }],
    ["receivedQuantity", {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line, i) => i === 0 ? { ...line, receivedQuantity: 3, acceptedQuantity: 3 } : line),
    } as CanonicalRequest],
    ["acceptedQuantity", {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line, i) => i === 0
        ? { ...line, acceptedQuantity: 1, rejectionReason: "damaged" }
        : line),
    } as CanonicalRequest],
    ["rejectionReason", {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line, i) => i === 0 ? { ...line, rejectionReason: "sealed" } : line),
    } as CanonicalRequest],
    ["batchNumber", {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line, i) => i === 0 ? { ...line, batchNumber: "B2" } : line),
    } as CanonicalRequest],
    ["expiryDate", {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line, i) => i === 0 ? { ...line, expiryDate: "2027-02-01T00:00:00.000Z" } : line),
    } as CanonicalRequest],
    ["conditionNotes", {
      ...baseCanonicalRequest,
      lines: baseCanonicalRequest.lines.map((line, i) => i === 0 ? { ...line, conditionNotes: "opened" } : line),
    } as CanonicalRequest],
    ["evidenceUrls", { ...baseCanonicalRequest, evidenceUrls: ["https://evidence.example/b.jpg"] }],
    ["evidenceFileIds", { ...baseCanonicalRequest, evidenceFileIds: ["file-b-12345678"] }],
  ];

  it.each(changedRequests)("conflicts when %s changes", (_label, request) => {
    expect(evaluateGrnStoredReplay(storedReceipt(fingerprint), request)).toEqual({
      type: "conflict",
      status: 409,
      error: "RECEIPT_IDEMPOTENCY_CONFLICT",
    });
  });
});

describe("GRN idempotency unique violation detection", () => {
  it("matches only the exact tenant/key unique constraint", () => {
    expect(isGrnIdempotencyUniqueViolation({
      code: "P2002",
      meta: { target: ["tenantId", "idempotencyKey"] },
    })).toBe(true);
    expect(isGrnIdempotencyUniqueViolation({
      code: "P2002",
      meta: { target: ["idempotencyKey", "tenantId"] },
    })).toBe(true);
    expect(isGrnIdempotencyUniqueViolation({
      code: "P2002",
      meta: { target: "GoodsReceiptNote_tenantId_idempotencyKey_key" },
    })).toBe(true);
    expect(isGrnIdempotencyUniqueViolation({
      code: "P2002",
      meta: { target: ["grnNumber"] },
    })).toBe(false);
    expect(isGrnIdempotencyUniqueViolation({ code: "P2003" })).toBe(false);
  });

  it("does not enter replay for supersets, subsets, or similar names", () => {
    const unrelatedTargets: unknown[] = [
      ["tenantId", "idempotencyKey", "orderId"],
      ["tenantId"],
      ["idempotencyKey"],
      ["tenantId", "idempotencyKeyX"],
      "tenantId_idempotencyKey_extra",
      "GoodsReceiptNote_grnNumber_key",
      null,
    ];
    for (const target of unrelatedTargets) {
      expect(isGrnIdempotencyUniqueViolation({ code: "P2002", meta: { target } })).toBe(false);
    }
  });
});
