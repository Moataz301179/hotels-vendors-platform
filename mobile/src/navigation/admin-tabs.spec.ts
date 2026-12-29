import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { receivingTabs } from "./receiving-tabs";

/* Owner report 2026-12-27: opening any tab on the admin portal in HOVIN opened
   Safari, because an administrator was classified as a "desk" account whose
   only action was Linking.openURL. The administrator now has an in-app network
   desk; these contracts keep that from regressing back to a browser handoff. */

const deskScreen = readFileSync("app/desk.tsx", "utf8");
const adminScreen = readFileSync("app/(phone)/admin.tsx", "utf8");
const layout = readFileSync("app/(phone)/_layout.tsx", "utf8");

describe("administrator tabs", () => {
  it("shows the network desk and not the hotel order list", () => {
    const tabs = receivingTabs({ workspace: "admin", canAlert: true, unread: 0 });
    const visible = tabs.filter((tab) => tab.visible).map((tab) => tab.name);
    expect(visible).toContain("admin");
    expect(visible).not.toContain("orders");
    expect(visible).not.toContain("cart");
    expect(visible).not.toContain("handoff");
  });

  it("keeps the hotel tabs for a hotel account", () => {
    const visible = receivingTabs({ workspace: "hotel", canAlert: true, unread: 0 })
      .filter((tab) => tab.visible)
      .map((tab) => tab.name);
    expect(visible).toContain("index");
    expect(visible).toContain("cart");
    expect(visible).not.toContain("admin");
  });

  it("only redirects a genuine desk account to the handoff", () => {
    expect(layout).toContain('plan.workspace === "desk"');
    expect(layout).not.toContain('plan.workspace === "admin"');
  });
});

describe("the network desk reads real endpoints", () => {
  it("uses the same admin APIs as the web desk", () => {
    expect(adminScreen).toContain("adminMonitor()");
    expect(adminScreen).toContain("adminAutonomy()");
  });

  it("shows the exception reasons rather than an approve button", () => {
    expect(adminScreen).toContain("decision.reasons.join");
    expect(adminScreen).toContain("ESCALATE");
    expect(adminScreen).not.toContain("Approve");
  });

  it("stays read-only on the phone", () => {
    // No mutation is issued from the admin phone surface.
    expect(adminScreen).not.toMatch(/method:\s*['"]POST['"]/);
    expect(adminScreen).not.toContain("/authority");
  });

  it("exposes account identity, sign out and tappable queue cards", () => {
    // Owner report 2026-12-29: the admin desk had no clickable action and no
    // way to see the signed-in account or leave it.
    expect(layout).toContain('testID="header-account"');
    // Sign out lives inside Account, not beside it in the header (owner
    // direction 2026-12-29).
    expect(layout).not.toContain('testID="header-sign-out"');
    const surfaces = readFileSync("src/screens/surfaces.tsx", "utf8");
    expect(surfaces).toContain('testID="sign-out"');
    // Booting the desk shows only the HOVIN mark: header and tab bar hidden.
    expect(adminScreen).toContain("navigation.setOptions");
    expect(adminScreen).toContain('tabBarStyle: booted');
    expect(adminScreen).toContain("phone.home?.account.email");
    expect(adminScreen).toContain("testID={`admin-queue-${item.id}`}");
    expect(adminScreen).toContain('testID="admin-sign-out"');
    expect(adminScreen).toContain('testID="admin-identity"');
  });

  it("leaves the handoff when the signed-in account switches workspaces", () => {
    // Owner report 2026-12-29: signing out of the desk handoff and back in as
    // an administrator stranded the router on /desk, rendering the fresh
    // admin plan as a handoff until a full restart.
    expect(deskScreen).toContain('plan.workspace !== "desk"');
    expect(deskScreen).toContain('router.replace("/(phone)")');
  });

  it("states the whole registry, not only the pendings", () => {
    // Owner report 2026-12-29: the desk showed only pending counts, then
    // operational-table counts (39/17) instead of the register (2,943 products
    // / 326 suppliers). It must state hotels, the register, the catalogue of
    // record and executed orders, and every figure must be a tappable card.
    // Missing counters fall back to zero so a build never crashes on an older server.
    expect(adminScreen).toContain("registry?.products ?? 0");
    expect(adminScreen).toContain("registry?.suppliers ?? 0");
    expect(adminScreen).toContain("registry?.areas ?? 0");
    expect(adminScreen).toContain("registry?.furniture ?? 0");
    expect(adminScreen).toContain("registry?.tableware ?? 0");
    expect(adminScreen).toContain("registry?.foodAndBeverage ?? 0");
    expect(adminScreen).toContain("registry?.produceSharePercent ?? 0");
    expect(adminScreen).toContain('suffix: "%"');
    expect(adminScreen).toContain("admin.registrySource");
    // The duplicate "0 approvals waiting" card and the unrequested "orders
    // executed" count are gone (owner report 2026-12-29).
    expect(adminScreen).not.toContain("admin.approvals");
    expect(adminScreen).not.toContain("admin.ordersExecuted");
    // Category cards render only when the server provides a positive value.
    expect(adminScreen).toContain("registry?.furniture ?? 0) > 0");
    expect(adminScreen).toContain("registry?.produceSharePercent ?? 0) > 0");
    expect(adminScreen).toContain("testID={`admin-metric-${item.id}`}");
  });

  it("opens the web desk through the signed handoff, never a bare URL", () => {
    // Owner report 2026-12-29: "Open the web desk" dropped Safari onto
    // /auth/complete ("Identity service is temporarily unavailable"). The
    // desk is opened through a Clerk ticket minted for this signed-in actor.
    expect(adminScreen).toContain("webDeskLink(");
    expect(adminScreen).not.toContain("Linking.openURL(`https://www.hotelsvendors.com");
    expect(deskScreen).toContain("openSignedWebDesk");
  });

  it("shows the 3D HOVIN mark while loading, never the loading sentence", () => {
    // Owner report 2026-12-29: remove "Loading this account"; show the HOVIN
    // logo, not the HOTELS VENDORS brand wordmark.
    const boot = readFileSync("src/components/BootSplash.tsx", "utf8");
    const ui = readFileSync("src/components/ui.tsx", "utf8");
    const launch = readFileSync("src/components/LaunchSequence.tsx", "utf8");
    expect(adminScreen).toContain("HovinLoader");
    expect(boot).toContain("HovinLoader");
    expect(boot).not.toContain("state.loading");
    expect(ui).toContain("HovinLoader");
    expect(launch).toContain("hovin-wordmark.png");
    expect(launch).not.toContain("hv-wordmark.png");
  });

  it("keeps the desk handoff for carrier and funder accounts", () => {
    expect(deskScreen).toContain("DeskSurface");
  });
});
