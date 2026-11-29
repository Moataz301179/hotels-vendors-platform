import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getActor: vi.fn(),
  requirePermission: vi.fn(),
  orderFindMany: vi.fn(),
  invoiceFindMany: vi.fn(),
  stockFindMany: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));
vi.mock("@/lib/auth/rbac", () => ({
  requirePermission: m.requirePermission,
  PermissionDeniedError: class PermissionDeniedError extends Error {},
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findMany: m.orderFindMany },
    invoice: { findMany: m.invoiceFindMany },
    supplierStock: { findMany: m.stockFindMany },
  },
}));

import { POST as postInvoices } from "@/app/api/v1/erp/export/invoices/route";
import { POST as postOrders } from "@/app/api/v1/erp/export/orders/route";
import { POST as postStock } from "@/app/api/v1/erp/export/stock-levels/route";
import { POST as postProducts } from "@/app/api/v1/erp/pull/products/route";
import { POST as postSuppliers } from "@/app/api/v1/erp/pull/suppliers/route";
import { ERP_CONNECTOR_STUBS } from "@/lib/erp/adapters";
import { erpFingerprint, resetErpIdempotencyStore } from "@/lib/erp/idempotency";
import {
  buildInvoicePushPayload,
  buildOrderPushPayload,
  buildStockLevelPushPayload,
} from "@/lib/erp/payloads";
import type { ErpConnector } from "@/lib/erp/types";

const TENANT = "tenant-a";
const KEY = "idem-00000001";

function orderRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "order-1",
    orderNumber: "PO-1001",
    status: "CONFIRMED",
    currency: "EGP",
    hotelId: "hotel-1",
    supplierId: "supplier-1",
    tenantId: overrides.tenantId ?? TENANT,
    poNumber: "PO-1001",
    paymentGuaranteed: true,
    subtotal: "100.00",
    total: "114.00",
    createdAt: new Date("2026-01-02T03:04:05.000Z"),
    items: [
      {
        id: "item-1",
        productId: "product-1",
        quantity: 2,
        unitPrice: "50.00",
        product: { sku: "SKU-1" },
      },
    ],
  };
}

function invoiceRow() {
  return {
    id: "invoice-1",
    invoiceNumber: "INV-1001",
    status: "ISSUED",
    currency: "EGP",
    issueDate: new Date("2026-01-03T00:00:00.000Z"),
    dueDate: new Date("2026-02-02T00:00:00.000Z"),
    orderId: "order-1",
    hotelId: "hotel-1",
    supplierId: "supplier-1",
    tenantId: TENANT,
    subtotal: "100.00",
    vatAmount: "14.00",
    total: "114.00",
    taxInvoiceVerified: true,
  };
}

function stockRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "stock-1",
    tenantId: overrides.tenantId ?? TENANT,
    supplierId: overrides.supplierId ?? "supplier-1",
    productId: "product-1",
    sku: "SKU-1",
    supplierSku: "SUP-SKU-1",
    quantity: 12,
    unitOfMeasure: "piece",
    location: "Cairo",
    status: "VERIFIED",
    capturedAt: new Date("2026-01-04T00:00:00.000Z"),
  };
}

function request(
  path: string,
  body: unknown,
  idempotencyKey: string | null = KEY,
  extraHeaders: Record<string, string> = {},
) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...extraHeaders,
  };
  if (idempotencyKey !== null) headers["idempotency-key"] = idempotencyKey;
  return new Request(`https://hotelsvendors.test${path}`, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetErpIdempotencyStore();
  m.getActor.mockResolvedValue({ id: "user-1", tenantId: TENANT, platformRole: "OWNER" });
  m.requirePermission.mockResolvedValue(undefined);
  m.orderFindMany.mockResolvedValue([orderRow()]);
  m.invoiceFindMany.mockResolvedValue([invoiceRow()]);
  m.stockFindMany.mockResolvedValue([stockRow()]);
});

describe("ERP contract and offline stubs", () => {
  it("versioned payloads stay on v1", () => {
    const payload = buildOrderPushPayload({ tenantId: TENANT }, "OPERA", KEY, [orderRow()]);
    expect(payload.contractVersion).toBe("v1");
    expect(payload.operation).toBe("PUSH_ORDERS");
    expect(payload.orders[0].lines[0].sku).toBe("SKU-1");
    expect(payload.orders[0].createdAt).toBe("2026-01-02T03:04:05.000Z");
  });

  it.each(["OPERA", "SAP"] as const)("%s is an offline stub with five methods", (id) => {
    const connector: ErpConnector = ERP_CONNECTOR_STUBS[id];
    expect(connector.id).toBe(id);
    expect(connector.status).toBe("OFFLINE_STUB");
    expect(connector.contractVersion).toBe("v1");
    for (const method of [
      "pushOrders",
      "pushInvoices",
      "pushStockLevels",
      "pullSuppliers",
      "pullProducts",
    ] as const) {
      expect(typeof connector[method]).toBe("function");
    }
  });

  const calls: Array<[string, (connector: ErpConnector) => Promise<unknown>]> = [
    ["pushOrders", (c) => c.pushOrders({} as never)],
    ["pushInvoices", (c) => c.pushInvoices({} as never)],
    ["pushStockLevels", (c) => c.pushStockLevels({} as never)],
    ["pullSuppliers", (c) => c.pullSuppliers({} as never)],
    ["pullProducts", (c) => c.pullProducts({} as never)],
  ];

  it.each(["OPERA", "SAP"] as const)(
    "%s fails loudly for every operation without any request",
    async (id) => {
      for (const [name, call] of calls) {
        await expect(call(ERP_CONNECTOR_STUBS[id])).rejects.toMatchObject({
          name: "ErpConnectorUnconfiguredError",
          code: "ERP_CONNECTOR_UNCONFIGURED",
          statusCode: 501,
          connector: id,
          message: expect.stringContaining("no ERP request was made"),
        });
        expect(name).toBeTruthy();
      }
    },
  );
});

