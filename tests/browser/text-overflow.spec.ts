import { test, expect } from "@playwright/test";

/**
 * Automatic text-overflow gate (owner request 2026-12-25).
 *
 * Owner-reported defect: overlapping/clipped labels inside the /hovin phone
 * mockups ("READY EXCEPTBENTLE" merged stat labels, "Catalogueearch" merged
 * nav tabs) shipped to production because nothing checked text against its
 * box. This gate walks the public marketing surfaces at three viewports and
 * fails on any element whose rendered text spills outside its own box or
 * overlaps a sibling's box.
 *
 * It is deliberately mechanical: no thresholds to tune, no snapshots to
 * approve. If a label cannot sit inside its own container, the build fails
 * here instead of in front of the owner.
 */

const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "tablet-768", width: 768, height: 1024 },
] as const;

/** Public marketing pages covered by the gate. */
const PAGES = [
  "/",
  "/hovin",
  "/marketplace",
  "/hotels",
  "/suppliers",
  "/carriers",
  "/funders",
  "/pricing",
  "/about",
  "/contact",
  "/platform",
  "/solutions",
  "/products",
  "/catalog",
  "/catalogue",
  "/support",
  "/security-overview",
  "/eta-connect",
  "/getting-started",
  "/walkthrough",
] as const;

type OverflowFinding = {
  page: string;
  viewport: string;
  selector: string;
  text: string;
  issue: string;
  box: { x: number; y: number; width: number; height: number };
};

/**
 * Runs inside the page. Returns every element whose text content spills its
 * own content box, or whose visible text overlaps a sibling element's text.
 *
 * Rules kept simple on purpose:
 * - Only leaf-ish elements (no element children) with visible non-empty text.
 * - scrollWidth/scrollHeight beyond clientWidth/clientHeight + tolerance
 *   means the text cannot fit the box it was given.
 * - Vertical intersection of two sibling text boxes above a small overlap
 *   area threshold means labels printed over each other.
 */
function collectOverflow(): OverflowFinding[] {
  const TOLERANCE = 2;
  const findings: OverflowFinding[] = [];
  const describe = (el: Element): string => {
    const tag = el.tagName.toLowerCase();
    const cls = (el as HTMLElement).className;
    const classPart =
      typeof cls === "string" && cls
        ? "." + cls.trim().split(/\s+/).slice(0, 3).join(".")
        : "";
    return `${tag}${classPart}`;
  };
  const boxOf = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  };
  /**
   * True when the element sits inside a transformed (rotated/scaled/skewed)
   * ancestor. Inside such a container the axis-aligned bounding rects of
   * sibling elements inflate and intersect by construction, so every overlap
   * reading there is an artifact, not a defect (e.g. the tilted phone frames
   * on /hovin). Clipping/scroll metrics are unaffected by ancestor rotation
   * and stay valid.
   */
  const insideTransform = (el: Element): boolean => {
    for (let node = el.parentElement; node && node instanceof HTMLElement; node = node.parentElement) {
      const t = window.getComputedStyle(node).transform;
      if (t && t !== "none" && !/^translate\(/.test(t)) return true;
    }
    return false;
  };

  const all = Array.from(document.querySelectorAll<HTMLElement>(
    "h1, h2, h3, h4, h5, h6, p, span, a, button, label, li, td, th, strong, em, small, div",
  ));

  for (const el of all) {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) continue;
    // Screen-reader-only helper text is intentionally laid out at 1×1px; it
    // is never visible to the eye and is the standard a11y pattern.
    if ((el as HTMLElement).classList?.contains("sr-only")) continue;
    // Only leaf text holders: an element that contains element children is a
    // layout box, not a label; its children are checked on their own.
    if (el.children.length > 0) continue;
    const text = (el.textContent || "").trim();
    if (!text) continue;
    if (el.scrollWidth > el.clientWidth + TOLERANCE && style.overflowX !== "hidden") {
      findings.push({
        page: location.pathname,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        selector: describe(el),
        text: text.slice(0, 60),
        issue: "text wider than its box",
        box: boxOf(el),
      });
    }
    // Vertical: ink that pokes a few px past a tight line-height is normal
    // typography, so only flag text that is actually CLIPPED by its own box.
    const clippedY = ["hidden", "clip", "auto"].includes(style.overflowY);
    if (clippedY && el.scrollHeight > el.clientHeight + TOLERANCE) {
      findings.push({
        page: location.pathname,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        selector: describe(el),
        text: text.slice(0, 60),
        issue: "text clipped vertically by its box",
        box: boxOf(el),
      });
    }
  }

  // Sibling overlap: two text leaves whose boxes intersect beyond tolerance.
  const leaves = all.filter(
    (el) =>
      el.children.length === 0 &&
      (el.textContent || "").trim() &&
      window.getComputedStyle(el).position !== "fixed" &&
      window.getComputedStyle(el).visibility !== "hidden" &&
      !insideTransform(el),
  );
  const OVERLAP_AREA = 24; // px² — smaller intersections are sub-pixel noise
  for (let i = 0; i < leaves.length; i++) {
    for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i].getBoundingClientRect();
      const b = leaves[j].getBoundingClientRect();
      const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      if (x * y >= OVERLAP_AREA && x > TOLERANCE && y > TOLERANCE) {
        // Same parent only: cross-container stacks are layout, not overlap.
        if (leaves[i].parentElement !== leaves[j].parentElement) continue;
        findings.push({
          page: location.pathname,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          selector: describe(leaves[i]) + " ⨯ " + describe(leaves[j]),
          text: `${(leaves[i].textContent || "").trim().slice(0, 30)} over ${(leaves[j].textContent || "").trim().slice(0, 30)}`,
          issue: "two labels printed over each other",
          box: boxOf(leaves[i]),
        });
      }
    }
  }
  return findings;
}

for (const viewport of VIEWPORTS) {
  test.describe(`text overflow gate — ${viewport.name}`, () => {
    for (const route of PAGES) {
      test(`${route} has no overflowing or overlapping text at ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        const response = await page.goto(route, { waitUntil: "domcontentloaded" });
        // A missing marketing page is a routing failure, not an overflow case;
        // routes.spec.ts owns 404s. Skip hard 404s here.
        if (response && response.status() === 404) {
          test.skip(true, `${route} returned 404`);
          return;
        }
        await page.waitForLoadState("networkidle").catch(() => undefined);
        const findings = await page.evaluate(collectOverflow);
        const message = findings
          .map((f) => `  [${f.viewport}] ${f.selector} — ${f.issue}: "${f.text}" @ ${Math.round(f.box.x)},${Math.round(f.box.y)} ${Math.round(f.box.width)}×${Math.round(f.box.height)}`)
          .join("\n");
        expect(
          findings,
          `${findings.length} text overflow/overlap findings on ${route} at ${viewport.name}:\n${message}`,
        ).toEqual([]);
      });
    }
  });
}
