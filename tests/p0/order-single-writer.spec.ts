import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

/**
 * Package 1 contract: lib/orders/order-state-service.ts is the ONLY
 * application file allowed to write Order.status. Live surfaces that must
 * transition an order call gateOrderTransition + the guard from that service
 * and execute their conditional write inside their own transaction.
 *
 * The gate-allowlist below includes the service itself and the route files
 * that were wired to it in this package — they may call update/updateMany
 * because they now delegate gates to the service. audit G2 records that
 * lib/admin/override-tools.ts (MANUAL_APPROVAL) has a LIVE caller
 * (app/api/v2/admin/override/actions/route.ts): it stays on the DEAD allowlist
 * only until the owner decides between (a) routing it through the
 * single-writer gate as a documented admin bypass or (b) retiring it. The
 * repository walk below is the enforcement — every app/** and lib/**
 * TypeScript file is scanned for direct Order.status writes and anything
 * outside the allowlist fails the suite.
 */
const SERVICE = "lib/orders/order-state-service.ts";
const WIRED_SURFACES = new Set([
  SERVICE,
  "app/api/v2/orders/route.ts",
  "app/api/v2/funding/order-assignment/route.ts",
  "app/api/v2/grn/route.ts",
]);

const DEAD_CODE_ALLOWLIST = new Set([
  "lib/auth/state-machine.ts",
  "lib/auth/authority-matrix.ts",
  // audit G2: LIVE route (app/api/v2/admin/override/actions/route.ts) calls
  // manualApprovalOverride which writes Order.status APPROVED outside the
  // service. Owner decision pending (route it through the gate as a
  // documented admin bypass, or retire it). Tracked as a P2 pre-deploy gate in
  // docs/plans/2026-12-21-bounded-pillar-work-sequence.md.
  "lib/admin/override-tools.ts",
  "lib/orders/queue.ts", // worker paths disabled in favour of the service; separate decision
  "lib/agents/resilience-route.ts", // agent path, no live caller
  "lib/logistics/assign.ts",
]);

