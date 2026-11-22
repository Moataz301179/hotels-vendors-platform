import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({
  actor: vi.fn(),
  permission: vi.fn(),
  list: vi.fn(),
  unread: vi.fn(),
  markRead: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/notifications/service", () => ({
  listNotifications: m.list,
  unreadCount: m.unread,
  markNotificationRead: m.markRead,
}));

import { GET, POST } from "@/app/api/v2/notifications/route";

function post(body: unknown) {
  return new Request("https://hotelsvendors.com/api/v2/notifications", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("notifications route RBAC and tenant scope", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "user-1", tenantId: "tenant-1", platformRole: "HOTEL" });
    m.permission.mockResolvedValue(undefined);
    m.list.mockResolvedValue([]);
    m.unread.mockResolvedValue(0);
    m.markRead.mockResolvedValue(true);
  });

  it("rejects unauthenticated POST before permission or service calls", async () => {
    m.actor.mockResolvedValue(null);
    const response = await POST(post({ notificationId: "notif-1" }));
    expect(response.status).toBe(401);
    expect(m.permission).not.toHaveBeenCalled();
    expect(m.markRead).not.toHaveBeenCalled();
  });

  it("requires order:read on POST and performs zero service calls when denied", async () => {
    m.permission.mockRejectedValue(new PermissionDeniedError("no order:read"));
    const response = await POST(post({ notificationId: "notif-1" }));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: "Permission denied" });
    expect(m.permission).toHaveBeenCalledWith(
      { userId: "user-1", tenantId: "tenant-1", platformRole: "HOTEL" },
      "order:read",
    );
    expect(m.markRead).not.toHaveBeenCalled();
  });

  it("rejects a malformed body with 400 after the permission gate and before any service call", async () => {
    const response = await POST(post({ notificationId: "" }));
    expect(response.status).toBe(400);
    expect(m.permission).toHaveBeenCalled();
    expect(m.markRead).not.toHaveBeenCalled();
  });

  it("marks read only within the actor's own tenant and user", async () => {
    const response = await POST(post({ notificationId: "notif-1" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(m.markRead).toHaveBeenCalledWith("tenant-1", "user-1", "notif-1");
  });

  it("returns 404 when the notification is not the caller's", async () => {
    m.markRead.mockResolvedValue(false);
    const response = await POST(post({ notificationId: "foreign-notif" }));
    expect(response.status).toBe(404);
    expect(m.markRead).toHaveBeenCalledWith("tenant-1", "user-1", "foreign-notif");
  });

  it("keeps the GET gate: permission denied returns 403 with no service call", async () => {
    m.permission.mockRejectedValue(new PermissionDeniedError("no order:read"));
    const response = await GET();
    expect(response.status).toBe(403);
    expect(m.list).not.toHaveBeenCalled();
    expect(m.unread).not.toHaveBeenCalled();
  });
});
