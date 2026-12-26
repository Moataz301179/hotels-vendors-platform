import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* App Store Review Guideline 5.1.1(v): an app that lets a person create an
   account must let that person delete it from inside the app. A support email
   is not sufficient. This is a hard submission blocker, so both halves — the
   endpoint and the in-app path — are pinned here. */

const route = readFileSync("app/api/v2/me/route.ts", "utf8");
const surface = readFileSync("mobile/src/screens/surfaces.tsx", "utf8");
const accountScreen = readFileSync("mobile/app/(phone)/account.tsx", "utf8");
const client = readFileSync("mobile/src/api/hovin.ts", "utf8");

describe("the deletion endpoint is deliberate and auditable", () => {
  it("requires an explicit confirmation token", () => {
    expect(route).toContain('body?.confirm !== "DELETE"');
    expect(route).toContain("CONFIRMATION_REQUIRED");
  });

  it("removes personal identifiers in place rather than orphaning records", () => {
    expect(route).toContain("deleted-${user.id}@invalid.hotelsvendors");
    expect(route).toContain('name: "Deleted account"');
    expect(route).toContain("phone: null");
    expect(route).toContain("passwordHash: null");
    expect(route).toContain("deletedAt");
  });

  it("writes the deletion to the tamper-evident audit log", () => {
    expect(route).toContain("appendAuditEntry");
    expect(route).toContain('actionType: "DELETE"');
  });

  it("ends the session everywhere by removing the identity last", () => {
    const clerk = route.indexOf("deleteUser(user.clerkUserId)");
    const anonymise = route.indexOf("tx.user.update");
    expect(clerk).toBeGreaterThan(-1);
    expect(clerk).toBeGreaterThan(anonymise);
  });

  it("never lets a self-service call remove the last operator", () => {
    expect(route).toContain('user.platformRole === "ADMIN"');
    expect(route).toContain("ADMIN_DELETION_REQUIRES_OPERATOR");
  });
});

describe("the app offers deletion in-app", () => {
  it("requires two taps", () => {
    expect(surface).toContain("setDeleteArmed(true)");
    expect(surface).toContain("deleteArmed ?");
    expect(surface).toContain('testID="delete-account-confirm"');
  });

  it("is wired to the endpoint and then signs out", () => {
    expect(client).toContain("deleteAccount:");
    expect(client).toContain("confirm: 'DELETE'");
    expect(accountScreen).toContain("deleteAccount()");
    expect(accountScreen).toContain('router.replace("/sign-in")');
  });

  it("explains what is removed and what stays with the organisation", () => {
    expect(surface).toContain('t("account.deleteHint")');
  });
});
