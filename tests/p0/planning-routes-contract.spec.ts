import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* ADR-0002 planning API contract: every /api/v1/planning/* route resolves the
   session-scoped actor, gates the explicit planning:* permission and validates
   input with Zod before touching tenant-scoped data. */

const ROUTES = [
  "app/api/v1/planning/directives/route.ts",
  "app/api/v1/planning/directives/[id]/route.ts",
  "app/api/v1/planning/directives/[id]/verdicts/route.ts",
  "app/api/v1/planning/directives/[id]/approvals/route.ts",
  "app/api/v1/planning/schedules/route.ts",
  "app/api/v1/planning/schedules/[id]/approvals/route.ts",
  "app/api/v1/planning/schedules/[id]/execute/route.ts",
  "app/api/v1/planning/change-requests/route.ts",
];

describe("ADR-0002 planning routes contract", () => {
  it("ships every planning route with session scope + permission gating", () => {
    for (const route of ROUTES) {
      expect(existsSync(route)).toBe(true);
      const src = readFileSync(route, "utf8");
      expect(src).toContain("planningContext");
      expect(src).toContain("planningPermission");
      expect(src).toMatch(/PLANNING_PERMISSIONS\.(propose|verify|supervise|approveDirective|approveSchedule)/);
      expect(src).toContain("tenantId");
      expect(src).not.toMatch(/\.findMany\(\{\s*\}\)/);
    }
  });

  it("validates POST bodies with Zod and keeps finance authority separate", () => {
    for (const route of ROUTES.filter((r) => /verdicts|approvals|change-requests|directives\/route|schedules\/route|execute/.test(r))) {
      const src = readFileSync(route, "utf8");
      expect(src).toContain("safeParse");
      expect(src).toContain("400");
    }
    for (const route of ["app/api/v1/planning/directives/[id]/approvals/route.ts", "app/api/v1/planning/schedules/[id]/approvals/route.ts"]) {
      expect(readFileSync(route, "utf8")).toContain("financeAuthorityAllowed");
    }
  });

  it("protects /solver/plane with the same role + scope gates as /solver", () => {
    const page = readFileSync("app/(app)/solver/plane/page.tsx", "utf8");
    expect(page).toContain('requireActorRole(["HOTEL", "ADMIN"])');
    expect(page).toContain("resolveSolverBriefScope");
    expect(page).toContain("getPlaneForScope");
  });

  it("registers the five planning permissions in the capability matrix and role mapping", () => {
    const matrix = JSON.parse(readFileSync("capabilities/matrix.json", "utf8"));
    for (const key of ["planning-supervise", "planning-approve-directive", "planning-approve-schedule"]) {
      expect(matrix.surfaces.web.roles.HOTEL.can).toContain(key);
      expect(matrix.labels.capabilities[key].en).toBeTruthy();
      expect(matrix.labels.capabilities[key].ar).toBeTruthy();
    }
    const mapping = readFileSync("lib/auth/role-mapping.ts", "utf8");
    for (const code of ["planning:propose", "planning:verify", "planning:approve_directive", "planning:approve_schedule", "planning:supervise"]) {
      expect(readFileSync("lib/planning/rules.ts", "utf8")).toContain(code);
    }
    expect(mapping).toContain("planning:supervise");
    expect(mapping).toContain("planning:approve_directive");
    expect(mapping).toContain("planning:approve_schedule");
  });
});
