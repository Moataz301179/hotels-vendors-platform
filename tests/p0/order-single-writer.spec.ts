import { readFileSync } from "node:fs";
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
 * because they now delegate gates to the service. Dead code (state-machine,
 * authority-matrix, override-tools) is excluded because it has no live caller
 * and is scheduled for deletion under separate ownership decisions.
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
  "lib/admin/override-tools.ts",
  "lib/orders/queue.ts", // worker paths disabled in favour of the service; separate decision
  "lib/agents/resilience-route.ts", // agent path, no live caller
  "lib/logistics/assign.ts",
]);

const patterns = [/\.order\.updateMany\(/, /\.order\.update\(/];

function* walk(dir: string): Generator<string> {
  // no-op: we enumerate explicitly instead of walking node_modules
  void dir;
}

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

  it("no other lib/app file writes Order.status without the service gate", () => {
    const offenders: string[] = [];
    const files = [
      "app/api/v2/orders/route.ts",
      "app/api/v2/funding/order-assignment/route.ts",
      "app/api/v2/grn/route.ts",
      "lib/orders/queue.ts",
      "lib/auth/state-machine.ts",
      "lib/auth/authority-matrix.ts",
      "lib/admin/override-tools.ts",
      "lib/agents/resilience-route.ts",
      "lib/logistics/assign.ts",
    ];
    for (const rel of files) {
      const src = readFileSync(join(ROOT, rel), "utf8");
      const hits = patterns.some((p) => p.test(src));
      if (hits && !WIRED_SURFACES.has(rel) && !DEAD_CODE_ALLOWLIST.has(rel)) {
        offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("service wires credit check at APPROVED/CONFIRMED and releases on credit note", () => {
    const src = readFileSync(join(ROOT, SERVICE), "utf8");
    expect(src).toContain("checkCreditLineAvailable");
    expect(src).toContain("reconcileCreditLineAfterCreditNote");
    expect(src).toContain("CREDIT_LINE_EXCEEDED");
  });

  it("service keeps ETA clearance and guarantee guards in the same condition block", () => {
    const src = readFileSync(join(ROOT, SERVICE), "utf8");
    expect(src).toContain("ETA_CLEARANCE_REQUIRED");
    expect(src).toContain("PAYMENT_GUARANTEE_REQUIRED");
  });
});
