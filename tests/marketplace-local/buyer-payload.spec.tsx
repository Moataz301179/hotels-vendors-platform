import { readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocalCatalogue } from "../../components/marketplace-local/catalogue";
import { buildBuyerCatalogue, RFQ_LABEL } from "../../lib/marketplace-local/buyer-catalogue";
import { loadCategoryTree } from "../../lib/marketplace-local/category-tree";
import type { ListedProduct } from "../../lib/marketplace-local/seed";
import { passingImageReport } from "./fixtures";

const tree = () =>
  loadCategoryTree(
    JSON.parse(
      readFileSync(path.join(process.cwd(), "docs/marketplace/inputs/category-tree.json"), "utf8"),
    ) as unknown,
  );

const product = (overrides: Partial<ListedProduct> & { id: string }): ListedProduct => ({
  sourceRow: 10,
  name: "Kernel rice 1kg pack",
  unit: "pack",
  departmentKey: "food-dry-goods",
  sub: "Rice, pasta & grains",
  qualityScore: 3,
  sourceQualityScore: null,
  localQualityScore: 3,
  qualityBasis: "local-image",
  imageQuality: passingImageReport(),
  photoFile: "00001_local.jpg",
  rightsStatus: "PENDING_RIGHTS",
  localOnly: true,
  ...overrides,
});

const listed = () => [
  product({ id: "a", name: "Kernel rice 1kg pack" }),
  product({
    id: "b",
    name: "RONA Mango Nectar 1L Bottle",
    departmentKey: "beverages",
    sub: null,
    unit: "bottle",
    sourceRow: 11,
  }),
];

const photos = { a: "local:kernel.jpg", b: "local:mango.jpg" };
const build = (overrides: Partial<Parameters<typeof buildBuyerCatalogue>[0]> = {}) =>
  buildBuyerCatalogue({
    tree: tree(),
    listed: listed(),
    photos,
    windowSeed: "2026-11-29",
    perDepartment: 3,
    ...overrides,
  });

describe("buyer payload", () => {
  it("exposes exactly the five allowed card fields", () => {
    const catalogue = build();
    const cards = catalogue.departments.flatMap((d) => d.cards);
    expect(cards).toHaveLength(2);
    for (const card of cards) {
      expect(Object.keys(card).sort()).toEqual(["category", "id", "name", "photo", "unit"]);
      expect(card.name.length).toBeGreaterThan(0);
      expect(card.photo.length).toBeGreaterThan(0);
      expect(typeof card.unit).toBe("string");
    }
  });

  it("shows no unit when the registry has none", () => {
    const noUnit = product({
      id: "c",
      name: "Scallops",
      unit: "",
      departmentKey: "fresh-chilled-frozen",
      sub: null,
      sourceRow: 12,
    });
    const catalogue = build({
      listed: [...listed(), noUnit],
      photos: { ...photos, c: "local:scallops.jpg" },
    });
    const card = catalogue.departments.flatMap((d) => d.cards).find((c) => c.id === "c");
    expect(card?.unit).toBe("");
    const html = renderToStaticMarkup(<LocalCatalogue catalogue={catalogue} />);
    // One separator is static masthead copy; the other two belong to the
    // cards with a recorded unit. The unitless card renders no separator.
    expect(html.match(/·/g) ?? []).toHaveLength(3);
  });

  it("contains no price, supplier, source URL or stock in data or rendered HTML", () => {
    // Even if non-buyer fields were present on an internal record, the pure
    // payload builder must not carry them through.
    const secret = Object.assign(product({ id: "secret", name: "Hidden terms", sourceRow: 12 }), {
      supplierName: "Secret Supplier Ltd",
      sourceUrl: "https://supplier.example.com/private",
      unitPrice: 100,
      stockQuantity: 5,
    });
    const catalogue = build({ listed: [...listed(), secret] });
    const payload = JSON.stringify(catalogue);
    for (const forbidden of [
      "supplier", "Supplier", "sourceUrl", "http", "stock", "price", "EGP", "Private",
    ]) {
      expect(payload).not.toContain(forbidden);
    }
    const html = renderToStaticMarkup(<LocalCatalogue catalogue={catalogue} />);
    for (const forbidden of ["supplier", "Supplier", "sourceUrl", "EGP", "price", "Private"]) {
      expect(html).not.toContain(forbidden);
    }
    expect(html).toContain(RFQ_LABEL);
  });

  it("never renders an empty card when a photo is missing", () => {
    const catalogue = build({ photos: { a: "local:kernel.jpg" } });
    const cards = catalogue.departments.flatMap((d) => d.cards);
    expect(cards.map((c) => c.id)).toEqual(["a"]);
    const html = renderToStaticMarkup(<LocalCatalogue catalogue={catalogue} />);
    expect(html.match(/Request for quote/g) ?? []).toHaveLength(1);
    expect(html).not.toContain("RONA Mango Nectar");
    expect(html).not.toContain("alt=\"\"");
  });

  it("hides unfilled departments and sub-branches in the sidebar", () => {
    const catalogue = build();
    expect(catalogue.sidebar.map((d) => d.key)).toEqual(["food-dry-goods", "beverages"]);
    expect(catalogue.sidebar[0].sub.map((s) => s.label)).toEqual(["Rice, pasta & grains"]);
    expect(catalogue.sidebar[1].sub).toEqual([]);
    expect(catalogue.departments.map((d) => d.key)).toEqual(["food-dry-goods", "beverages"]);
  });

  it("numbers visible department headings 01..N in sidebar order with no gaps", () => {
    // These are tree positions 1, 3 and 7 before renumbering; the preview must
    // show 01, 02, 03 instead of inheriting the tree's gaps.
    const paper = product({
      id: "c",
      name: "Jumbo compressed roll",
      unit: "roll",
      departmentKey: "paper-disposables",
      sub: null,
      sourceRow: 12,
    });
    const catalogue = build({
      listed: [...listed(), paper],
      photos: { ...photos, c: "local:paper.jpg" },
    });
    const keys = ["food-dry-goods", "beverages", "paper-disposables"];

    expect(catalogue.departments.map((d) => d.key)).toEqual(keys);
    expect(catalogue.departments.map((d) => d.displayOrder)).toEqual([1, 2, 3]);
    expect(catalogue.sidebar.map((d) => d.key)).toEqual(keys);

    const html = renderToStaticMarkup(<LocalCatalogue catalogue={catalogue} />);
    expect(html).toContain(">01<");
    expect(html).toContain(">02<");
    expect(html).toContain(">03<");
    expect(html).not.toContain(">07<");
  });

  it("renders card photos contained on white, never cropped or stretched", () => {
    const css = readFileSync(
      path.join(process.cwd(), "components/marketplace-local/catalogue.module.css"),
      "utf8",
    );
    const photoRule = css.match(/\.photo\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(photoRule).toContain("object-fit: contain");
    expect(photoRule).toContain("background: #fff");
    expect(photoRule).not.toContain("object-fit: cover");
    expect(renderToStaticMarkup(<LocalCatalogue catalogue={build()} />)).toContain("<img");
  });
});
