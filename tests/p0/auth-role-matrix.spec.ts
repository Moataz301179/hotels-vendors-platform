import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getActor: vi.fn(), loadHome: vi.fn() }));
vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));
vi.mock("@/lib/mobile/phone-work", () => ({ loadHome: m.loadHome }));

import { GET as mobileHome } from "@/app/api/v2/mobile/home/route";
import { isHovinPlatformRole, isHotelsVendorsPlatformRole } from "@/lib/auth/role-policy";

const request = (ip: string) => new Request("https://hotelsvendors.test/api/v2/mobile/home", {
  headers: { "x-forwarded-for": ip },
});

describe("owner platform role matrix", () => {
  it("allows 4 commercial roles + admin on HOTELSVENDORS and only hotel/supplier/admin on HOVIN", () => {
    for (const role of ["HOTEL", "SUPPLIER", "SHIPPING", "FACTORING", "ADMIN"]) {
      expect(isHotelsVendorsPlatformRole(role)).toBe(true);
    }
    for (const role of ["HOTEL", "SUPPLIER", "ADMIN"]) {
      expect(isHovinPlatformRole(role)).toBe(true);
    }
    for (const role of ["SHIPPING", "FACTORING", "MARKETING", "UNKNOWN"]) {
      expect(isHovinPlatformRole(role)).toBe(false);
    }
    for (const role of ["MARKETING", "UNKNOWN"]) {
      expect(isHotelsVendorsPlatformRole(role)).toBe(false);
    }
  });
});

describe("HOVIN mobile role gate", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.loadHome.mockResolvedValue({ plan: { workspace: "hotel" }, account: { platformRole: "HOTEL" } });
  });

  it("returns 401 for an unauthenticated caller", async () => {
    m.getActor.mockResolvedValue(null);
    const response = await mobileHome(request("203.0.113.10"));
    expect(response.status).toBe(401);
    expect(m.loadHome).not.toHaveBeenCalled();
  });

  it("rejects carriers, funders and unknown legacy roles before any phone work", async () => {
    for (const role of ["SHIPPING", "FACTORING", "MARKETING"]) {
      m.loadHome.mockClear();
      m.getActor.mockResolvedValue({ id: `user-${role}`, platformRole: role, role: "OWNER", tenantId: "t-1" });
      const response = await mobileHome(request(`203.0.113.${role.length}`));
      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toMatchObject({ error: "HOVIN_ROLE_NOT_ALLOWED", platformRole: role });
      expect(m.loadHome).not.toHaveBeenCalled();
    }
  });

  it("allows hotels, suppliers and platform admin", async () => {
    for (const role of ["HOTEL", "SUPPLIER", "ADMIN"]) {
      m.loadHome.mockClear();
      m.getActor.mockResolvedValue({ id: `user-${role}`, platformRole: role, role: role === "ADMIN" ? "OWNER" : "OWNER", tenantId: "t-1" });
      const response = await mobileHome(request(`203.0.113.${100 + role.length}`));
      expect(response.status).toBe(200);
      expect(m.loadHome).toHaveBeenCalledTimes(1);
    }
  });
});
