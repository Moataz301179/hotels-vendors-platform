import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* Owner requirement, 2026-12-27: "the autopilot never saw it or its alerting
   system". A platform meant to run without operators has to observe itself.

   Autopilot v1 is deliberately narrow and honest: it derives alerts from
   records that exist, with thresholds in one policy object, and it never
   mutates anything. Mutation belongs to the autonomy policy. */

const autopilot = readFileSync("lib/admin/autopilot.ts", "utf8");
const route = readFileSync("app/api/v2/admin/alerts/route.ts", "utf8");
const console_ = readFileSync("components/v2/admin-operations-console.tsx", "utf8");

describe("the autopilot watches records, not opinions", () => {
  it("keeps every threshold in one policy object", () => {
    expect(autopilot).toContain("export const AUTOPILOT_POLICY");
    for (const key of [
      "approvalWaitingHours",
      "returnUnresolvedHours",
      "listingReviewHours",
      "supplierVerificationHours",
      "accountApprovalHours",
    ]) {
      expect(autopilot).toContain(key);
    }
  });

  it("derives each alert from a stored record", () => {
    for (const query of ["prisma.order.findMany", "prisma.etaDeadLetterJob.count", "prisma.returnRequest.findMany", "prisma.product.findMany", "prisma.supplier.findMany", "prisma.user.findMany"]) {
      expect(autopilot).toContain(query);
    }
    // No placeholder numbers may be produced when the record set is empty.
    expect(autopilot).not.toMatch(/Math\.random/);
  });

  it("stays inside the managed hotel-tenant set", () => {
    expect(autopilot).toContain("managedHotelTenants(adminTenantId)");
    expect(autopilot).toContain("tenantId: { in: tenantIds }");
  });

  it("never mutates a record — it reports", () => {
    expect(autopilot).not.toContain("prisma.$transaction");
    expect(autopilot).not.toContain(".update(");
    expect(autopilot).not.toContain(".create(");
  });

  it("orders the board by severity, then by age", () => {
    expect(autopilot).toContain("alerts.sort");
    expect(autopilot).toContain('a.severity === "critical" ? -1 : 1');
  });
});

describe("the alerting surface", () => {
  it("is administrator-only", () => {
    expect(route).toContain('actor.platformRole !== "ADMIN"');
    expect(route).toContain("ADMIN_REQUIRED");
  });

  it("is reachable from the operations desk", () => {
    expect(console_).toContain("{ id: 'alerts', label: 'Alerts' }");
    expect(console_).toContain("/api/v2/admin/alerts");
  });

  it("links a person to the place they can act, not to a mutation", () => {
    expect(autopilot).toContain('href: "/orders?view=approval"');
    expect(console_).toContain("alert.href");
    expect(autopilot).not.toMatch(/href:\s*"\/api\//);
  });
});