describe("ERP payload scoping", () => {
  it("rejects cross-tenant order rows", () => {
    expect(() =>
      buildOrderPushPayload({ tenantId: TENANT }, "SAP", KEY, [
        orderRow({ tenantId: "tenant-b" }),
      ]),
    ).toThrow("authenticated tenant or supplier scope");
  });

  it("whitelists invoice fields and excludes ETA/signature data", () => {
    const payload = buildInvoicePushPayload(
      { tenantId: TENANT },
      "SAP",
      KEY,
      [invoiceRow()],
    );
    expect(payload.invoices[0]).toMatchObject({
      id: "invoice-1",
      invoiceNumber: "INV-1001",
      total: "114.00",
      taxInvoiceVerified: true,
    });
    expect(payload.invoices[0]).not.toHaveProperty("etaUuid");
    expect(payload.invoices[0]).not.toHaveProperty("digitalSignature");
  });

  it("maps stock levels and rejects another supplier's row", () => {
    const payload = buildStockLevelPushPayload(
      { tenantId: TENANT },
      "OPERA",
      KEY,
      "supplier-1",
      [stockRow()],
    );
    expect(payload.stockLevels[0]).toMatchObject({
      supplierId: "supplier-1",
      sku: "SKU-1",
      quantity: 12,
    });
    expect(payload.stockLevels[0]).not.toHaveProperty("remarks");
    expect(() =>
      buildStockLevelPushPayload({ tenantId: TENANT }, "OPERA", KEY, "supplier-2", [stockRow()]),
    ).toThrow("authenticated tenant or supplier scope");
  });
});

describe("ERP idempotency", () => {
  it("fingerprint is stable for reordered body keys and changes with tenant", () => {
    const base = {
      operation: "PUSH_ORDERS" as const,
      connector: "OPERA" as const,
      body: { connector: "OPERA", orderIds: ["order-1"], dryRun: true },
    };
    const first = erpFingerprint({ ...base, tenantId: TENANT });
    const reordered = erpFingerprint({
      ...base,
      tenantId: TENANT,
      body: { dryRun: true, orderIds: ["order-1"], connector: "OPERA" },
    });
    const otherTenant = erpFingerprint({ ...base, tenantId: "tenant-b" });
    expect(first).toBe(reordered);
    expect(first).not.toBe(otherTenant);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });

  it("replays a stored response for the same key and body", async () => {
    const body = { connector: "OPERA", orderIds: ["order-1"] };
    const first = await postOrders(request("/api/v1/erp/export/orders", body));
    const second = await postOrders(request("/api/v1/erp/export/orders", body));
    const firstJson = await first.json();
    const secondJson = await second.json();
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(secondJson.replay).toBe(true);
    expect(secondJson.idempotencyFingerprint).toBe(firstJson.idempotencyFingerprint);
  });

  it("rejects a reused key for a different body", async () => {
    await postOrders(
      request("/api/v1/erp/export/orders", { connector: "OPERA", orderIds: ["order-1"] }),
    );
    const conflicted = await postOrders(
      request("/api/v1/erp/export/orders", { connector: "OPERA", orderIds: ["order-2"] }),
    );
    const json = await conflicted.json();
    expect(conflicted.status).toBe(409);
    expect(json.error.code).toBe("ERP_IDEMPOTENCY_KEY_CONFLICT");
  });
});

