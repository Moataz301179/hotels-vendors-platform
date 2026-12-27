#!/usr/bin/env node
/**
 * Renders the system storyboard to a video file.
 *
 * The cycle is explained by sequence and labels, not by 3D geometry. This drives
 * the storyboard page scene by scene with Playwright's video recorder, then
 * converts to MP4 with ffmpeg.
 *
 * Usage: node scripts/record-film.mjs [--out docs/media/hv-cycle.mp4] [--scene-ms 4200]
 */
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};

const root = process.cwd();
const out = resolve(root, opt("out", "docs/media/hv-cycle.mp4"));
const sceneMs = Number(opt("scene-ms", 4200));
const pagePath = join(root, "storyboard/system-film.html");
const work = join(root, ".film-work");

mkdirSync(dirname(out), { recursive: true });
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: work, size: { width: 1280, height: 720 } },
});
const page = await context.newPage();
await page.goto(pathToFileURL(pagePath).href, { waitUntil: "load" });

const scenes = await page.locator(".scene").count();
console.log(`recording ${scenes} scenes · ${sceneMs} ms each`);

for (let act = 1; act <= scenes; act += 1) {
  await page.goto(`${pathToFileURL(pagePath).href}?act=${act}`, { waitUntil: "load" });
  // Let the entrance transition finish, then hold.
  await page.waitForTimeout(600);
  await page.waitForTimeout(sceneMs - 600);
  process.stdout.write(`scene ${act}/${scenes}\r`);
}

await context.close();
await browser.close();

const recorded = readdirSync(work).find((file) => file.endsWith(".webm"));
if (!recorded) {
  console.error("no recording produced");
  process.exit(1);
}

execFileSync("ffmpeg", [
  "-y",
  "-i", join(work, recorded),
  "-c:v", "libx264",
  "-pix_fmt", "yuv420p",
  "-crf", "23",
  "-movflags", "+faststart",
  out,
], { stdio: "ignore" });

rmSync(work, { recursive: true, force: true });
console.log(`\nwrote ${out}`);
