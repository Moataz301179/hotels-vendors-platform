import { describe, expect, it } from "vitest";
import { resolveSolverBriefScope, SOLVER_GROUP_ROLES } from "@/lib/procurement/solver/scope";

describe("solver brief scope resolution", () => {
  it("refuses an unauthenticated actor", () => {
    expect(resolveSolverBriefScope(null)).toMatchObject({ ok: false, status: 401, error: "UNAUTHENTICATED" });
    expect(resolveSolverBriefScope(undefined)).toMatchObject({ ok: false, status: 401 });
  });

  it("refuses roles other than HOTEL or ADMIN", () => {
    for (const platformRole of ["SUPPLIER", "SHIPPING", "FACTORING"]) {
      expect(resolveSolverBriefScope({ platformRole, role: "OWNER", tenantId: "t1", hotelId: "h1" })).toMatchObject({
        ok: false,
        status: 403,
        error: "SOLVER_ROLE_REQUIRED",
      });
    }
  });

  it("binds a property-bound HOTEL actor to that hotel", () => {
    expect(resolveSolverBriefScope({ platformRole: "HOTEL", role: "GM", tenantId: "t1", hotelId: "h1" })).toEqual({
      ok: true,
      tenantId: "t1",
      hotelId: "h1",
      scope: "PROPERTY",
    });
    expect(resolveSolverBriefScope({ platformRole: "HOTEL", role: "RECEIVING_CLERK", tenantId: "t1", hotelId: "h2" })).toEqual({
      ok: true,
      tenantId: "t1",
      hotelId: "h2",
      scope: "PROPERTY",
    });
  });

  it("keeps ADMIN tenant-wide", () => {
    expect(resolveSolverBriefScope({ platformRole: "ADMIN", role: "OWNER", tenantId: "platform", hotelId: null })).toEqual({
      ok: true,
      tenantId: "platform",
      hotelId: null,
      scope: "TENANT",
    });
  });

  it("allows tenant-wide access without a hotel binding only for explicitly authorised multi-property roles", () => {
    expect([...SOLVER_GROUP_ROLES].sort()).toEqual(["OWNER", "REGIONAL_GM"]);
    for (const role of ["OWNER", "REGIONAL_GM"]) {
      expect(resolveSolverBriefScope({ platformRole: "HOTEL", role, tenantId: "t1", hotelId: null })).toEqual({
        ok: true,
        tenantId: "t1",
        hotelId: null,
        scope: "TENANT",
      });
    }
  });

  it("refuses a hotel role with no property binding instead of silently granting tenant-wide access", () => {
    for (const role of ["GM", "FINANCIAL_CONTROLLER", "DEPARTMENT_HEAD", "CLERK", "RECEIVING_CLERK", "LOGISTICS_COORDINATOR"]) {
      const result = resolveSolverBriefScope({ platformRole: "HOTEL", role, tenantId: "t1", hotelId: null });
      expect(result, role).toMatchObject({
        ok: false,
        status: 403,
        error: "SOLVER_PROPERTY_SCOPE_REQUIRED",
      });
    }
    // Even a missing role value must not fall back to tenant-wide.
    expect(resolveSolverBriefScope({ platformRole: "HOTEL", role: null, tenantId: "t1", hotelId: null })).toMatchObject({
      ok: false,
      status: 403,
      error: "SOLVER_PROPERTY_SCOPE_REQUIRED",
    });
  });
});