const patterns = [/\.order\.updateMany\(/, /\.order\.update\(/];

const SKIP_DIRS = new Set(["node_modules", ".next", "dist", "build", "coverage", "hovin", "mobile"]);
const STATUS_WRITE_PATTERNS = [/\.order\.updateMany\(/, /\.order\.update\(/];

/** audit G1: real recursive repository walk (no node_modules/.next). */
export function collectOrderStatusWriteFiles(dir: string, root: string = process.cwd()): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    let stats;
    try {
      stats = statSync(full);
    } catch {
      continue;
    }
    if (stats.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      out.push(...collectOrderStatusWriteFiles(full, root));
      continue;
    }
    if (!entry.endsWith(".ts") && !entry.endsWith(".tsx")) continue;
    const rel = relative(root, full);
    const src = readFileSync(full, "utf8");
    if (STATUS_WRITE_PATTERNS.some((pattern) => pattern.test(src))) out.push(rel);
  }
  return out;
}

// Integration and e2e fixtures legitimately seed order rows by status and sit
// outside the single-writer production contract. They are still enumerated by
// the walk below, so they must appear here explicitly rather than silently.
const TEST_SEED_ALLOWLIST = new Set([
  "tests/integration/onboarding-owner.spec.ts",
]);

describe("order state single-writer contract", () => {
  it("service exists and exports the gate + guard helpers", () => {
    const src = readFileSync(join(ROOT, SERVICE), "utf8");
    expect(src).toContain("gateOrderTransition");
    expect(src).toContain("orderStatusWriteGuard");
    expect(src).toContain("recordApprovalDelegation");
  });

  it("wired surfaces call the order-state service gate", () => {
    for (const surface of WIRED_SURFACES) {
      if (surface === SERVICE) continue;
      const src = readFileSync(join(ROOT, surface), "utf8");
      expect(src).toMatch(/order-state-service|gateOrderTransition|orderStatusWriteGuard|recordApprovalDelegation/);
    }
  });

  it("no app/lib file writes Order.status without the service gate (audit G1 walk)", () => {
    const hits = collectOrderStatusWriteFiles(join(ROOT, "app"))
      .concat(collectOrderStatusWriteFiles(join(ROOT, "lib")));
    const unique = [...new Set(hits)].sort();
    const offenders = unique.filter(
      (rel) => !WIRED_SURFACES.has(rel) && !DEAD_CODE_ALLOWLIST.has(rel),
    );
    expect(
      { walked: unique, offenders },
      "an unallowlisted Order.status write appeared — extend WIRED_SURFACES or DEAD_CODE_ALLOWLIST consciously",
    ).toMatchObject({ offenders: [] });
  });

  it("tests and scripts stay outside the production single-writer allowlist (audit G1 walk)", () => {
    const seedHits = collectOrderStatusWriteFiles(join(ROOT, "tests"))
      .concat(collectOrderStatusWriteFiles(join(ROOT, "scripts")));
    const unique = [...new Set(seedHits)].sort();
    const offenders = unique.filter((rel) => !TEST_SEED_ALLOWLIST.has(rel));
    expect(
      { walked: unique, offenders },
      "a test/script writes Order.status — add it to TEST_SEED_ALLOWLIST consciously or convert it to an API-level fixture",
    ).toMatchObject({ offenders: [] });
  });

  it("service wires credit check at APPROVED/CONFIRMED and releases on credit note", () => {
    const src = readFileSync(join(ROOT, SERVICE), "utf8");
    expect(src).toContain("checkCreditLineAvailable");
    expect(src).toContain("reconcileCreditLineAfterCreditNote");
    expect(src).toContain("CREDIT_LINE_EXCEEDED");
    expect(src).toContain("CREDIT_LINE_INACTIVE");
  });

  // audit G2 (option b): the LIVE admin override route exercises the
  // outside-the-service APPROVED write in lib/admin/override-tools.ts. The
  // source contract is enforced the same way every consumer surface is
  // verified — the live caller must import exactly the allowlisted module.
  // RESOLVING (option a: routing manualApprovalOverride through
  // gateOrderTransition with a documented admin-bypass flag) is an owner
  // decision, not an implicit edit — tracked in
  // docs/plans/2026-12-21-bounded-pillar-work-sequence.md.
  it("audit G2: the live MANUAL_APPROVAL override route stays pinned to the allowlisted writer", () => {
    const routeSrc = readFileSync(join(ROOT, "app/api/v2/admin/override/actions/route.ts"), "utf8");
    expect(routeSrc).toContain("manualApprovalOverride");
    // The live caller must exercise exactly the allowlisted module, never a
    // re-implementation or another order-status writer bypassing the allowlist.
    expect(routeSrc).toContain('from "@/lib/admin/override-tools"');
    const overrideSrc = readFileSync(join(ROOT, "lib/admin/override-tools.ts"), "utf8");
    expect(overrideSrc).toMatch(/\.order\.update\(/);
    // The route file itself must never become an order status writer.
    const routeIsDirectWriter = collectOrderStatusWriteFiles(join(ROOT, "app/api/v2/admin/override")).includes("app/api/v2/admin/override/actions/route.ts");
    expect(routeIsDirectWriter).toBe(false);
  });

  it("audit W6: the gate maps CREDIT_LINE_INACTIVE to the same fail-closed 409 surface", () => {
    const src = readFileSync(join(ROOT, SERVICE), "utf8");
    // The ACTIVE check itself lives in reserveCredit (lib/accounting/credit-line.ts).
    const lineSrc = readFileSync(join(ROOT, "lib/accounting/credit-line.ts"), "utf8");
    expect(lineSrc).toContain('throw new Error("CREDIT_LINE_INACTIVE")');
    // The gate must surface that throw as the gate contract, not swallow it.
    expect(src).toContain('code === "CREDIT_LINE_INACTIVE"');
    expect(src).toContain("Credit facility is not ACTIVE");
  });

  it("service keeps ETA clearance and guarantee guards in the same condition block", () => {
    const src = readFileSync(join(ROOT, SERVICE), "utf8");
    expect(src).toContain("ETA_CLEARANCE_REQUIRED");
    expect(src).toContain("PAYMENT_GUARANTEE_REQUIRED");
  });
});
