import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* Owner report 2026-12-29: /solutions/funders showed a hotel restaurant photo,
   /solutions/suppliers a hotel buffet, /eta-connect a lobby and
   /getting-started a laundry detergent bottle. Every pain-led page must carry
   a photograph that matches what the page is about.
   The 2026-12-31 recreation moved the four solutions pages into their own
   components; their imagery contracts moved with them. The still-template
   pages (eta-connect, security-overview, getting-started, pricing) keep their
   pins in pain-led/content.ts. */

const content = readFileSync("components/marketing/pain-led/content.ts", "utf8");

function blockOf(name: string) {
  const start = content.indexOf(`export const ${name}: PainLedContent`);
  expect(start).toBeGreaterThan(-1);
  return content.slice(start, start + 400);
}

function imageOf(name: string) {
  const block = blockOf(name);
  const match = block.match(/image: \{ src: "([^"]+)", alt: \[([^\]]+)\] \}/);
  expect(match).not.toBeNull();
  return { src: match![1], alt: match![2] };
}

function imagesOfComponent(path: string) {
  return readFileSync(path, "utf8");
}

describe("pain-led page imagery matches the page", () => {
  it("never shows a restaurant or buffet on the funder and supplier pages", () => {
    // recreated component pages (2026-12-31)
    const funders = imagesOfComponent("components/marketing/solutions-funders-page/solutions-funders-page.tsx");
    const suppliers = imagesOfComponent("components/marketing/solutions-suppliers-page/solutions-suppliers-page.tsx");
    const carriers = imagesOfComponent("components/marketing/solutions-carriers-page/solutions-carriers-page.tsx");
    expect(funders).not.toMatch(/restaurant|buffet/i);
    expect(suppliers).not.toMatch(/buffet/i);
    expect(carriers).not.toMatch(/marina/i);
    // template pages keep their recorded pins
    expect(imageOf("etaConnectContent").src).not.toContain("lobby-marble");
    expect(imageOf("securityContent").src).not.toContain("atelier-lobby");
    expect(imageOf("gettingStartedContent").src).not.toContain("laundry-detergent");
  });

  it("uses page-specific real photographs", () => {
    // recreated: suppliers answer from their own stock context (linen store),
    // funders meet in institutional interiors, carriers at hotel entrances
    const suppliers = imagesOfComponent("components/marketing/solutions-suppliers-page/solutions-suppliers-page.tsx");
    const funders = imagesOfComponent("components/marketing/solutions-funders-page/solutions-funders-page.tsx");
    expect(suppliers).toContain("/hero/source/linen-store.jpeg");
    expect(funders).toContain("/lobby-marble.jpg");
    expect(imageOf("etaConnectContent").src).toBe("/hero/source/hotel-manager-numbers.jpg");
    expect(imageOf("securityContent").src).toBe("/category-hotel-technology.webp");
    expect(imageOf("gettingStartedContent").src).toBe("/hovin-receiving-field.jpg");
  });

  it("describes the pricing photograph truthfully", () => {
    expect(imageOf("pricingContent").alt).toContain("Hotel room");
  });
});
