import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* Owner report 2026-12-29: /solutions/funders showed a hotel restaurant photo,
   /solutions/suppliers a hotel buffet, /eta-connect a lobby and
   /getting-started a laundry detergent bottle. These contracts pin each
   pain-led page to a photograph that matches what the page is about, and keep
   the shared layout on the HOVIN dark palette with compact cards. */

const content = readFileSync("components/marketing/pain-led/content.ts", "utf8");
const css = readFileSync("components/marketing/pain-led/pain-led-page.module.css", "utf8");

function imageOf(name: string) {
  const start = content.indexOf(`export const ${name}: PainLedContent`);
  expect(start).toBeGreaterThan(-1);
  const block = content.slice(start, start + 400);
  const match = block.match(/image: \{ src: "([^"]+)", alt: \[([^\]]+)\] \}/);
  expect(match).not.toBeNull();
  return { src: match![1], alt: match![2] };
}

describe("pain-led page imagery matches the page", () => {
  it("never shows a restaurant or buffet on the funder and supplier pages", () => {
    expect(imageOf("fundersContent").src).not.toContain("restaurant");
    expect(imageOf("suppliersContent").src).not.toContain("buffet");
    expect(imageOf("carriersContent").src).not.toContain("marina");
    expect(imageOf("etaConnectContent").src).not.toContain("lobby-marble");
    expect(imageOf("securityContent").src).not.toContain("atelier-lobby");
    expect(imageOf("gettingStartedContent").src).not.toContain("laundry-detergent");
  });

  it("uses page-specific real photographs", () => {
    expect(imageOf("fundersContent").src).toBe("/atelier-people.webp");
    expect(imageOf("suppliersContent").src).toBe("/hero/source/linen-store.jpeg");
    expect(imageOf("carriersContent").src).toBe("/hero-entrance.jpg");
    expect(imageOf("etaConnectContent").src).toBe("/hero/source/hotel-manager-numbers.jpg");
    expect(imageOf("securityContent").src).toBe("/category-hotel-technology.webp");
    expect(imageOf("gettingStartedContent").src).toBe("/hovin-receiving-field.jpg");
  });

  it("describes the pricing photograph truthfully", () => {
    expect(imageOf("pricingContent").alt).toContain("Hotel room");
  });
});

describe("pain-led pages use the HOVIN dark palette and compact cards", () => {
  it("sets the OLED HOVIN ground and purple accent tokens", () => {
    expect(css).toContain("--pl-ground: #000000");
    expect(css).toContain("--pl-surface: #141416");
    expect(css).toContain("--pl-purple: #7a4e9c");
    expect(css).toContain("--pl-neon:");
  });

  it("lays problems, steps and tools out as compact multi-column cards", () => {
    expect(css).toMatch(/\.problemList\s*\{[^}]*grid-template-columns:\s*repeat\(3/);
    expect(css).toMatch(/\.stepList\s*\{[^}]*grid-template-columns:\s*repeat\(4/);
    expect(css).toMatch(/\.toolGrid\s*\{[^}]*grid-template-columns:\s*repeat\(3/);
  });
});
