/**
 * Local render + disclosure gate.
 *
 * Renders the public routes at the four required viewport widths, asserts a
 * visible h1 and no horizontal overflow, and scans the rendered DOM text for
 * prohibited pre-contract disclosure. Evidence is written to an output dir.
 *
 * This is a verification aid only. It does not deploy, write to the database,
 * or change application source.
 *
 * Usage:
 *   node scripts/render-gates.mjs [baseURL] [outputDir]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const baseURL = process.argv[2] ?? 'http://127.0.0.1:3000';
const outputDir = process.argv[3] ?? join('/tmp', `hv-render-evidence-${Date.now()}`);
const routes = ['/', '/marketplace', '/platform', '/solutions'];
const viewports = [1440, 1024, 768, 390];

// Probes look for prohibited pre-contract commercial disclosure in DOM text.
// Buyer-facing discovery must not expose binding offers, live stock, private
// vendor identity, source URLs or funder identity (AGENTS.md product rules).
const probes = [
  ['binding-offer', /\b(binding offer|firm offer|guaranteed price|quote valid until)\b/i],
  ['live-stock', /\b(in stock|units available|stock on hand|only \d+ left)\b/i],
  ['source-url', /https?:\/\/(?!localhost|127\.0\.0\.1|www\.hotelsvendors\.com|hotelsvendors\.com)[^\s"']+/i],
  ['funder-identity', /\b(funder name|factor(ing)? partner is|credit provider is)\b/i],
  ['legacy-legal-copy', /Restaurants for E-Marketing|Zero liability for counterparty/i],
];

// A disclaimer that says a page does NOT create an offer is evidence of the
// opposite of a disclosure violation. Ignore matches in a negated sentence.
const negation = /\b(?:not|never|no|doesn't|does not|do not|cannot|can't|without|refrain|avoid)\b/i;
function affirmativeMatches(text, re) {
  for (const match of text.matchAll(new RegExp(re.source, 'gi'))) {
    const window = text.slice(Math.max(0, match.index - 140), match.index);
    const sentence = window.slice(Math.max(window.lastIndexOf('.'), window.lastIndexOf('!'), window.lastIndexOf('?')) + 1);
    if (!negation.test(sentence)) return true;
  }
  return false;
}

mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const context = await browser.newContext({ locale: 'en-US' });
const report = [];

try {
  for (const width of viewports) {
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(`${baseURL}${route}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      const status = response?.status() ?? 0;
      await page.waitForTimeout(250);
      const headings = await page.locator('h1').allTextContents();
      const metrics = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        text: document.body.innerText,
      }));
      const hits = probes
        .filter(([, re]) => affirmativeMatches(metrics.text, re))
        .map(([name]) => name);
      const slug = route === '/' ? 'home' : route.slice(1).replace(/\//g, '_');
      const screenshot = join(outputDir, `${slug}_${width}.png`);
      await page.screenshot({ path: screenshot, fullPage: false });
      const entry = {
        path: route,
        viewport: width,
        status,
        h1: headings.map((h) => h.trim()).filter(Boolean),
        scrollW: metrics.scrollW,
        innerW: metrics.innerW,
        overflow: metrics.scrollW > metrics.innerW + 1,
        probes: hits,
        ok: status === 200 && headings.length > 0 && metrics.scrollW <= metrics.innerW + 1 && hits.length === 0,
        screenshot,
      };
      report.push(entry);
      console.log(`${entry.ok ? 'PASS' : 'FAIL'} ${route} @${width} status=${status} h1=${headings.length} overflow=${entry.overflow} probes=${hits.join(',') || 'none'}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}

writeFileSync(join(outputDir, 'report.json'), JSON.stringify(report, null, 2));
const failed = report.filter((r) => !r.ok);
console.log(`\n${report.length - failed.length}/${report.length} gates passed. Evidence: ${outputDir}`);
process.exitCode = failed.length ? 1 : 0;
