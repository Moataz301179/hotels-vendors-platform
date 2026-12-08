#!/usr/bin/env node
// Palette guard. The homepage surfaces may not carry a colour literal: every
// colour comes from app/palette.css, which is the single source of truth.
import { readFileSync, existsSync } from "node:fs";
const TOKENS = "app/palette.css";
const SURFACES = [
  "components/marketing/home-hero-portfolio.module.css","components/marketing/home-scroll-story.module.css",
  "components/marketing/homepage-editorial.module.css","components/marketing/home-hovin-screens.module.css",
  "components/marketing/home-hovin-camera.module.css","components/marketing/hovin-hero-phones.module.css",
  "components/marketing/public-nav.module.css","components/marketing/site-footer.module.css",
  "components/marketing/stacked-feature-carousel.module.css","components/marketing/marketplace-directory.module.css",
  "components/marketing/procurement-flow-visualizer.module.css","components/marketing/hovin-receiving-preview.module.css",
  "components/marketing/home-integration.module.css","components/marketing/home-solver-motion.module.css",
  "app/(marketing)/home.css","app/(marketing)/public-home-hero.module.css",
];
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
if (!existsSync(TOKENS)) { console.error("palette guard: FAIL, " + TOKENS + " missing"); process.exit(1); }
const bad = [];
for (const p of SURFACES) {
  if (!existsSync(p)) { bad.push(p + ": missing"); continue; }
  const src = readFileSync(p, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of src.matchAll(HEX)) bad.push(`${p}: colour literal ${m[0]}`);
  if (/linear-gradient/.test(src)) bad.push(`${p}: gradient`);
}
if (bad.length) {
  console.error(`palette guard: FAIL, ${bad.length} colour literal(s) outside ${TOKENS}`);
  for (const b of bad.slice(0, 40)) console.error("  " + b);
  process.exit(1);
}
import { execFileSync } from "node:child_process";
let sha = "unknown";
try { sha = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim(); } catch {}
console.log(`palette guard: PASS, ${SURFACES.length} homepage surfaces read colour only from ${TOKENS}, commit ${sha}`);
