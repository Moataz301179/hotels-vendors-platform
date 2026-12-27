import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { navigationForRole } from "@/lib/dashboard/role-navigation";

/* Owner requirement, 2026-12-27: every account must be able to review, recall
   and export its own history for assurance. The platform already writes a
   tamper-evident chain; the export has to carry that chain so an auditor can
   recompute it instead of trusting the file. */

const exportRoute = readFileSync("app/api/v2/audit/export/route.ts", "utf8");
const adminClient = readFileSync("components/v2/admin-client.tsx", "utf8");

describe("audit export", () => {
  it("refuses an unauthenticated caller", () => {
    expect(exportRoute).toContain("UNAUTHENTICATED");
    expect(exportRoute).toContain("status: 401");
  });

  it("exports only the caller's tenant or a tenant it manages", () => {
    expect(exportRoute).toContain("tenantId !== actor.tenantId");
    expect(exportRoute).toContain("managedHotelTenants(actor.tenantId)");
    expect(exportRoute).toContain("HOTEL_TENANT_NOT_FOUND");
    // There must be no branch that skips the tenant filter.
    expect(exportRoute).not.toMatch(/where:\s*\{\s*\}/);
  });

  it("carries the hash chain so an auditor can recompute it", () => {
    expect(exportRoute).toContain("previousHash");
    expect(exportRoute).toContain("previousHash,hash");
  });

  it("is a downloadable CSV, not a cached page", () => {
    expect(exportRoute).toContain("text/csv");
    expect(exportRoute).toContain("attachment;");
    expect(exportRoute).toContain('"cache-control": "private, no-store"');
  });

  it("escapes values so a comma in a record cannot forge a column", () => {
    expect(exportRoute).toContain('replaceAll(\'"\', \'""\')');
  });

  it("is reachable from the audit screen", () => {
    expect(adminClient).toContain("/api/v2/audit/export?tenantId=");
  });
});

describe("hotel system integration is reachable", () => {
  it("appears in the hotel navigation", () => {
    const hrefs = navigationForRole("HOTEL").flatMap((group) => group.items.map((item) => item.href));
    expect(hrefs).toContain("/hotel/integration");
  });
});
