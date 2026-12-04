#!/usr/bin/env node
/**
 * HOVIN production-release readiness gate.
 * Exit 0 only when repo + env gates required for a store-bound build are present.
 * Does not claim App Store / Play publication succeeded.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const appJson = JSON.parse(readFileSync(resolve(root, "app.json"), "utf8"));
const easJsonPath = resolve(root, "eas.json");
const VISUAL_REVIEW_KEY = "EXPO_PUBLIC_HOVIN_VISUAL_REVIEW";
const DEV_SIGNIN_KEY = "EXPO_PUBLIC_HOVIN_DEV_SIGNIN";
const API_ORIGIN_KEY = "EXPO_PUBLIC_HOVIN_API_ORIGIN";
const failures = [];
const warnings = [];

function req(cond, message) {
  if (!cond) failures.push(message);
}

/** Fail closed: anything other than unset/empty/"0" is an enabled dev flag. */
function flagEnabled(value) {
  if (value === undefined || value === null) return false;
  const normalized = String(value).trim();
  return normalized !== "" && normalized !== "0";
}

function visualReviewEnabled(value) {
  return flagEnabled(value);
}

function devSignInEnabled(value) {
  return flagEnabled(value);
}

function warn(cond, message) {
  if (!cond) warnings.push(message);
}

req(existsSync(easJsonPath), "mobile/eas.json is missing");
const easJson = existsSync(easJsonPath) ? JSON.parse(readFileSync(easJsonPath, "utf8")) : null;
req(appJson.expo?.ios?.bundleIdentifier === "com.hotelsvendors.hovin", "iOS bundle id must be com.hotelsvendors.hovin");
req(appJson.expo?.android?.package === "com.hotelsvendors.hovin", "Android package must be com.hotelsvendors.hovin");
req(appJson.expo?.version, "expo.version is required");
req(existsSync(resolve(root, "assets/icon.png")), "assets/icon.png missing");
req(existsSync(resolve(root, "assets/adaptive-icon.png")), "assets/adaptive-icon.png missing");
req(existsSync(resolve(root, "babel.config.js")), "babel.config.js missing (Reanimated plugin required)");

const plugins = appJson.expo?.plugins ?? [];
req(!plugins.includes("react-native-reanimated"), "Do not list react-native-reanimated under expo.plugins (no app.plugin.js)");

const projectId = appJson.expo?.extra?.eas?.projectId;
req(projectId && projectId !== "REPLACE_WITH_EAS_PROJECT_ID", "Set expo.extra.eas.projectId after `eas init`");

// A store-bound check must not inherit either bypass from the operator's shell.
req(
  !visualReviewEnabled(process.env[VISUAL_REVIEW_KEY]),
  `${VISUAL_REVIEW_KEY} must be unset or "0" for a store-bound release (the no-auth gallery is dev-only)`,
);
req(
  !devSignInEnabled(process.env[DEV_SIGNIN_KEY]),
  `${DEV_SIGNIN_KEY} must be unset or "0" for a store-bound release (preview dev sign-in is internal-only)`,
);

// Release-bound EAS profiles must pin both flags in the build env, not merely
// rely on the operator's shell being clean.
for (const profileName of ["production", "preview"]) {
  const profile = easJson?.build?.[profileName];
  if (!profile) continue;
  req(
    profile?.env?.[VISUAL_REVIEW_KEY] === "0",
    `eas.json build.${profileName}.env.${VISUAL_REVIEW_KEY} must be "0"`,
  );
}

const production = easJson?.build?.production;
const preview = easJson?.build?.preview;
req(
  production?.env?.[DEV_SIGNIN_KEY] === "0",
  `eas.json build.production.env.${DEV_SIGNIN_KEY} must be "0"`,
);
if (devSignInEnabled(preview?.env?.[DEV_SIGNIN_KEY])) {
  req(
    preview?.distribution === "internal",
    "Preview dev sign-in requires eas.json build.preview.distribution to be \"internal\" (no store-bound preview)",
  );
  req(
    !preview?.env?.[API_ORIGIN_KEY],
    `Do not set ${API_ORIGIN_KEY} in the preview dev-sign-in profile; the operator enters the origin on the device`,
  );
}

warn(Boolean(process.env.EXPO_TOKEN), "EXPO_TOKEN not set — EAS cloud builds cannot authenticate");
warn(Boolean(process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY), "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY not set (not needed for a preview dev-sign-in build)");
warn(Boolean(process.env[API_ORIGIN_KEY]), `${API_ORIGIN_KEY} not set (Clerk-mode builds only; preview dev sign-in asks on device)`);
warn(Boolean(process.env.NEXT_PUBLIC_IOS_DOWNLOAD_URL), "NEXT_PUBLIC_IOS_DOWNLOAD_URL unset — /hovin will not show a live App Store link");
warn(Boolean(process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL), "NEXT_PUBLIC_ANDROID_DOWNLOAD_URL unset — /hovin will not show a live Play link");

const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
req(Boolean(pkg.dependencies?.["react-native-reanimated"]), "react-native-reanimated must be a production dependency");
req(Boolean(pkg.dependencies?.["react-native-gesture-handler"]), "react-native-gesture-handler must be a production dependency");

console.log("HOVIN release readiness");
for (const w of warnings) console.log(`  warn  ${w}`);
for (const f of failures) console.log(`  fail  ${f}`);

if (failures.length) {
  console.log(`\nBLOCKED: ${failures.length} required gate(s) failed.`);
  process.exit(1);
}

console.log("Preview dev sign-in: internal distribution only; operator supplies a non-production origin on device.");
console.log("\nPASS: repository gates for an EAS production build profile are present.");
console.log("Still required outside this script: Apple/Google signing, EAS build, store submit, Neon migration approval, merge to main.");
process.exit(0);
