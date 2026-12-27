import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { capabilityMatrix, capabilityLabel, deskOnlyCapabilities, roleCapabilities, surfaceLabel, surfaceSupportsRole } from "@/lib/capabilities/matrix";
import { HOTELSVENDORS_PLATFORM_ROLES, HOVIN_PLATFORM_ROLES } from "@/lib/auth/role-policy";
import { planMobileWorkspace } from "@/lib/mobile/workspace";
import { navigationForRole } from "@/lib/dashboard/role-navigation";
import { roleWorkspace } from "@/lib/dashboard/role-workspace";

const ALL_PERMISSIONS = ["order:read", "order:create", "order:update", "quote:submit", "product:update"] as const;
const sorted = (values: string[]) => [...values].sort();

describe("capability matrix", () => {
  it("declares exactly the roles each surface supports", () => {
    expect(capabilityMatrix.roles.web).toEqual([...HOTELSVENDORS_PLATFORM_ROLES]);
    expect(capabilityMatrix.roles.hovin).toEqual([...HOVIN_PLATFORM_ROLES]);
  });

  it("labels every capability and both surfaces in English and Arabic", () => {
    for (const surface of ["web", "hovin"] as const) {
      expect(surfaceLabel(surface, "en").length).toBeGreaterThan(0);
      expect(surfaceLabel(surface, "ar").length).toBeGreaterThan(0);
      for (const role of capabilityMatrix.roles[surface]) {
        for (const key of [...roleCapabilities(surface, role), ...deskOnlyCapabilities(surface, role)]) {
          expect(capabilityLabel(key, "en"), `${surface}.${role}.${key}`).not.toBe(key);
          expect(capabilityLabel(key, "ar"), `${surface}.${role}.${key}`).not.toBe(key);
        }
      }
    }
  });

  it("grants the mobile plan no capability outside the matrix for that role", () => {
    const hotel = planMobileWorkspace({ platformRole: "HOTEL", role: "OWNER" }, ALL_PERMISSIONS);
    expect(sorted(hotel.capabilities)).toEqual(sorted(roleCapabilities("hovin", "HOTEL")));

    const supplier = planMobileWorkspace({ platformRole: "SUPPLIER", role: "OWNER" }, ALL_PERMISSIONS);
    expect(sorted(supplier.capabilities)).toEqual(sorted(roleCapabilities("hovin", "SUPPLIER")));

    const admin = planMobileWorkspace({ platformRole: "ADMIN", role: "OWNER" }, ALL_PERMISSIONS);
    expect(sorted(admin.capabilities)).toEqual(sorted(roleCapabilities("hovin", "ADMIN")));

    for (const [role, plan] of [["HOTEL", hotel], ["SUPPLIER", supplier], ["ADMIN", admin]] as const) {
      for (const capability of plan.capabilities) expect(roleCapabilities("hovin", role)).toContain(capability);
    }
  });

  it("keeps carriers and funders off the phone and gives them a web workspace instead", () => {
    for (const role of ["SHIPPING", "FACTORING"]) {
      expect(surfaceSupportsRole("hovin", role)).toBe(false);
      expect(roleCapabilities("hovin", role)).toEqual([]);
      expect(surfaceSupportsRole("web", role)).toBe(true);
      expect(roleCapabilities("web", role).length).toBeGreaterThan(0);
      expect(roleWorkspace(role)).not.toBeNull();
      const plan = planMobileWorkspace({ platformRole: role, role: "OWNER" }, ALL_PERMISSIONS);
      expect(plan.workspace).toBe("desk");
      expect(plan.capabilities).toEqual([]);
    }
  });

  it("gives every web role a workspace and a reachable Account page", () => {
    for (const role of capabilityMatrix.roles.web) {
      expect(roleWorkspace(role), role).not.toBeNull();
      expect(roleCapabilities("web", role).length, role).toBeGreaterThan(0);
      const accountItem = navigationForRole(role).flatMap((group) => group.items).find((item) => item.href === "/account");
      expect(accountItem, role).toBeDefined();
    }
  });

  it("passes the divergence gate on the current tree", () => {
    const result = spawnSync("node", ["scripts/guard-capabilities.mjs", "--json"], { cwd: process.cwd(), encoding: "utf8" });
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout) as { passed: boolean; capabilities: number; failures: unknown[] };
    expect(report.passed).toBe(true);
    expect(report.failures).toEqual([]);
    expect(report.capabilities).toBeGreaterThan(0);
  });

  it("runs as part of the build", async () => {
    const pkg = (await import("../../package.json")).default as { scripts: Record<string, string> };
    expect(pkg.scripts.postbuild).toContain("guard-capabilities.mjs");
  });
});
