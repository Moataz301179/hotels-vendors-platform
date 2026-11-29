import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const NAMES = [
  "Coca-Cola Egypt",
  "Al Ahram Beverages Company (Fayrouz)",
  "Lychee Egypt",
  "SinaCola Soft Drinks Company",
  "Taiba Farms / Taiba Chicken",
  "Dainty Foods (Al-Tawheed Poultry Products)",
  "Al-Arabia Co. (Farm Freez)",
  "Foodina (Ismailia Food Industries Co.)",
  "Regina Company for Pasta Industries",
  "Egyptian Swiss Group",
  "Wakalex for Industry and Trade Co.",
  "Kazan for Detergents & Cosmetics",
  "TCL Overseas (Technical Chemical Laboratories)",
  "Intercare Egypt",
  "Flora – Pyramids Paper Mills S.A.E",
  "Dandy Tissue",
  "Nile Textile Industries",
  "Haddad Group",
  "Fathy Mahmoud - Egyptian German Porcelain",
  "Alexandria Metal Works (AMW)",
  "Compac Glass Engineering Industries S.A.E",
  "Cairo Marketing Company (CMC)",
  "KEF - Kitchen Equipment Factory",
  "Mayekawa Egypt (Mycom Egypt)",
  "Hellen's Group",
];

const registry = JSON.parse(readFileSync("data/registry-supplier-logos.json", "utf8")) as Array<{ name: string; logo?: string }>;
const ui = readFileSync("lib/i18n/translations/ui.ts", "utf8");
const lib = readFileSync("lib/registry/registry-supplier-logos.ts", "utf8");
const page = readFileSync("app/(marketing)/page.tsx", "utf8");

describe("curated homepage supplier strip", () => {
  it("lists exactly 25 known Egyptian hotel suppliers, each resolving to a live logo file", () => {
    expect(NAMES).toHaveLength(25);
    const byName = new Map(registry.map((row) => [row.name, row.logo]));
    for (const name of NAMES) {
      const logo = byName.get(name);
      expect(logo, `missing registry row: ${name}`).toBeTruthy();
      expect(existsSync(join("public", String(logo))), `missing logo file for ${name}`).toBe(true);
    }
  });

  it("wires the homepage strip to the curated marks", () => {
    expect(lib).toContain("CURATED_HOME_SUPPLIER_NAMES");
    expect(lib).toContain("export function getHomepageCuratedSupplierMarks");
    expect(page).toContain("getHomepageCuratedSupplierMarks()");
    expect(page).not.toContain("getHomepageSupplierMarks(24)");
  });

  it("keeps the strip wording neutral in English and Arabic", () => {
    expect(ui).toContain('"home.supplierNetworkTitle": "suppliers in the HV registry"');
    expect(ui).toContain("Supplier logos belong to their owners. A registry listing is not a partnership or endorsement.");
    expect(ui).toContain("موردًا في سجل HV");
    expect(ui).toContain("شعارات الموردين ملك لأصحابها. الإدراج في السجل ليس شراكة أو تأييدًا.");
    expect(ui).not.toContain('"home.supplierNetworkTitle": "partners"');
  });
});