describe("ERP HTTP endpoints", () => {
  it("returns 401 without an actor and does not query local data", async () => {
    m.getActor.mockResolvedValueOnce(null);
    const response = await postOrders(
      request("/api/v1/erp/export/orders", { connector: "OPERA", orderIds: ["order-1"] }),
    );
    expect(response.status).toBe(401);
    expect(m.orderFindMany).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("returns 403 when integration:manage is missing", async () => {
    m.requirePermission.mockRejectedValueOnce(new Error("denied"));
    const response = await postInvoices(
      request("/api/v1/erp/export/invoices", {
        connector: "SAP",
        invoiceIds: ["invoice-1"],
      }),
    );
    expect(response.status).toBe(403);
    expect(m.invoiceFindMany).not.toHaveBeenCalled();
  });

  it("rejects unknown body keys such as a client-supplied tenant", async () => {
    const response = await postOrders(
      request("/api/v1/erp/export/orders", {
        connector: "OPERA",
        orderIds: ["order-1"],
        tenantId: "tenant-b",
      }),
    );
    expect(response.status).toBe(400);
    expect(m.orderFindMany).not.toHaveBeenCalled();
  });

  it("requires an idempotency key", async () => {
    const response = await postStock(
      request("/api/v1/erp/export/stock-levels", { connector: "SAP", supplierId: "supplier-1" }, null),
    );
    expect(response.status).toBe(400);
    expect(m.stockFindMany).not.toHaveBeenCalled();
  });

  it("dry-runs order exports with a tenant-scoped query", async () => {
    const response = await postOrders(
      request("/api/v1/erp/export/orders", { connector: "OPERA", orderIds: ["order-1"] }),
    );
    const json = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(json.contractVersion).toBe("v1");
    expect(json.mode).toBe("DRY_RUN");
    expect(json.transport).toBe("NONE");
    expect(json.note).toContain("no ERP request was made");
    expect(json.payload.orders[0].id).toBe("order-1");
    expect(json.error).toBeNull();
    expect(m.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: TENANT,
          id: { in: ["order-1"] },
          deletedAt: null,
        }),
      }),
    );
  });

  it("defaults dryRun to true when omitted", async () => {
    const response = await postInvoices(
      request("/api/v1/erp/export/invoices", {
        connector: "SAP",
        invoiceIds: ["invoice-1"],
      }),
    );
    const json = await response.json();
    expect(json.dryRun).toBe(true);
    expect(json.payload.invoices).toHaveLength(1);
  });

  it("dry-runs stock exports scoped by supplier and tenant", async () => {
    const response = await postStock(
      request("/api/v1/erp/export/stock-levels", {
        connector: "SAP",
        supplierId: "supplier-1",
        dryRun: true,
      }),
    );
    const json = await response.json();
    expect(response.status).toBe(200);
    expect(json.payload.stockLevels[0].quantity).toBe(12);
    expect(m.stockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: TENANT,
          supplierId: "supplier-1",
          deletedAt: null,
        }),
      }),
    );
  });

  it("dry-runs supplier pull as a descriptor without local reads", async () => {
    const response = await postSuppliers(
      request("/api/v1/erp/pull/suppliers", {
        connector: "OPERA",
        supplierIds: ["supplier-1"],
      }),
    );
    const json = await response.json();
    expect(response.status).toBe(200);
    expect(json.payload.operation).toBe("PULL_SUPPLIERS");
    expect(json.payload.filters.supplierIds).toEqual(["supplier-1"]);
    expect(json.recordCount).toBe(0);
    expect(m.orderFindMany).not.toHaveBeenCalled();
    expect(m.invoiceFindMany).not.toHaveBeenCalled();
    expect(m.stockFindMany).not.toHaveBeenCalled();
  });

  it("dry-runs product pull as a descriptor", async () => {
    const response = await postProducts(
      request("/api/v1/erp/pull/products", {
        connector: "SAP",
        supplierId: "supplier-1",
        productIds: ["product-1"],
      }),
    );
    const json = await response.json();
    expect(response.status).toBe(200);
    expect(json.payload.operation).toBe("PULL_PRODUCTS");
    expect(json.payload.filters).toEqual({
      supplierId: "supplier-1",
      productIds: ["product-1"],
    });
  });

  it.each(["OPERA", "SAP"] as const)(
    "%s non-dry push fails with a clear unconfigured error",
    async (connector) => {
      const response = await postOrders(
        request("/api/v1/erp/export/orders", {
          connector,
          orderIds: ["order-1"],
          dryRun: false,
        }),
      );
      const json = await response.json();
      expect(response.status).toBe(501);
      expect(json.error.code).toBe("ERP_CONNECTOR_UNCONFIGURED");
      expect(json.error.connector).toBe(connector);
      expect(json.payload).toBeNull();
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    },
  );

  it("non-dry pull fails instead of fabricating master data", async () => {
    const response = await postSuppliers(
      request("/api/v1/erp/pull/suppliers", {
        connector: "OPERA",
        dryRun: false,
      }),
    );
    const json = await response.json();
    expect(response.status).toBe(501);
    expect(json.error.code).toBe("ERP_CONNECTOR_UNCONFIGURED");
    expect(json.payload).toBeNull();
  });
});

describe("ERP slice static safety", () => {
  function collectFiles(path: string): string[] {
    if (!existsSync(path)) return [];
    return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
      const full = join(path, entry.name);
      return entry.isDirectory() ? collectFiles(full) : [full];
    });
  }

  it("has no transport calls or claiming wording in the slice", () => {
    const files = [
      ...collectFiles(join(process.cwd(), "lib/erp")),
      ...collectFiles(join(process.cwd(), "app/api/v1/erp")),
      join(process.cwd(), "docs/integrations/erp-connectors.md"),
    ];
    expect(files.length).toBeGreaterThan(8);
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/\bfetch\s*\(|axios|https?\.request|new WebSocket|node-fetch/i);
      expect(source).not.toMatch(/\b(live|connected|synced)\b/i);
    }
  });
});
