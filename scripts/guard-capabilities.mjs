#!/usr/bin/env node
/**
 * Capability divergence gate.
 *
 * capabilities/matrix.json is the one statement of what each role can do on
 * the web workspace and on the HOVIN phone. The Account screens say "what this
 * device can do" from it, in English and Arabic. This gate fails the build when
 * anything that grants or describes a capability drifts from that file:
 *
 *   - role lists in lib/auth/role-policy.ts vs the matrix roles
 *   - the MobileCapability vocabulary in lib/mobile/workspace.ts vs the union of
 *     HOVIN grants
 *   - missing English/Arabic labels for any granted capability
 *   - web roles without a workspace in lib/dashboard/role-workspace.ts
 *   - mobile i18n capability labels vs the matrix labels (en and ar)
 *   - the Account entry points that display the matrix
 *
 * Usage: node scripts/guard-capabilities.mjs [--json]
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const asJson = process.argv.includes("--json");
const failures = [];
const read = (rel) => readFileSync(join(root, rel), "utf8");
const fail = (area, detail) => failures.push({ area, detail });

const matrix = JSON.parse(read("capabilities/matrix.json"));
const surfaces = ["web", "hovin"];

// 1. Role policy vs matrix roles.
const rolePolicy = read("lib/auth/role-policy.ts");
function arrayConst(source, name) {
  const match = source.match(new RegExp(`export const ${name} = \\[([^\\]]*)\\]`));
  if (!match) return null;
  return [...match[1].matchAll(/"([A-Z_]+)"/g)].map((entry) => entry[1]);
}
const webRoles = arrayConst(rolePolicy, "HOTELSVENDORS_PLATFORM_ROLES");
const hovinRoles = arrayConst(rolePolicy, "HOVIN_PLATFORM_ROLES");
if (!webRoles || JSON.stringify(webRoles) !== JSON.stringify(matrix.roles.web)) {
  fail("roles.web", `role-policy has ${JSON.stringify(webRoles)}; matrix declares ${JSON.stringify(matrix.roles.web)}`);
}
if (!hovinRoles || JSON.stringify(hovinRoles) !== JSON.stringify(matrix.roles.hovin)) {
  fail("roles.hovin", `role-policy has ${JSON.stringify(hovinRoles)}; matrix declares ${JSON.stringify(matrix.roles.hovin)}`);
}

// 2. MobileCapability vocabulary equals the union of HOVIN grants.
const workspace = read("lib/mobile/workspace.ts");
const unionMatch = workspace.match(/export type MobileCapability =([\s\S]*?);/);
const mobileVocabulary = unionMatch ? [...unionMatch[1].matchAll(/"([a-z-]+)"/g)].map((entry) => entry[1]).sort() : null;
const hovinGrants = [...new Set(surfaces.filter((name) => name === "hovin").flatMap((name) => Object.values(matrix.surfaces[name].roles).flatMap((role) => role.can)))].sort();
if (!mobileVocabulary || JSON.stringify(mobileVocabulary) !== JSON.stringify(hovinGrants)) {
  fail("hovin.vocabulary", `MobileCapability is ${JSON.stringify(mobileVocabulary)}; HOVIN grants in the matrix are ${JSON.stringify(hovinGrants)}`);
}

// 3. Every surface declares exactly the roles from role-policy, labels exist in
// both languages, and every referenced capability is labelled.
const referenced = new Set();
for (const surface of surfaces) {
  const declaredRoles = Object.keys(matrix.surfaces[surface]?.roles ?? {});
  if (JSON.stringify(declaredRoles) !== JSON.stringify(matrix.roles[surface])) {
    fail(`${surface}.roles`, `matrix.surfaces.${surface}.roles is ${JSON.stringify(declaredRoles)}; roles.${surface} is ${JSON.stringify(matrix.roles[surface])}`);
  }
  const label = matrix.surfaces[surface]?.label;
  if (!label?.en || !label?.ar) fail(`${surface}.label`, "surface needs an English and an Arabic label");
  for (const [role, grants] of Object.entries(matrix.surfaces[surface]?.roles ?? {})) {
    if (!Array.isArray(grants.can) || !Array.isArray(grants.deskOnly)) {
      fail(`${surface}.${role}`, "role needs can and deskOnly arrays");
      continue;
    }
    if (surface === "web" && grants.deskOnly.length > 0) fail(`${surface}.${role}`, "web has no desk-only list; every web capability is on the web");
    for (const key of [...grants.can, ...grants.deskOnly]) {
      referenced.add(key);
      const copy = matrix.labels?.capabilities?.[key];
      if (!copy?.en || !copy?.ar) fail(`${surface}.${role}`, `capability "${key}" has no English and Arabic label in labels.capabilities`);
    }
  }
}
for (const key of Object.keys(matrix.labels?.capabilities ?? {})) {
  if (!referenced.has(key)) fail("labels", `label "${key}" is not referenced by any role (orphan label)`);
}

// 4. Every web role has a workspace on the web.
const roleWorkspace = read("lib/dashboard/role-workspace.ts");
for (const role of matrix.roles.web ?? []) {
  if (!new RegExp(`\\b${role}:\\s*\\{`).test(roleWorkspace)) fail("web.workspace", `no workspace definition for ${role} in lib/dashboard/role-workspace.ts`);
}

// 5. Mobile i18n labels match the matrix, in English and Arabic.
const messages = read("mobile/src/i18n/messages.ts");
const enStart = messages.indexOf("  en: {");
const arStart = messages.indexOf("  ar: {");
const end = messages.indexOf("} as const;");
const enBlock = enStart !== -1 && arStart !== -1 ? messages.slice(enStart, arStart) : "";
const arBlock = arStart !== -1 && end !== -1 ? messages.slice(arStart, end) : "";
function messageValue(block, key) {
  const match = block.match(new RegExp(`"${key.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}":\\s*"([^"]*)"`));
  return match ? match[1] : null;
}
for (const key of hovinGrants) {
  const en = messageValue(enBlock, `capability.${key}`);
  const ar = messageValue(arBlock, `capability.${key}`);
  const expected = matrix.labels?.capabilities?.[key];
  if (!en) fail("hovin.i18n", `mobile messages en is missing capability.${key}`);
  else if (en !== expected?.en) fail("hovin.i18n", `capability.${key} en is "${en}"; matrix says "${expected?.en}"`);
  if (!ar) fail("hovin.i18n", `mobile messages ar is missing capability.${key}`);
  else if (ar !== expected?.ar) fail("hovin.i18n", `capability.${key} ar is "${ar}"; matrix says "${expected?.ar}"`);
}
for (const key of ["account.device", "account.deskOnly", "account.noCapabilities"]) {
  if (!messageValue(enBlock, key)) fail("hovin.i18n", `mobile messages en is missing ${key}`);
  if (!messageValue(arBlock, key)) fail("hovin.i18n", `mobile messages ar is missing ${key}`);
}

// 6. The Account surfaces exist and read the matrix (web) / plan (phone); the
// web navigation reaches the Account page.
const required = [
  ["app/(app)/account/page.tsx", "DeviceCapabilities"],
  ["components/v2/device-capabilities.tsx", "capabilityLabel("],
  ["components/v2/device-capabilities.tsx", "@/lib/capabilities/matrix"],
  ["mobile/app/(phone)/account.tsx", "capabilities={phone.home.plan.capabilities}"],
  ["mobile/src/screens/surfaces.tsx", "account.device"],
  ["lib/dashboard/role-navigation.ts", "href: '/account'"],
];
for (const [file, needle] of required) {
  if (!existsSync(join(root, file))) fail("account", `${file} is missing`);
  else if (!read(file).includes(needle)) fail("account", `${file} no longer contains ${needle}`);
}

const report = {
  passed: failures.length === 0,
  roles: matrix.roles,
  capabilities: referenced.size,
  failures,
};
if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else if (failures.length === 0) {
  console.log(`capabilities gate: PASS — web ${matrix.roles.web.length} roles, hovin ${matrix.roles.hovin.length} roles, ${referenced.size} capabilities with en+ar labels, mobile i18n matches the matrix`);
} else {
  console.error(`capabilities gate: FAIL — ${failures.length} divergence(s)`);
  for (const failure of failures) console.error(`  ✗ [${failure.area}] ${failure.detail}`);
}
process.exit(failures.length === 0 ? 0 : 1);
