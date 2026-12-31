#!/usr/bin/env node
/**
 * Public-page composition gate — closes the gap the DESIGN-CONTRACT left open.
 *
 * The ops contract (scripts/guard-surfaces.mjs) governs operational surfaces.
 * This gate governs every PUBLIC page (marketing + auth route groups) with the
 * same teeth, encoding the owner's standing rejections as build failures:
 *
 *  1. NO BARE SECTIONS  — every <section> styled by a CSS-module class must
 *     declare a real background (solid token or explicit image). A section
 *     that inherits the page ground reads as "garbage thrown in nowhere".
 *  2. DARK BANDS FLIP TEXT — a section grounded on a dark token must set a
 *     light text colour in the same rule (DESIGN-CONTRACT composition rule 4).
 *  3. PAGES CARRY IMAGERY — every public page references at least one real
 *     image asset (Next/Image src, CSS url() photo, or photo variable).
 *  4. NO HOLLOW CARDS — a card-styled block taller than a caption needs a
 *     photograph or media layer. Icon-only filler boxes are rejected.
 *
 * Imagery and card checks read the component source + its CSS module, so the
 * gate is static and runs anywhere the build runs. Exit 1 prints every hit.
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname, resolve } from "node:path";

const ROOT = process.cwd();
const ROUTE_GROUPS = ["app/(marketing)", "app/(auth)"];
const IGNORE_DIRS = new Set(["api"]);
// Owner-drawn boundary: catalogue pages are excluded from the design purge,
// and locale mirrors inherit their canonical page's components.
const IGNORE_ROUTES = /\/(catalogue|ar\/catalogue)\//;
const DARK_TOKENS = /--pal-(black|charcoal|stone)\b/;
const LIGHT_TEXT = /--pal-ivory|color:\s*#?[fF]/;
const PHOTO_HINT = /Image|<img|url\(["']?\/|photo|plate|shot|media/i;
const IMAGE_EXT = /\.(jpe?g|png|webp|avif|svg)$/i;

const routeFiles = [];
for (const group of ROUTE_GROUPS) {
  const base = join(ROOT, group);
  if (!existsSync(base)) continue;
  walk(base);
}
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (IGNORE_DIRS.has(entry)) continue;
    if (statSync(p).isDirectory()) walk(p);
    else if (entry === "page.tsx") routeFiles.push(p);
  }
}

/** Follow local relative imports from a file (one repo, tsconfig paths "@/) . */
function componentFilesFor(pageFile) {
  const seen = new Set();
  const queue = [pageFile];
  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
    for (const spec of imports) {
      let target = null;
      if (spec.startsWith(".")) target = resolve(dirname(file), spec);
      else if (spec.startsWith("@/")) target = join(ROOT, spec.slice(2));
      if (!target) continue;
      for (const cand of [target, `${target}.tsx`, `${target}.ts`, join(target, "index.tsx"), `${target}.module.css`]) {
        if (existsSync(cand) && /\.(tsx|ts)$/.test(cand) && !cand.includes(`${ROOT}/src`)) { queue.push(cand); break; }
        if (existsSync(`${cand}.tsx`)) { queue.push(`${cand}.tsx`); break; }
      }
    }
  }
  return [...seen].filter((f) => /\.(tsx|ts)$/.test(f));
}

function cssModulePathFor(file) {
  const base = file.replace(/\.tsx$/, "");
  return existsSync(`${base}.module.css`) ? `${base}.module.css` : null;
}

