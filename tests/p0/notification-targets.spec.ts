import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  create: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
  addEmailJob: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    notification: { create: m.create, findMany: m.findMany },
    notificationPreference: { findFirst: m.findFirst },
    user: { findFirst: vi.fn(async () => ({ id: "user-1", email: "receiver@example.test" })) },
  },
}));
vi.mock("@/lib/notifications/queue", () => ({ addEmailJob: m.addEmailJob }));
vi.mock("@/lib/notifications/service", async (importOriginal) => importOriginal());

import { listNotifications, notify } from "@/lib/notifications/service";

beforeEach(() => {
  vi.clearAllMocks();
  m.create.mockResolvedValue({ id: "notification-1" });
  m.findFirst.mockResolvedValue(null);
  m.findMany.mockResolvedValue([]);
});

describe("notification deep-link persistence", () => {
  it("stores the entity target as targetType/targetId for in-app alerts", async () => {
    const result = await notify({
      tenantId: "tenant-a",
      userId: "user-1",
      type: "ORDER_UPDATE",
      channel: "IN_APP",
      subject: "PO-1 in transit",
      entityType: "ORDER",
      entityId: "order-1",
    });
    expect(result.delivered).toBe(true);
    expect(m.create).toHaveBeenCalledTimes(1);
    expect(m.create.mock.calls[0][0].data).toMatchObject({
      tenantId: "tenant-a",
      userId: "user-1",
      targetType: "ORDER",
      targetId: "order-1",
    });
  });

  it("keeps older notifications without a target readable", async () => {
    await notify({
      tenantId: "tenant-a",
      userId: "user-1",
      type: "SYSTEM",
      channel: "IN_APP",
      subject: "Maintenance",
    });
    expect(m.create.mock.calls[0][0].data).toMatchObject({ targetType: null, targetId: null });
  });

  it("selects the target columns when listing alerts", async () => {
    m.findMany.mockResolvedValue([
      { id: "n1", type: "ORDER_UPDATE", targetType: "ORDER", targetId: "o1", readAt: null },
    ]);
    const rows = await listNotifications("tenant-a", "user-1");
    expect(m.findMany.mock.calls[0][0].select).toMatchObject({ targetType: true, targetId: true });
    expect(rows[0]).toMatchObject({ targetType: "ORDER", targetId: "o1" });
  });
});
