import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const proxySource = readFileSync(join(root, "proxy.ts"), "utf8");
const publicPathBlock = proxySource.match(/const PUBLIC_PATHS = new Set\(\[([\s\S]*?)\]\);/)?.[1] ?? "";

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? routeFiles(full) : entry.name === "route.ts" ? [full] : [];
  });
}

describe("public v2 read contract", () => {
  it("allows only the non-commercial directory read and the explicit assistant path", () => {
    const v2Paths = [...publicPathBlock.matchAll(/"(\/api\/v2\/[^"]+)"/g)].map((match) => match[1]);
    expect(v2Paths).toEqual(["/api/v2/directory"]);
    expect(proxySource).toContain('pathname === "/api/v2/assistant"');
  });

  it("keeps private v2 reads out of the public edge allow-list", () => {
    const privatePaths = [
      "/api/v2/catalog",
      "/api/v2/marketplace",
      "/api/v2/search",
      "/api/v2/hovin/sense",
      "/api/v2/mobile/invoice-status",
      "/api/v2/funding/readiness",
      "/api/v2/dashboard",
      "/api/v2/orders",
      "/api/v2/audit",
    ];
    for (const path of privatePaths) {
      expect(publicPathBlock).not.toContain(`"${path}"`);
      expect(proxySource).not.toContain(`pathname === "${path}"`);
    }
  });

  it("exposes only public directory fields and no supplier, source, stock, or price data", () => {
    const source = readFileSync(join(root, "app/api/v2/directory/route.ts"), "utf8");
    expect(source).toContain("Public, non-commercial discovery surface");
    expect(source).toContain("publicMarketplaceDirectoryProfileWhere");
    expect(source).toContain("publicDirectoryFields");
    expect(source).not.toMatch(/supplier:\s*\{/);
    expect(source).not.toContain("sourceUrl");
    expect(source).not.toContain("unitPrice");
    expect(source).not.toContain("stockQuantity");
  });

  it("requires getActor on every other v2 GET route", () => {
    const actorlessGetRoutes = routeFiles(join(root, "app/api/v2"))
      .filter((file) => {
        const source = readFileSync(file, "utf8");
        // requireHovinActor() is the shared mobile auth gate and itself calls
        // getActor(); no mobile GET route may bypass authentication.
        return /export (async )?function GET|export const GET/.test(source) && !/getActor\(|getOnboardingActor\(|requireHovinActor\(/.test(source);
      })
      .map((file) => relative(root, file))
      .sort();

    expect(actorlessGetRoutes).toEqual(["app/api/v2/directory/route.ts"]);
  });
});