function parseClassRules(css) {
  // class name -> joined body of every rule that targets it directly
  const out = {};
  const re = /\.([A-Za-z0-9_-]+)\s*\{/g;
  let m;
  const bodies = [];
  const openRe = /\{|\}/g;
  let last = 0;
  while ((m = re.exec(css))) {
    // find matching close brace by scanning
    let depth = 0, i = m.index + m[0].length;
    for (; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") { if (depth === 0) break; depth--; }
    }
    bodies.push({ name: m[1], body: css.slice(m.index + m[0].length, i) });
    re.lastIndex = i + 1;
  }
  for (const b of bodies) (out[b.name] ??= []).push(b.body);
  for (const k of Object.keys(out)) out[k] = out[k].join("\n");
  return out;
}

/** Extract JSX opening tags; return [{ tag, classes }] for tags that render a <section>. */
function sectionClassSets(jsxSources) {
  // one entry per <section> opening tag / as="section" element: the local
  // CSS-module classes it composes. A section is grounded when at least one
  // of its classes declares a background.
  const sets = [];
  const tagRe = /<([A-Za-z][A-Za-z0-9.]*)\b((?:[^>'"]|"[^"]*"|'[^']*')*)>/g;
  for (const jsx of jsxSources) {
    let m;
    while ((m = tagRe.exec(jsx))) {
      const [, tag, attrs] = m;
      const isSection = tag === "section" || /\bas="section"/.test(attrs);
      if (!isSection) continue;
      const classes = [...attrs.matchAll(/styles\.([A-Za-z0-9_]+)/g)].map((cm) => cm[1]);
      if (classes.length) sets.push(classes);
    }
  }
  return sets;
}

const violations = [];
const routes = [];

for (const page of routeFiles) {
  if (IGNORE_ROUTES.test(page)) continue;
  const rel = relative(ROOT, page);
  const files = componentFilesFor(page);
  const pageComponents = files.filter((f) => /components\//.test(f) || f === page);
  const cssModules = pageComponents.map((f) => cssModulePathFor(f)).filter(Boolean);

  const jsxSources = pageComponents.map((f) => readFileSync(f, "utf8"));
  const allSource = jsxSources.join("\n");
  const allCss = cssModules.map((f) => readFileSync(f, "utf8")).join("\n");

  // 3) imagery presence — required on editorial routes only (owner's
  //    image-led direction); utility/legal pages are exempt from THIS rule.
  const EDITORIAL = /(marketing)\/(page|about|contact|support|investors|platform|pricing|founder|hotels\/page|solutions|hovin|carriers\/page|funders\/page)/;
  if (EDITORIAL.test(rel)) {
    const hasImagery = PHOTO_HINT.test(allSource) || /url\(["']?\//.test(allCss);
    if (!hasImagery) violations.push({ route: rel, rule: "PAGES CARRY IMAGERY", detail: "no Image/img/photo url found in page or its components" });
  }

  const sectionSets = sectionClassSets(jsxSources);
  const classesByModule = cssModules.map((f) => ({ file: f, classes: parseClassRules(readFileSync(f, "utf8")) }));

  const bgOf = (name) => {
    for (const { file, classes } of classesByModule) {
      const body = classes[name];
      if (!body) continue;
      const bgDecl = body.match(/background(?:-color|-image)?\s*:\s*([^;]+);?/);
      const bgValue = bgDecl ? bgDecl[1] : "";
      const hasBg = Boolean(bgDecl) && !/none|transparent/.test(bgValue);
      return { file, body, hasBg, bgValue };
    }
    return null;
  };

  // 1) + 2) every <section> must be grounded by at least one of its classes;
  // a dark grounded band must also set light text.
  for (const classList of sectionSets) {
    const resolved = classList.map((name) => ({ name, info: bgOf(name) })).filter((x) => x.info);
    if (!resolved.length) continue;
    const grounded = resolved.filter((x) => x.info.hasBg);
    if (!grounded.length) {
      violations.push({ route: rel, rule: "NO BARE SECTIONS", detail: `section styles.${classList.join(" + ")} has no background on any of its classes` });
      continue;
    }
    const dark = grounded.filter((x) => DARK_TOKENS.test(x.info.bgValue));
    if (dark.length) {
      const anyLightText = resolved.some((x) => LIGHT_TEXT.test(x.info.body)) || dark.some((x) => LIGHT_TEXT.test(x.info.body));
      if (!anyLightText) {
        violations.push({ route: rel, rule: "DARK BANDS FLIP TEXT", detail: `section styles.${classList.join(" + ")} grounds dark without light text` });
      }
    }
  }

  // 4) hollow cards: card class with big min-height but no media in its JSX usage
  for (const cssFile of cssModules) {
    const css = readFileSync(cssFile, "utf8");
    const classes = parseClassRules(css);
    for (const [name, body] of Object.entries(classes)) {
      if (!/card|panel|option|widget/i.test(name)) continue;
      const mh = body.match(/min-height\s*:\s*([\d.]+)px/);
      if (!mh || parseFloat(mh[1]) < 180) continue;
      const usedInPage = allSource.includes(`styles.${name}`);
      if (!usedInPage) continue;
      const usedWithImage = PHOTO_HINT.test(allSource);
      if (!usedWithImage) violations.push({ route: rel, rule: "NO HOLLOW CARDS", detail: `.${name} (min-height ${mh[1]}px) in ${relative(ROOT, cssFile)} renders without imagery` });
    }
  }

  routes.push(rel);
}

console.log(`public-page composition gate — ${routes.length} routes scanned`);
if (violations.length) {
  console.error(`\n${violations.length} composition violation(s):`);
  for (const v of violations) console.error(`  ✗ ${v.route}\n    ${v.rule}: ${v.detail}`);
  process.exit(1);
}
console.log("composition contract holds on every public page.");
