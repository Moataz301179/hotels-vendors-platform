import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const network = readFileSync("components/marketing/network-entry.tsx", "utf8");
const css = readFileSync("components/marketing/network-entry.module.css", "utf8");
const homeCss = readFileSync("app/(marketing)/public-home.module.css", "utf8");

describe("homepage network entry", () => {
  it("renders the editorial homepage and keeps the connected role switchboard intact", () => {
    expect(page).toContain("<HomepageEditorial");
    expect(network).toContain("Your role becomes a live connection into the commercial trail.");
    expect(network).toContain("Role switchboard");
    expect(network).toContain("Open entry points / 03");
    expect(network).toContain('id: "hotel"');
    expect(network).toContain('id: "supplier"');
    expect(network).toContain('id: "receiving"');
    expect(network).not.toContain("joinPath");
  });

  it("keeps self-serve destinations and controlled partner language", () => {
    expect(network).toContain('href: "/hotels/signup"');
    expect(network).toContain('href: "/suppliers/signup"');
    expect(network).toContain('href: "/hovin"');
    expect(network).toContain("Carriers and funders enter through controlled partner onboarding.");
    // The redesigned homepage exposes the same three role destinations through
    // the editorial strip; no raw Clerk widget is mounted on the public page.
    expect(editorial).toContain('href: "/hotels"');
    expect(editorial).toContain('href: "/suppliers/join"');
    expect(editorial).toContain('href: "/hovin"');
    expect(page).not.toContain("<SignUp");
  });

  it("uses a connected map, a selected-role console, and real keyboard interaction", () => {
    expect(network).toContain('role="tablist"');
    expect(network).toContain('role="tab"');
    expect(network).toContain("ArrowLeft");
    expect(network).toContain("ArrowRight");
    expect(css).toContain(".lanes");
    expect(css).toContain(".laneHotel");
    expect(css).toContain(".laneSupplier");
    expect(css).toContain(".laneReceiving");
    expect(css).toContain(".console");
    expect(css).toContain("@keyframes lane-trace");
  });

  it("keeps the sourcing atlas as editorial rows rather than boxed cards", () => {
    expect(homeCss).toMatch(/\.categoryGrid\s*\{[^}]*grid-template-columns: repeat\(2/s);
    const cardRule = homeCss.match(/\.categoryCard\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(cardRule).toContain("grid-template-columns");
    expect(cardRule).toContain("border-top: 1px solid var(--hv-border)");
    expect(cardRule).toContain("background: transparent");
    expect(cardRule).not.toContain("border: 1px solid var(--hv-border)");
    expect(cardRule).not.toContain("background: var(--hv-surface)");
  });

  it("uses only the institutional hv tokens without gradients or legacy hex", () => {
    expect(css).toContain("var(--hv-border)");
    expect(css).toContain("var(--hv-header)");
    expect(css).toContain("var(--hv-text-primary)");
    expect(css).toContain("var(--hv-button-bg)");
    expect(css).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
    expect(css).not.toMatch(/linear-gradient/i);
  });
});
