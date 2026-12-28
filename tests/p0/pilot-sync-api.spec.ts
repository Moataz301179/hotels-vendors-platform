import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(), permission: vi.fn(), refresh: vi.fn(), record: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({
  PermissionDeniedError: class PermissionDeniedError extends Error {},
  requirePermission: m.permission,
}));
vi.mock("@/lib/pilot/close-pack", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/pilot/close-pack")>();
  return { ...actual, refreshPilotClosePack: m.refresh };
});
vi.mock("@/lib/pilot/habit", () => ({ recordQueueOpen: m.record }));

import { POST } from "@/app/api/v2/pilot/properties/[propertyId]/sync/route";

const request = (body: unknown = {}) => new Request("https://hotelsvendors.com/api/v2/pilot/properties/prop-1/sync", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const params = { params: Promise.resolve({ propertyId: "prop-1" }) };
const hotelActor = { id: "owner-1", tenantId: "tenant-1", platformRole: "HOTEL", hotelId: null, role: "OWNER" };

describe("POST /api/v2/pilot/properties/[propertyId]/sync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.permission.mockResolvedValue(undefined);
    m.refresh.mockResolvedValue({ pack: {}, exceptions: [], created: 0 });
    m.record.mockResolvedValue({ recorded: true });
  });

  it("requires an authenticated hotel or admin actor with order:read", async () => {
    m.actor.mockResolvedValue(null);
    expect((await POST(request(), params)).status).toBe(401);
    m.actor.mockResolvedValue({ ...hotelActor, platformRole: "SUPPLIER" });
    expect((await POST(request(), params)).status).toBe(403);
    expect(m.refresh).not.toHaveBeenCalled();
  });

  it("validates the query before any write", async () => {
    m.actor.mockResolvedValue(hotelActor);
    const invalid = await POST(request({ from: "not-a-date", to: "2026-12-31" }), params);
    expect(invalid.status).toBe(400);
    expect(m.refresh).not.toHaveBeenCalled();
    expect(m.record).not.toHaveBeenCalled();
  });

  it("refreshes the close pack and records an eligible queue-open, reporting how many exceptions were created", async () => {
    m.actor.mockResolvedValue(hotelActor);
    m.refresh.mockResolvedValue({ pack: {}, exceptions: [], created: 2 });
    const response = await POST(request({ from: "2026-12-01", to: "2026-12-31", category: "ALL" }), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ synced: 2 });
    expect(m.refresh).toHaveBeenCalledWith(hotelActor, "prop-1", { from: "2026-12-01", to: "2026-12-31", category: "ALL" });
    expect(m.record).toHaveBeenCalledWith(hotelActor, "prop-1");
  });

  it("returns the pilot error status for a property outside the actor's scope", async () => {
    const { PilotError } = await import("@/lib/pilot/access");
    m.actor.mockResolvedValue(hotelActor);
    m.refresh.mockRejectedValue(new PilotError("PROPERTY_NOT_FOUND", 404, "Property not found."));
    const response = await POST(request({ from: "2026-12-01", to: "2026-12-31" }), params);
    expect(response.status).toBe(404);
    expect(m.record).not.toHaveBeenCalled();
  });
});
