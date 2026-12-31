#!/usr/bin/env node
/**
 * Live contrast audit — walks the public routes and reports every visible text
 * node whose computed colour does not clear 4.5:1 (3:1 for large text) against
 * its effective background (walking ancestors through transparent fills).
 *
 * Usage: node scripts/audit-contrast.mjs [baseUrl] [route ...]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://localhost:3000";
const ROUTES = process.argv.slice(3).length
  ? process.argv.slice(3)
  : ["/", "/about", "/contact", "/support", "/investors", "/solutions", "/solutions/hotels", "/solutions/suppliers", "/solutions/carriers", "/solutions/funders", "/hovin", "/hovin/install", "/register"];

const CHROME = "/Users/Moatazi/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";

const script = () => {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) {
      const m2 = c.match(/color\(srgb\s+([^)]+)\)/);
      if (!m2) return null;
      const v = m2[1].split("/")[0].trim().split(/\s+/).map(Number);
      return { r: v[0] * 255, g: v[1] * 255, b: v[2] * 255, a: 1 };
    }
    const v = m[1].split(",").map((x) => parseFloat(x));
    return { r: v[0], g: v[1], b: v[2], a: v[3] === undefined ? 1 : v[3] };
  };
  const lum = ({ r, g, b }) => {
    const f = (x) => {
      const s = x / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const effectiveBg = (el) => {
    let node = el;
    let acc = null;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      const c = parse(cs.backgroundColor);
      const img = cs.backgroundImage && cs.backgroundImage !== "none";
      if (img) {
        // Background image: cannot judge reliably; bail with null
        if (c && c.a > 0.85) return c;
      }
      if (c && c.a > 0) {
        acc = acc ? blend(acc, c) : c;
        if (acc.a >= 0.99) return acc;
      }
      node = node.parentElement;
    }
    return acc ? blend(acc, { r: 255, g: 255, b: 255, a: 1 }) : { r: 255, g: 255, b: 255, a: 1 };
  };
  const out = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const text = n.textContent.trim();
    if (!text || text.length < 2) continue;
    const el = n.parentElement;
    if (!el) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (parseFloat(cs.opacity) < 0.5) continue;
    const fg = parse(cs.color);
    if (!fg) continue;
    const bg = effectiveBg(el);
    if (!bg) continue;
    const merged = fg.a < 1 ? blend(fg, bg) : fg;
    const size = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    const cr = ratio(merged, bg);
    if (cr < need) {
      const key = `${Math.round(r.x)},${Math.round(r.y)},${text.slice(0, 30)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        text: text.slice(0, 48),
        cls: (el.className || "").toString().slice(0, 60),
        ratio: Math.round(cr * 100) / 100,
        need,
        fg: cs.color,
        bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
        y: Math.round(r.top + window.scrollY),
      });
    }
  }
  return out;
};

const log = console.log;
const fail = console.error;
let total = 0;
for (const route of ROUTES) {
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(700);
    // force reveals / scroll through to settle lazy sections
    await page.evaluate(async () => {
      const h = document.body.scrollHeight;
      for (let y = 0; y < h; y += 700) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(400);
    const hits = await page.evaluate(script);
    if (hits.length) {
      total += hits.length;
      fail(`\n✗ ${route} — ${hits.length} low-contrast text node(s)`);
      for (const h of hits.slice(0, 25)) {
        fail(`   ${h.ratio}:1 (need ${h.need})  "${h.text}"  [${h.cls}]  fg=${h.fg} on ${h.bg}  y=${h.y}`);
      }
    } else {
      log(`✓ ${route}`);
    }
  } catch (e) {
    fail(`! ${route}: ${e.message.split("\n")[0]}`);
  }
  await browser.close();
}
log(`\ncontrast audit complete — ${total} issue(s) across ${ROUTES.length} route(s)`);
process.exit(total ? 1 : 0);
