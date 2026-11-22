import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  journeyTenant: vi.fn(),
  roleSignals: vi.fn(),
  record: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/agents/po-journey-orchestrator", () => ({
  poJourneyOrchestrator: {
    getJourneyTenant: m.journeyTenant,
    getRoleNextActions: m.roleSignals,
    recordTransition: m.record,
  },
}));

import { GET, POST } from "@/app/api/v2/po-journey/[correlationId]/route";

const actor = { id: "user-1", tenantId: "tenant-1", platformRole: "HOTEL" };
const params = { params: Promise.resolve({ correlationId: "corr-1" }) };
const body = { pillar: "PROCUREMENT", phase: "REQUISITION" };

function post(payload: unknown = body) {
  return new Request("https://hotelsvendors.com/api/v2/po-journey/corr-1", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

describe("PO journey tenant scoping", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue(actor);
    m.journeyTenant.mockResolvedValue({ tenantId: "tenant-1", orderId: "order-1" });
    m.roleSignals.mockResolvedValue([{ pillar: "PROCUREMENT", phase: "REQUISITION" }]);
    m.record.mockResolvedValue({ id: "event-1" });
  });

  it("rejects an unauthenticated read before consulting the journey store", async () => {
    m.actor.mockResolvedValue(null);
    const response = await GET(new Request("https://hotelsvendors.com/api/v2/po-journey/corr-1"), params);
    expect(response.status).toBe(401);
    expect(m.journeyTenant).not.toHaveBeenCalled();
    expect(m.roleSignals).not.toHaveBeenCalled();
  });

  it("returns 404 for a correlationId with no persisted journey", async () => {
    m.journeyTenant.mockResolvedValue(null);
    const response = await GET(new Request("https://hotelsvendors.com/api/v2/po-journey/corr-1"), params);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: "JOURNEY_NOT_FOUND" });
    expect(m.roleSignals).not.toHaveBeenCalled();
  });

  it("does not disclose another tenant's journey through a guessed correlationId", async () => {
    m.journeyTenant.mockResolvedValue({ tenantId: "tenant-2", orderId: "foreign-order" });
    const response = await GET(new Request("https://hotelsvendors.com/api/v2/po-journey/corr-1"), params);
    expect(response.status).toBe(404);
    expect(JSON.stringify(await response.json())).not.toContain("foreign-order");
    expect(m.roleSignals).not.toHaveBeenCalled();
  });

  it("scopes role signals to the actor's tenant on an owned journey", async () => {
    const response = await GET(new Request("https://hotelsvendors.com/api/v2/po-journey/corr-1"), params);
    expect(response.status).toBe(200);
    expect(m.roleSignals).toHaveBeenCalledWith("corr-1", "HOTEL", "tenant-1");
  });

  it("refuses to extend a journey owned by another tenant", async () => {
    m.journeyTenant.mockResolvedValue({ tenantId: "tenant-2", orderId: "foreign-order" });
    const response = await POST(post(), params);
    expect(response.status).toBe(404);
    expect(m.record).not.toHaveBeenCalled();
  });

  it("writes the actor's own tenant when creating a brand-new journey", async () => {
    m.journeyTenant.mockResolvedValue(null);
    const response = await POST(post(), params);
    expect(response.status).toBe(201);
    expect(m.record.mock.calls[0][0].context).toMatchObject({
      tenantId: "tenant-1",
      orderId: "corr-1",
      actorId: "user-1",
      correlationId: "corr-1",
    });
  });

  it("uses the persisted order identity instead of the client correlationId alone", async () => {
    m.journeyTenant.mockResolvedValue({ tenantId: "tenant-1", orderId: "server-order-9" });
    await POST(post(), params);
    expect(m.record.mock.calls[0][0].context).toMatchObject({
      tenantId: "tenant-1",
      orderId: "server-order-9",
    });
  });

  it("keeps the role-boundary check before any transition is recorded", async () => {
    m.actor.mockResolvedValue({ ...actor, platformRole: "SHIPPING" });
    const response = await POST(post({ pillar: "PROCUREMENT", phase: "REQUISITION" }), params);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: "ROLE_BOUNDARY_VIOLATION" });
    expect(m.record).not.toHaveBeenCalled();
  });
});
