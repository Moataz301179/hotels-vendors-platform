import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SYNTHETIC_DEMO_STATES,
  SYNTHETIC_RECOMMENDATION_DEMO,
} from "@/lib/demo/synthetic-recommendation-demo";

vi.mock("server-only", () => ({}));

const root = process.cwd();
const read = (relativePath: string) => readFileSync(resolve(root, relativePath), "utf8");

const originalNodeEnv = process.env.NODE_ENV;
const originalDemoFlag = process.env.HV_SYNTHETIC_PANEL_DEMO;

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
  if (originalDemoFlag === undefined) delete process.env.HV_SYNTHETIC_PANEL_DEMO;
  else process.env.HV_SYNTHETIC_PANEL_DEMO = originalDemoFlag;
  vi.unstubAllEnvs();
});

async function loadGate() {
  vi.resetModules();
  return import("@/lib/demo/synthetic-panel-boundary");
}

describe("atelier homepage controls", () => {
  const homepage = read("components/marketing/homepage-editorial.tsx");

  it("uses local state and tab semantics for the role and step controls", () => {
    expect(homepage).toContain("useState(0)");
    expect(homepage).toContain('role="tablist"');
    expect(homepage).toContain('role="tab"');
    expect(homepage).toContain('aria-selected={index === activeRole}');
    expect(homepage).toContain('aria-selected={index === activeStep}');
    expect(homepage).toContain("aria-controls");
    expect(homepage).toContain("moveAtelierTabFocus");
    expect(homepage).toContain('aria-live="polite"');
  });

  it("shows only bounded intended-process copy for the new states", () => {
    for (const phrase of [
      "From what you need to what arrives.",
      "Respond against one record.",
      "Review a funding request when funding is needed, linked to the same purchase record.",
      "Funding is conditional and does not imply approval or guaranteed settlement.",
      "التمويل مشروط ولا يعني الموافقة أو تسوية مضمونة.",
      "The accountable authorized reviewer reviews the proposed purchase.",
      "Record quantities received and any differences against that record.",
      "Compare purchase, receiving and invoice records and identify differences.",
      "not proof that every flow is live",
    ]) {
      expect(homepage).toContain(phrase);
    }
    expect(homepage).not.toContain("stays separate from the purchase record");
    expect(homepage).not.toContain("automatically approved");
    expect(homepage).not.toContain("Save");
    expect(homepage).not.toContain("fees");
  });

  it("uses the established mauve slate palette in homepage-scoped presentation only", () => {
    const css = read("components/marketing/homepage-editorial.module.css");
    for (const token of [
      "--home-paper: #E9E8EC",
      "--home-ink: #4C404E",
      "--home-olive: #6B5D6B",
      "--hv-text-secondary: #6B5D6B",
      "--hv-button-bg: #4C404E",
      "--hv-button-text: #FFFFFF",
      "--hv-accent-focus: #4C404E",
      'background: #E9E8EC;',
      'background: #202027;',
      'background: #FFFFFF;',
      "--home-ink: #F2F2F2;",
      "--hv-text-primary: #F2F2F2;",
      "--hv-accent-focus: #C8BECA;",
    ]) {
      expect(css).toContain(token);
    }
    for (const stale of [
      "#22272E",
      "#5A6070",
      "#F6F3ED",
      "#202522",
      "#E4E0D7",
      "#646C5A",
      "#9B845B",
      "#2A2E2B",
    ]) {
      expect(css).not.toContain(stale);
    }
  });
});

describe("honest public navigation and scoped HOVIN copy", () => {
  const nav = read("components/marketing/site-nav.tsx");
  const css = read("components/marketing/public-nav.module.css");
  const translations = read("lib/i18n/translations/ui.ts");
  const hovinPage = read("app/(marketing)/hovin/page.tsx");
  const hovinPreview = read("components/marketing/hovin-app-tabs-preview.tsx");
  const carriers = read("app/(marketing)/solutions/carriers/page.tsx");

  it("keeps Market Insights visible but unavailable without inventing a destination", () => {
    expect(nav).toContain('label: "nav.marketInsights"');
    expect(nav).toContain("unavailableMoreLinks");
    expect(nav).toContain('data-nav-item="market-insights-unavailable"');
    expect(nav).not.toContain('{ href: "/solutions", label: "nav.marketInsights" }');
    expect(translations).toContain('"nav.marketInsightsUnavailable": "Market insights is not published yet"');
    expect(translations).toContain('"nav.unavailable": "غير متاح"');
  });

  it("gives theme and language controls persistent icons plus accessible names", () => {
    expect(nav).toContain("Globe2");
    expect(nav).toContain("Moon");
    expect(nav).toContain("Sun");
    expect(nav).toContain('data-nav-utility="theme"');
    expect(nav).toContain('data-nav-utility="language"');
    expect(nav).toContain("theme.switchDark");
    expect(nav).toContain("language.switchEnglish");
    expect(css).toContain(".utilityButton {");
    expect(css).toContain(".language {");
    expect(css).toContain(".utilityIcon {");
    expect(nav).toContain("closeOpenDropdownOnEscape");
  });

  it("frames HOVIN and carrier views as intended scope, not a live sign-off sequence", () => {
    for (const source of [hovinPage, hovinPreview, carriers]) {
      expect(source).toMatch(/intended|Intended/);
      expect(source).toMatch(/illustrative|Illustrative/);
    }
    expect(hovinPage).not.toContain("The next accountable reviewer records an authorized sign-off");
    expect(hovinPreview).not.toContain("LIVE HANDOFF");
    expect(carriers).not.toContain("Built today");
  });
});

