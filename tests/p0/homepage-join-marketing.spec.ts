import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const css = readFileSync("app/(marketing)/public-home.module.css", "utf8");

describe("homepage join marketing", () => {
  it("replaces the rejected directory and operating-network copy", () => {
    expect(page).not.toContain("Nothing suitable in the directory?");
    expect(page).not.toContain("Enter the operating network");
    expect(page).not.toContain("Open a workspace that matches your responsibility.");
    expect(page).not.toContain("Create hotel workspace");
    expect(page).not.toContain("Create vendor workspace");
    expect(page).not.toContain("Receiving operator");
    expect(page).not.toContain("View HOVIN workflow");

    expect(page).not.toContain("Can&apos;t find the right product yet?");
    expect(page).not.toContain("Custom demand");
    expect(page).toContain("When the catalogue ends, keep the trail intact.");
    expect(page).toContain("Open a sealed requirement");
    expect(page).toContain("Network entry");
    expect(page).toContain("The commercial trail starts with the role you actually play.");
    expect(page).toContain("Register your hotel");
    expect(page).toContain("Register as a vendor");
    expect(page).toContain("See how HOVIN works");
    expect(page).toContain("Vendor identity stays sealed until the authorized stage");
  });

  it("presents the sealed-requirement CTA as a ledger strip, not a wash card", () => {
    expect(css).toMatch(/\.requirement\{[^}]*background:transparent/s);
    expect(css).toMatch(/\.requirement\{[^}]*border-top:1px solid var\(--line\)/s);
    expect(css).not.toMatch(/\.requirement\{[^}]*linear-gradient/s);
  });

  it("keeps hotel and vendor self-serve registration destinations", () => {
    expect(page).toContain('href: "/hotels/signup"');
    expect(page).toContain('href: "/suppliers/signup"');
    expect(page).toContain('href: "/hovin"');
    expect(page).toContain("/login?redirect_url=%2Fworkspace%2Fmarketplace");
  });

  it("presents network entry as a premium charcoal operating map", () => {
    expect(css).toMatch(/\.join\{[^}]*background:#16191c/s);
    expect(css).toMatch(/\.join h2\{[^}]*color:#fff/s);
    expect(css).toContain(".joinSignal");
    expect(css).toMatch(/\.joinPaths\{[^}]*grid-template-columns:repeat\(3/s);
  });
});
