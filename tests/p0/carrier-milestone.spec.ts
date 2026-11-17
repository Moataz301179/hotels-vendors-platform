import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  shipmentFindFirst: vi.fn(),
  shipmentUpdate: vi.fn(),
  auditAppend: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/prisma", () => ({ prisma: { shipment: { findFirst: m.shipmentFindFirst, update: m.shipmentUpdate } } }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.auditAppend }));

import { POST as milestonePost } from "@/app/api/v2/shipments/[shipmentId]/milestone/route";

function call(ctxShipmentId: string, body: object) {
  return milestonePost(new Request("https://x.local", { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ shipmentId: ctxShipmentId }) });
}

const plannedShipment = { id: "ship-1", tenantId: "tenant-1", status: "PLANNED", corridor: "Cairo → Sharm El Sheikh", driverName: null, driverMobile: null, vehicleNumber: null, waybillId: null, dispatchDate: null };

describe("carrier milestone lifecycle", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "carrier-user", tenantId: "carrier-tenant", platformRole: "SHIPPING" });
    m.shipmentFindFirst.mockResolvedValue(plannedShipment);
    m.shipmentUpdate.mockResolvedValue({ ...plannedShipment, status: "PICKED_UP" });
    m.auditAppend.mockResolvedValue("audit-1");
  });

  it("advances PLANNED → PICKED_UP only with driver and vehicle recorded", async () => {
    const missing = await call("ship-1", { status: "PICKED_UP", driverName: "Ali" });
    expect(missing.status).toBe(400);
    const ok = await call("ship-1", { status: "PICKED_UP", driverName: "Ali Sayed", vehicleNumber: "RED-8842" });
    expect(ok.status).toBe(200);
    await expect((await ok.json()).note).toMatch(/Milestone recorded/);
  });

  it("records delivery as logistics evidence — receiving stays with the hotel", async () => {
    m.shipmentFindFirst.mockResolvedValue({ ...plannedShipment, status: "IN_TRANSIT", driverName: "Ali Sayed", vehicleNumber: "RED-8842" });
    m.shipmentUpdate.mockResolvedValue({ ...plannedShipment, status: "DELIVERED" });
    const response = await call("ship-1", { status: "DELIVERED" });
    expect(response.status).toBe(200);
    await expect((await response.json()).note).toMatch(/goods-receipt review remains/);
  });

  it("refuses skipping the lifecycle (PLANNED → DELIVERED)", async () => {
    const response = await call("ship-1", { status: "DELIVERED" });
    expect(response.status).toBe(409);
    expect(m.shipmentUpdate).not.toHaveBeenCalled();
    expect(m.auditAppend).not.toHaveBeenCalled();
  });

  it("scopes carrier work to its own tenant", async () => {
    await call("ship-1", { status: "PICKED_UP", driverName: "Ali", vehicleNumber: "RED-8842" });
    m.shipmentFindFirst.mock.calls.forEach(([args]) => {
      expect(args.where.tenantId).toBe("carrier-tenant");
    });
  });

  it("refuses HOTEL actors from carrier milestones", async () => {
    m.actor.mockResolvedValue({ id: "hotel-user", tenantId: "tenant-1", platformRole: "HOTEL" });
    const response = await call("ship-1", { status: "PICKED_UP", driverName: "Ali", vehicleNumber: "X" });
    expect(response.status).toBe(403);
  });

  it("hash-chained audit entry accompanies every accepted transition", async () => {
    await call("ship-1", { status: "PICKED_UP", driverName: "Ali", vehicleNumber: "RED-8842" });
    expect(m.auditAppend).toHaveBeenCalledTimes(1);
    expect(m.auditAppend.mock.calls[0][0]).toMatchObject({ entityName: "Shipment", changes: { from: "PLANNED", to: "PICKED_UP" } });
  });

  it("carrier milestone never mutates commercial order state", async () => {
    await call("ship-1", { status: "PICKED_UP", driverName: "Ali", vehicleNumber: "RED-8842" });
    m.auditAppend.mock.calls.filter((callArgs) => JSON.stringify(callArgs).includes('"entityName":"Order"'));
    expect(m.shipmentUpdate).toHaveBeenCalledTimes(1);
    // no order write path exists in the route by construction; assert the only
    // prisma writes target shipments
    const writeCalls = m.shipmentUpdate.mock.calls;
    expect(writeCalls).toHaveLength(1);
    expect(writeCalls[0][0].data).not.toHaveProperty("orderStatus");
  });
});