describe("synthetic recommendation UI demo boundary", () => {
  it("is server-enforced and disabled unless the explicit non-production flag is set", async () => {
    const source = read("lib/demo/synthetic-panel-boundary.ts");
    expect(source).toContain('import "server-only"');
    expect(source).toContain('process.env.HV_SYNTHETIC_PANEL_DEMO === "1"');

    process.env.NODE_ENV = "production";
    process.env.HV_SYNTHETIC_PANEL_DEMO = "1";
    expect((await loadGate()).canRenderSyntheticRecommendationDemo()).toBe(false);

    process.env.NODE_ENV = "development";
    delete process.env.HV_SYNTHETIC_PANEL_DEMO;
    expect((await loadGate()).canRenderSyntheticRecommendationDemo()).toBe(false);

    process.env.NODE_ENV = "development";
    process.env.HV_SYNTHETIC_PANEL_DEMO = "1";
    expect((await loadGate()).canRenderSyntheticRecommendationDemo()).toBe(true);
  });

  it("is mounted only from a server dashboard layout behind the gate", () => {
    expect(read("app/(app)/dashboard/page.tsx")).not.toContain("SyntheticRecommendationPanel");
    const layout = read("app/(app)/dashboard/layout.tsx");
    expect(layout).toContain('import { SyntheticRecommendationPanel }');
    expect(layout).toContain("canRenderSyntheticRecommendationDemo()");
    expect(layout).toContain('actor?.platformRole === "HOTEL"');
    expect(layout).not.toContain('"use client"');
    expect(layout).not.toContain("window.location");
  });

  it("preserves the accepted synthetic payload values", () => {
    expect(SYNTHETIC_RECOMMENDATION_DEMO.schema).toBe("hv.reco_buyer_display/2");
    expect(SYNTHETIC_RECOMMENDATION_DEMO.status).toBe("NON_BINDING_SYNTHETIC_RECOMMENDATION");
    expect(SYNTHETIC_RECOMMENDATION_DEMO.totalEgp).toBe("452.80");
    expect(SYNTHETIC_RECOMMENDATION_DEMO.totalPiastres).toBe(45280);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.recommendedItems).toHaveLength(6);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.recommendedItems.map((item) => item.supplier)).toEqual([
      "Supplier 1",
      "Supplier 2",
      "Supplier 2",
      "Supplier 1",
      "Supplier 3",
      "Supplier 3",
    ]);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.recommendedItems.map((item) => item.quantity)).toEqual([
      2, 12, 12, 6, 6, 6,
    ]);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.recommendedItems.map((item) => item.period)).toEqual([
      1, 1, 2, 1, 1, 2,
    ]);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.budgets).toEqual([
      { category: "HOUSEKEEPING", budgetEgp: "400.00", recommendedSpendEgp: "307.00", withinBudget: true },
      { category: "STEWARDING", budgetEgp: "200.00", recommendedSpendEgp: "145.80", withinBudget: true },
    ]);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.violationsReported).toBe(0);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.rulesCheckedByEngine).toHaveLength(12);
    expect(SYNTHETIC_RECOMMENDATION_DEMO.nextStep).toBe("REQUIRES_AUTHORIZED_REVIEW");
    expect(Object.values(SYNTHETIC_RECOMMENDATION_DEMO.executionStatus)).toEqual([
      "NOT_EXECUTED",
      "NOT_EXECUTED",
      "NOT_EXECUTED",
      "NOT_EXECUTED",
      "NOT_EXECUTED",
    ]);
  });

  it("restores the cost basis and provides four labelled local UI states", () => {
    const data = read("lib/demo/synthetic-recommendation-demo.ts");
    const panel = read("components/dashboards/hotel/synthetic-recommendation-panel.tsx");

    expect(data).toContain('taxEgp: "0.00"');
    expect(data).toContain('deliveryEgp: "0.00"');
    expect(data).toContain("tax is not modeled by the engine");
    expect(data).toContain("no pack conversion");
    expect(data).toContain("not a landed-cost optimization");
    expect(data).toContain("any change requires recalculation");
    expect(data).toContain("Unknown real tax or delivery costs are never set to zero");
    expect(SYNTHETIC_DEMO_STATES.map((state) => state.id)).toEqual([
      "ready",
      "stale",
      "incomplete",
      "empty",
    ]);
    expect(panel).toContain("Local UI demos");
    expect(panel).toContain("not adapter checks");
    expect(panel).toContain("SAVED SYNTHETIC");
    expect(panel).toContain("not live validation, an authority decision, or a");
    expect(panel).toContain("current-price guarantee");
    expect(panel).toContain("Recalculation required");
    expect(panel).toContain("Incomplete · blocked");
    expect(panel).toContain("Empty");
  });

  it("has no buyer-facing transaction action or external integration surface", () => {
    const panel = read("components/dashboards/hotel/synthetic-recommendation-panel.tsx");
    for (const forbidden of [
      "fetch(",
      "axios",
      "localStorage",
      "sessionStorage",
      "indexedDB",
      "<button",
      "<a ",
      "href=",
      "onClick",
      "process.env",
      "sourceUrl",
      "hash",
      "technical_package",
    ]) {
      expect(panel).not.toContain(forbidden);
    }
  });
});
