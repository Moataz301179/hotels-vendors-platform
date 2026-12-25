import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

const m = vi.hoisted(() => ({
  getActor: vi.fn(async () => null),
  loadSession: vi.fn(),
  ensureDeliveryCode: vi.fn(),
  confirmDeliveryCode: vi.fn(),
  requirePermission: vi.fn(),
}));
class PermissionDeniedError extends Error {}
vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));
vi.mock("@/lib/mobile/phone-work", () => ({
  loadSession: m.loadSession,
  ensureDeliveryCode: m.ensureDeliveryCode,
  confirmDeliveryCode: m.confirmDeliveryCode,
}));
vi.mock("@/lib/auth/rbac", () => ({
  requirePermission: m.requirePermission,
  PermissionDeniedError,
}));

/**
 * Every HOVIN mobile endpoint shares the platform limiter. The guard must run
 * before auth/DB work, so a flood cannot reach Clerk or Prisma.
 */
const mobileRoutes = [
  "app/api/v2/mobile/context/route.ts",
  "app/api/v2/mobile/delivery-code/route.ts",
  "app/api/v2/mobile/home/route.ts",
  "app/api/v2/mobile/invoice-status/route.ts",
  "app/api/v2/mobile/orders/[orderId]/route.ts",
  "app/api/v2/mobile/orders/route.ts",
  "app/api/v2/mobile/receipts/[orderId]/route.ts",
  "app/api/v2/mobile/receipts/route.ts",
  "app/api/v2/mobile/reorder/route.ts",
  "app/api/v2/mobile/session/route.ts",
];

describe("HOVIN mobile API rate limiting", () => {
  for (const file of mobileRoutes) {
    it(`${file} is guarded by mobileRateLimit`, () => {
      const source = readFileSync(file, "utf8");
      expect(source).toMatch(/from ['"]@\/lib\/mobile\/rate-limit['"]/);
      expect(source).toContain("mobileRateLimit(request");
      // The guard is the first statement in the handler, before auth/DB work.
      const handler = source.slice(source.indexOf("export async function"));
      expect(handler).toMatch(/export async function (GET|POST)\(request: Request[\s\S]{0,120}const limited = await mobileRateLimit\(request/);
    });
  }

  it("returns 429 with Retry-After once the strict tier is exhausted", async () => {
    const ip = "203.0.113.240";
    const request = () =>
      new Request("https://hotelsvendors.test/api/v2/mobile/delivery-code", {
        method: "POST",
        headers: { "x-forwarded-for": ip },
      });

    for (let i = 0; i < 10; i += 1) {
      expect(await mobileRateLimit(request(), "financial")).toBeNull();
    }
    const limited = await mobileRateLimit(request(), "financial");
    expect(limited).toBeInstanceOf(Response);
    expect(limited?.status).toBe(429);
    expect(limited?.headers.get("Retry-After")).toBeTruthy();
    const body = await limited!.json();
    expect(body.error).toMatch(/Too many requests/);
  });

  it("rejects a limited delivery-code confirmation before auth or code checks", async () => {
    const ip = "203.0.113.241";
    const make = () =>
      new Request("https://hotelsvendors.test/api/v2/mobile/delivery-code", {
        method: "POST",
        body: JSON.stringify({ orderId: "o1", code: "123456" }),
        headers: { "x-forwarded-for": ip, "content-type": "application/json" },
      });
    for (let i = 0; i < 10; i += 1) await mobileRateLimit(make(), "financial");

    const { POST } = await import("@/app/api/v2/mobile/delivery-code/route");
    const response = await POST(make());
    expect(response.status).toBe(429);
    expect(m.getActor).not.toHaveBeenCalled();
  });
});
