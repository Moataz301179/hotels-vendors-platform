import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const require = createRequire(import.meta.url);
const postcss = require("postcss");
const localByDefault = require("next/dist/compiled/postcss-modules-local-by-default");
const scopeModules = require("next/dist/compiled/postcss-modules-scope");
const { getCssModuleLocalIdent } = require("next/dist/build/webpack/config/blocks/css/loaders/getCssModuleLocalIdent");
const { JSDOM } = require("jsdom");

const root = process.cwd();
const cssPath = resolve(root, "components/dashboards/hotel/synthetic-recommendation-panel.module.css");
const boundaryPath = resolve(root, "lib/demo/synthetic-panel-boundary.ts");

type Exports = Record<string, string>;

function compileCssModule(): { css: string; exports: Exports } {
  const context = { rootContext: root, resourcePath: cssPath };
  const options = { context: root };
  const result = postcss([
    localByDefault({ mode: "pure" }),
    scopeModules({
      generateScopedName: (exportName: string) =>
        getCssModuleLocalIdent(context, undefined, exportName, options),
      generateExportEntry: (exportName: string, scopedName: string) => ({
        key: exportName,
        value: scopedName,
      }),
    }),
  ]).process(readFileSync(cssPath, "utf8"), { from: cssPath });

  const exports: Exports = {};
  result.root.walkRules(":export", (rule: { walkDecls: (cb: (decl: { prop: string; value: string }) => void) => void }) => {
    rule.walkDecls((decl) => {
      exports[decl.prop] = decl.value;
    });
  });

  return { css: result.css, exports };
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function stateSelector(css: string, exports: Exports, state: string): string {
  const control = exports[`stateControl${capitalize(state)}`];
  const target = exports[`state${capitalize(state)}`];
  const states = exports.demoStates;
  const matches: string[] = [];

  postcss.parse(css).walkRules((rule: {
    selectors: string[];
    nodes: Array<{ prop?: string; value?: string }>;
  }) => {
    if (!rule.nodes.some((node) => node.prop === "display" && node.value === "block")) return;
    for (const selector of rule.selectors) {
      if (
        selector.includes(":checked") &&
        selector.includes(control) &&
        selector.includes(states) &&
        selector.includes(target)
      ) {
        matches.push(selector.trim());
      }
    }
  });

  expect(matches).toHaveLength(1);
  return matches[0];
}

describe("synthetic recommendation compiled state controls", () => {
  const states = ["ready", "stale", "incomplete", "empty"] as const;

  it("uses Next's CSS-module scoped selectors to show exactly one state at a time", async () => {
    const { css, exports } = compileCssModule();
    const selectors = Object.fromEntries(
      states.map((state) => [state, stateSelector(css, exports, state)]),
    ) as Record<(typeof states)[number], string>;

    for (const state of states) {
      expect(exports[`stateControl${capitalize(state)}`]).toBeTruthy();
      expect(exports[`state${capitalize(state)}`]).toBeTruthy();
    }
    expect(css).not.toContain("#synthetic-recommendation-demo-ready");

    const focusSelectorExists = postcss.parse(css).nodes.some(
      (node) =>
        node.type === "rule" &&
        node.selector.includes(":focus-visible") &&
        node.selector.includes(exports.demoRadio) &&
        node.selector.includes(exports.demoLabel),
    );
    expect(focusSelectorExists).toBe(true);

    vi.resetModules();
    vi.doMock(cssPath, () => ({ default: exports }));
    vi.doMock(boundaryPath, () => ({ canRenderSyntheticRecommendationDemo: () => true }));
    const { SyntheticRecommendationPanel } = await import(
      "../../components/dashboards/hotel/synthetic-recommendation-panel"
    );
    const html = renderToStaticMarkup(createElement(SyntheticRecommendationPanel));
    const document = new JSDOM(`<!doctype html><html><body>${html}</body></html>`).window.document;

    const radios = Array.from(document.querySelectorAll<HTMLInputElement>(
      'input[name="synthetic-recommendation-demo-state"]',
    ));
    expect(radios).toHaveLength(states.length);

    states.forEach((state, index) => {
      const control = exports[`stateControl${capitalize(state)}`];
      const radio = radios[index];
      expect(radio.type).toBe("radio");
      expect(radio.id).toBe(control);
      expect(radio.classList.contains(control)).toBe(true);
      const label = document.querySelector<HTMLLabelElement>(`label[for="${control}"]`);
      expect(label?.textContent).toBeTruthy();
    });

    const expectedText: Record<(typeof states)[number], string[]> = {
      ready: [
        "SAVED SYNTHETIC",
        "452.80 EGP",
        "400.00",
        "307.00",
        "200.00",
        "145.80",
        "Violations reported: 0",
      ],
      stale: ["Recalculation required", "No current recommendation, allocation, total, or budget result"],
      incomplete: ["Incomplete · blocked", "No allocation or total is available"],
      empty: ["Empty", "No saved result is present"],
    };

    for (const state of states) {
      const radio = radios[states.indexOf(state)];
      radio.click();

      for (const candidate of states) {
        const visible = document.querySelectorAll(selectors[candidate]);
        expect(visible).toHaveLength(candidate === state ? 1 : 0);
      }

      const shown = document.querySelector(selectors[state]);
      for (const phrase of expectedText[state]) {
        expect(shown?.textContent).toContain(phrase);
      }

      if (state !== "ready") {
        expect(document.querySelectorAll(selectors.ready)).toHaveLength(0);
        expect(shown?.textContent).not.toContain("452.80 EGP");
      }
    }
  });
});
