import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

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
  it("counts hotels, every listing, and executed orders alongside the queues", () => {
    expect(service).toContain("prisma.tenant.count({ where: { type: \"HOTEL_GROUP\", deletedAt: null } })");
    expect(service).toContain("prisma.product.count({ where: { deletedAt: null } })");
    expect(service).toContain('status: "DELIVERED"');
    expect(service).toContain("hotels: { total: hotelsTotal }");
    expect(service).toContain("catalog: { total: productsTotal, pendingReview: productsPendingReview, active: productsActive }");
    expect(service).toContain("orders: { total: ordersTotal, last24h: ordersLast24h, delivered: ordersDelivered }");
  });
});
