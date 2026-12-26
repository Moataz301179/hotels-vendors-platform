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

  it("keeps the desk handoff for carrier and funder accounts", () => {
    expect(deskScreen).toContain("DeskSurface");
  });
});
