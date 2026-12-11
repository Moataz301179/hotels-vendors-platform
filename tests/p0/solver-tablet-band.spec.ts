import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The plan table is six grid tracks wide. Between 981px and 1150px the desktop
   split left the board narrower than the row, so the row pushed out of its
   column and the plan box — already a 520px vertical scroller — turned into a
   nested scroll trap. The band between the phone layout and the desktop layout
   now owns that range: stacked copy, six compacted tracks, no inner scroll.
   Above 1150px the desktop tracks must stay exactly as they were; below 720px
   the phone card layout must stay exactly as it was. */
const css = readFileSync("components/marketing/home-solver-motion.module.css", "utf8");

const balance = (source: string, from: number) => {
  let depth = 0;
  for (let i = source.indexOf("{", from); i > -1 && i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    else if (source[i] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(from, i + 1);
    }
  }
  return source.slice(from);
};

const bandOpening = "@media (min-width: 720px) and (max-width: 1150px) {";
const bandStart = css.indexOf(bandOpening);
const band = bandStart === -1 ? "" : balance(css, bandStart).replace(/\/\*[\s\S]*?\*\//g, "");
const rule = (name: string) => {
  const at = band.search(new RegExp(`(^|\\n)\\s*\\.${name}(,\\s*\\n[^\\{]*)?\\s*\\{`));
  return at === -1 ? "" : balance(band, at);
};

describe("solver table on a tablet", () => {
  it("declares one band, between the phone and desktop layouts", () => {
    expect(bandStart).toBeGreaterThan(-1);
    expect(css.indexOf("/* Phone layout (owner round")).toBeLessThan(bandStart);
    expect(css.split(bandOpening)).toHaveLength(2);
    expect(css).not.toContain("@media (max-width: 1150px)");
    expect(css).not.toContain("@media (max-width: 1160px)");
  });

  it("stacks the copy above the board so the plan gets the full width", () => {
    expect(rule("shell")).toContain('grid-template-areas: "summary" "head" "copy" "board"');
    expect(rule("shell")).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(rule("copy")).toContain("position: static");
    expect(rule("copy")).toContain("max-height: none");
    expect(rule("copy")).toContain("overflow: visible");
  });

  it("compacts the six tracks and lets every cell shrink", () => {
    expect(rule("row")).toContain("minmax(84px, 1.2fr) 148px 62px 80px 52px minmax(118px, 1fr)");
    expect(rule("headRow")).toContain("gap: 8px");
    expect(band).toContain(".headRow > *,");
    expect(band).toContain("min-width: 0");
    expect(rule("cellSupplier")).toContain("text-overflow: ellipsis");
    expect(rule("cellStatus")).toContain("white-space: normal");
  });

  it("releases the nested vertical scroll inside the plan", () => {
    expect(rule("rows")).toContain("height: auto");
    expect(rule("rows")).toContain("overflow: visible");
    expect(rule("rows")).not.toContain("overflow-y: auto");
  });

  it("keeps the 44px stepper and the wrapping presets", () => {
    expect(css).toContain(".stepper button { width: 44px; min-height: 44px;");
    expect(css.match(/\.presets \{[^}]*\}/)?.[0]).toContain("flex-wrap: wrap");
    expect(css).toContain(".presetBtn {\n  min-height: 44px;");
  });

  it("leaves the desktop band above 1150px untouched", () => {
    const desktop = css.match(/\.headRow,\n\.row \{\n  display: grid;\n  grid-template-columns: ([^;]+);/);
    expect(desktop?.[1].trim()).toBe(
      "minmax(96px, 1.2fr) 148px minmax(70px, 0.7fr) minmax(86px, 0.8fr) 52px minmax(124px, 1fr)"
    );
    expect(css).toContain("@media (max-width: 980px)");
  });
});
