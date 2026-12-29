import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getPublicCatalogueCounts } from "@/lib/catalog/public-counts";

/* Owner report 2026-12-29: "Open the web desk" on the phone opened Safari
   without a browser session, which landed on /login and then /auth/complete,
   where the platform administrator saw "Identity service is temporarily
   unavailable". The phone now asks the server for a short-lived Clerk sign-in
   ticket for the signed-in actor, restricted to the desk path the server
   itself assigned to that actor's plan. */

const route = readFileSync("app/api/v2/mobile/web-desk-link/route.ts", "utf8");
const service = readFileSync("lib/admin/operations.ts", "utf8");
const phoneClient = readFileSync("mobile/src/api/hovin.ts", "utf8");
const phoneAdmin = readFileSync("mobile/app/(phone)/admin.tsx", "utf8");
const phoneHelper = readFileSync("mobile/src/session/openWebDesk.ts", "utf8");

describe("signed HOVIN → web desk handoff", () => {
  it("authorizes before minting a ticket", () => {
    expect(route).toContain("mobileRateLimit(request)");
    expect(route).toContain("requireHovinActor()");
    expect(route).toContain('if ("response" in authResult) return authResult.response');
  });

  it("mints the ticket for the bound Clerk subject, never a client-supplied id", () => {
    expect(route).toContain("signInTokens.createSignInToken");
    expect(route).toContain("userId: actor.clerkUserId");
    expect(route).toContain("TICKET_TTL_SECONDS = 120");
    expect(route).not.toContain("updateUserMetadata");
    expect(route).not.toContain("getOnboardingActor");
    // The request body may only carry the desk path, nothing that selects an identity.
    expect(route).toContain("const requested = typeof body.path");
    expect(route).not.toContain("body.userId");
  });

  it("cannot be turned into an open redirect or another role's desk", () => {
    expect(route).toContain("const deskBase = session.plan.deskPath");
    expect(route).toContain("const allowed = path === deskBase || path.startsWith(`${deskBase}/`)");
    expect(route).toContain('!path.startsWith("//")');
    expect(route).toContain('!path.includes("..")');
    expect(route).toContain('error: "DESK_PATH_NOT_ALLOWED"');
  });

  it("sends the browser through the ticket on the same origin", () => {
    expect(route).toContain('url.searchParams.set("__clerk_ticket", ticket.token)');
    expect(route).toContain('url.searchParams.set("redirect_url", path)');
  });

  it("is the only path the phone uses to open a web desk", () => {
    expect(phoneClient).toContain("/api/v2/mobile/web-desk-link");
    expect(phoneAdmin).toContain("webDeskLink(");
    expect(phoneAdmin).not.toContain("Linking.openURL(`https://www.hotelsvendors.com");
    expect(phoneHelper).toContain("client.webDeskLink(target)");
  });
});

describe("the network monitor states the whole registry", () => {
  it("counts hotels, the catalogue of record and the supplier register, plus executed orders", () => {
    // Owner report 2026-12-29: the desk showed 39 listings and 17 suppliers
    // from the operational tables while the register holds 2,943 products and
    // 326 suppliers. The monitor reads the same counts as /api/v1/public-counts.
    expect(service).toContain('import { getPublicCatalogueCounts } from "@/lib/catalog/public-counts"');
    expect(service).toContain("const registry = getPublicCatalogueCounts()");
    expect(service).toContain("products: registry.products");
    expect(service).toContain("suppliers: registry.registrySuppliers");
    expect(service).toContain("suppliersWithCatalogue: registry.suppliersWithCatalogueRows");
    expect(service).toContain("areas: registry.areas");
    expect(service).toContain("furniture: registry.groupCounts.Furniture ?? 0");
    expect(service).toContain("tableware: registry.groupCounts.Tableware ?? 0");
    expect(service).toContain("foodAndBeverage: registry.foodAndBeverage");
    expect(service).toContain("produceSharePercent: registry.produceSharePercent");
    expect(service).toContain("hotels: { total: hotelsTotal }");
    expect(service).toContain('status: "DELIVERED"');
    // The operational Product table is not the catalogue of record.
    expect(service).not.toContain("productsTotal");
  });

  it("reports the current register (owner update 2026-12-29): 2,943 items, Furniture 544, Tableware 49, F&B 292 with 59% produce, 397 suppliers", () => {
    const counts = getPublicCatalogueCounts();
    expect(counts.products).toBe(2943);
    expect(counts.groupCounts.Furniture).toBe(544);
    expect(counts.groupCounts.Tableware).toBe(49);
    expect(counts.foodAndBeverage).toBe(292);
    expect(counts.produceSharePercent).toBe(59);
    expect(counts.registrySuppliers).toBe(397);
  });
});
