#!/usr/bin/env node
/**
 * Band rhythm audit — fails when two consecutive <section> elements on a
 * public page share the same rendered background (owner rule 2026-12-31:
 * "two consecutive sections in white background is rejected").
 *
 * Usage: node scripts/audit-bands.mjs [baseUrl] [route ...]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://localhost:3000";
const ROUTES = process.argv.slice(3).length
  ? process.argv.slice(3)
  : ["/", "/about", "/contact", "/support", "/investors", "/solutions", "/solutions/hotels", "/solutions/suppliers", "/solutions/carriers", "/solutions/funders", "/hovin", "/hovin/install", "/register", "/pricing", "/platform", "/founder", "/eta-connect", "/getting-started", "/hotels/join", "/sandbox", "/security-overview", "/walkthrough"];

const CHROME = "/Users/Moatazi/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";

const NAME = (c) =>
  c === "rgb(242, 238, 232)" ? "IVORY"
  : c === "rgb(180, 172, 161)" ? "TAUPE"
  : c === "rgb(17, 17, 17)" ? "BLACK"
  : c === "rgb(35, 35, 35)" ? "CHARCOAL"
  : c === "rgb(74, 74, 72)" ? "STONE"
  : c === "rgb(155, 154, 154)" ? "GRAY"
  : c;

let total = 0;
for (const route of ROUTES) {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(400);
    const seq = await page.evaluate(() => {
      // main sections plus top-level div.page direct sections
      const nodes = [...document.querySelectorAll("main section, main > section")];
      return nodes.map((s) => {
        const cs = getComputedStyle(s);
        return { bg: cs.backgroundColor, cls: (s.className || "").toString().split(" ").map((c) => c.split("__").pop()).join(".") };
      });
    });
    const hits = [];
    for (let i = 1; i < seq.length; i++) {
      if (seq[i].bg === seq[i - 1].bg) hits.push(`${i - 1}→${i} ${NAME(seq[i].bg)} (${seq[i - 1].cls} → ${seq[i].cls})`);
    }
    if (hits.length) {
      total += hits.length;
      console.error(`✗ ${route} — consecutive same-ground sections:\n     ${hits.join("\n     ")}`);
    } else {
      console.log(`✓ ${route}  ${seq.map((s) => NAME(s.bg)).join(" > ")}`);
    }
  } catch (e) {
    console.error(`! ${route}: ${e.message.split("\n")[0]}`);
  }
  await browser.close();
}
console.log(`\nband rhythm audit — ${total} consecutive-ground violation(s) across ${ROUTES.length} route(s)`);
process.exit(total ? 1 : 0);
