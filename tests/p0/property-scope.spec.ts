import { describe, expect, it } from "vitest";
import { hasHotelScope, isPropertyGroupRole, PROPERTY_GROUP_ROLES } from "@/lib/tenant/property-scope";

describe("shared property-scope policy", () => {
  it("allows an explicitly authorised unbound multi-property role only", () => {
    expect([...PROPERTY_GROUP_ROLES].sort()).toEqual(["OWNER", "REGIONAL_GM"]);
    for (const role of ["OWNER", "REGIONAL_GM"]) {
      expect(hasHotelScope({ platformRole: "HOTEL", hotelId: null, role }), role).toBe(true);
      expect(isPropertyGroupRole(role), role).toBe(true);
    }
  });

  it("scopes a bound hotel actor regardless of staff role", () => {
    for (const role of ["OWNER", "GM", "FINANCIAL_CONTROLLER", "DEPARTMENT_HEAD", "CLERK", "RECEIVING_CLERK", "LOGISTICS_COORDINATOR", null, undefined]) {
      expect(hasHotelScope({ platformRole: "HOTEL", hotelId: "hotel-1", role }), String(role)).toBe(true);
    }
  });

  it("denies an unbound hotel actor without a multi-property role instead of widening access", () => {
    for (const role of ["GM", "FINANCIAL_CONTROLLER", "DEPARTMENT_HEAD", "CLERK", "RECEIVING_CLERK", "LOGISTICS_COORDINATOR", null, undefined]) {
      expect(hasHotelScope({ platformRole: "HOTEL", hotelId: null, role }), String(role)).toBe(false);
      expect(isPropertyGroupRole(role), String(role)).toBe(false);
    }
  });

  it("does not treat a non-HOTEL presenter as a property-bound hotel actor", () => {
    // Callers still apply their own platform-role gate; this helper only answers
    // the HOTEL binding/group-role question.
    expect(hasHotelScope({ platformRole: "ADMIN", hotelId: null, role: "OWNER" })).toBe(true);
    expect(hasHotelScope({ platformRole: "SUPPLIER", hotelId: null, role: "OWNER" })).toBe(true);
  });
});
