import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { navigationForRole } from "@/lib/dashboard/role-navigation";
import { isProtectedPage } from "@/lib/security/protected-page-routes";

/* Solver decision-management dashboard contract.
   Owner task 2026-12-30: implement the missing Solver decision dashboard as an
   additive, truthful surface. It may show only what source backs — the
   computed requirement plan and the read-only Solver brief APIs — and must
   show an explicit unavailable state for every ADR-0002 capability whose
   backend does not exist. No fabricated recommendations, verdicts, approvals,
   finance decisions, versions or execution results; no demo fixtures or
   historical proof artifacts. */

const page = readFileSync("app/(app)/solver/page.tsx", "utf8");
const loading = readFileSync("app/(app)/solver/loading.tsx", "utf8");
const errorBoundary = readFileSync("app/(app)/solver/error.tsx", "utf8");
const panel = readFileSync("components/solver-dashboard/solver-brief-panel.tsx", "utf8");
const model = readFileSync("lib/solver-dashboard/model.ts", "utf8");
const loader = readFileSync("lib/solver-dashboard/load.ts", "utf8");
const propertiesPage = readFileSync("app/(app)/properties/page.tsx", "utf8");
const sources = { page, panel, model, loader };

describe("solver dashboard access control", () => {
  it("is gated by platform role and the order:read permission", () => {
    expect(page).toContain('requireActorRole(["HOTEL", "ADMIN"])');
    expect(page).toContain('requirePermission(');
    expect(page).toContain('"order:read"');
    expect(page).toContain("PermissionDeniedError");
    expect(page).toContain("requireActorRole");
    // Denial is a rendered state, not an empty decision set.
    expect(page).toContain("Access denied");
    expect(page).toContain("You do not have permission to read the requirement plan");
  });

  it("reads only the actor's own property scope through the shared scope rule", () => {
    expect(loader).toContain("propertiesForActor(actor)");
    expect(loader).toContain("loadPlanDataForGroup(properties");
    expect(loader).toContain("computePropertyPlan(property, batch.dataFor(property)");
    // A missing property binding never widens to tenant-wide plan access.
    expect(loader).toContain("resolveSolverBriefScope");
    expect(loader).toContain("if (!scopeDecision.ok)");
    expect(page).toContain("resolveSolverBriefScope");
    expect(page).toContain("Property binding required");
    // Read-only: the loader imports no Prisma client and writes nothing.
    expect(loader).not.toContain("prisma");
    expect(loader).not.toMatch(/\.(create|update|delete|upsert)\(/);
  });

  it("enters Clerk at the edge as a protected workspace route", () => {
    expect(isProtectedPage("/solver")).toBe(true);
    expect(isProtectedPage("/solver/decisions")).toBe(true);
    expect(isProtectedPage("/solver-preview")).toBe(false);
  });

  it("is reachable from HOTEL and ADMIN navigation only", () => {
    const hrefs = (role: string) => navigationForRole(role).flatMap((group) => group.items.map((item) => item.href));
    expect(hrefs("HOTEL")).toContain("/solver");
    expect(hrefs("ADMIN")).toContain("/solver");
    expect(hrefs("SUPPLIER")).not.toContain("/solver");
    expect(hrefs("SHIPPING")).not.toContain("/solver");
    expect(hrefs("FACTORING")).not.toContain("/solver");
  });
});

describe("solver dashboard honesty boundaries", () => {
  it("does not use demo fixtures, generated proof runs or screenshots as data", () => {
    for (const [name, source] of Object.entries(sources)) {
      expect(source, name).not.toContain("SOLVER_DEMO_RUN");
      expect(source, name).not.toContain("solver-demo-run");
      expect(source, name).not.toContain("solver-proof");
      expect(source, name).not.toContain("seed-fixtures");
      expect(source, name).not.toMatch(/docs\/.*(proof|evidence).*\.json/i);
    }
    // The only data sources are the requirement plan and the three read-only APIs.
    expect(page).toContain("loadSolverDashboard");
    expect(panel).toContain("/api/v2/intelligence/solver");
    expect(panel).toContain("/api/v2/intelligence/solver/suppliers");
    expect(panel).toContain("/api/v2/intelligence/solver/budget");
  });

  it("renders no approval, rejection, scheduling or execution control", () => {
    // No mutation or form in the page or panel; briefs are fetched with GET only.
    expect(page).not.toContain("<button");
    expect(page).not.toContain("<form");
    expect(panel).not.toMatch(/method:\s*["'](POST|PATCH|PUT|DELETE)["']/i);
    expect(panel).not.toContain("<form");
    for (const [name, source] of Object.entries(sources)) {
      expect(source, name).not.toMatch(/\bApprove\b/);
      expect(source, name).not.toMatch(/\bReject decision\b/i);
      expect(source, name).not.toMatch(/\bExecute decision\b/i);
    }
    // Only retry/reload controls exist in the client panel.
    expect(panel).toContain("Retry");
    expect(panel).toContain("Reload briefs");
    expect((panel.match(/<button/g) ?? []).length).toBe(2);
  });

  it("declares every missing ADR-0002 service as not implemented with its dependency", () => {
    for (const id of [
      "directive_hierarchy",
      "source_allocation",
      "auditor_assurance",
      "hotel_approval",
      "finance_approval",
      "version_management",
      "execution_verification",
      "nightly_loop",
    ]) {
      expect(model).toContain(`id: "${id}"`);
    }
    expect(model).toContain('status: "not_implemented"');
    expect(page).toContain("SOLVER_CAPABILITIES.map");
    expect(page).toContain("Not implemented");
    expect(page).toContain("Missing dependency");
    // No auditor verdict or approval status is hardcoded as achieved.
    expect(page).not.toMatch(/VERIFIED\b(?!\s*\/)/);
    expect(page).not.toContain("status: \"approved\"");
    expect(model).not.toContain("SUPERSEDED_BY");
  });

  it("keeps hotel approval and finance approval separate and states the execution contract", () => {
    expect(model).toContain('id: "hotel_approval"');
    expect(model).toContain('id: "finance_approval"');
    expect(model).toContain("separate authority");
    expect(page).toContain("EXECUTION_CONTRACT");
    expect(model).toContain("approved decision version");
    expect(model).toContain("revalidate changed data");
    expect(model).toContain("idempotency protection");
    expect(model).toContain("record the result");
  });

  it("does not present the read-only brief APIs as an optimization engine", () => {
    expect(panel).toContain("They are not an optimization");
    expect(panel).toContain("read-only briefs");
  });

  it("renders loading, error, empty and permission states", () => {
    expect(existsSync("app/(app)/solver/loading.tsx")).toBe(true);
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('aria-live="polite"');
    expect(errorBoundary).toContain('role="alert"');
    expect(errorBoundary).toContain("Retry");
    expect(page).toContain("OpsEmpty");
    expect(page).toContain("No property is linked to this account");
    expect(page).toContain("No requirement line computed for this window");
    expect(panel).toContain("Permission denied");
    expect(panel).toContain("Service unavailable");
    expect(panel).toContain("not an empty result");
  });

  it("shows decision details and evidence from real plan rows", () => {
    expect(page).toContain("Delivery date");
    expect(page).toContain("Order by");
    expect(page).toContain("Order qty");
    expect(page).toContain("Estimated planned spend");
    expect(page).toContain("Budget coverage");
    expect(page).toContain("Evidence (");
    expect(page).toContain("solver-freshness");
    expect(page).toContain("solver-hierarchy");
    expect(page).toContain("solver-requirement-preview");
    expect(page).toContain("solver-preview-state");
  });

  it("presents the requirement rows as a computed preview, not an L2 schedule or L3 execution", () => {
    expect(page).toContain("buildRequirementPreview");
    expect(page).toContain("title={preview.title}");
    expect(model).toContain('title: "Requirement plan preview (computed)"');
    expect(page).toContain("preview.stateLabel");
    expect(page).toContain("not a persisted weekly category schedule (L2)");
    expect(page).toContain("not an execution or procurement record (L3)");
    expect(model).toContain("export function buildDecisionHierarchy(): SolverLevel[]");
    expect(model).toContain('title: "Weekly category schedule"');
    expect(model).toContain('title: "SKU / batch execution lines"');
    expect(model).not.toContain("computed_from_recorded_inputs");
  });

  it("uses budget-coverage wording and never claims funding approval or disbursement", () => {
    expect(page).toContain("Budget-covered rows");
    expect(page).toContain("Estimated planned spend");
    for (const [name, source] of Object.entries(sources)) {
      expect(source, name).not.toContain("Funded lines");
      expect(source, name).not.toContain("Funded spend");
      expect(source, name).not.toMatch(/decisionLabel\([^)]*\)[^\n]*"Fund"/);
      expect(source, name).not.toMatch(/\bFunded\b/);
    }
    expect(model).toContain('return "Budget covered"');
    // The linked Group plan surface shows the same computed requirement rows
    // and must use the same budget-coverage wording.
    expect(propertiesPage).toContain("Budget-covered lines");
    expect(propertiesPage).toContain("Estimated planned spend");
    expect(propertiesPage).not.toContain("Funded lines");
    expect(propertiesPage).not.toContain("Funded requirement cost");
    expect(propertiesPage).not.toContain('label: "Funded"');
  });

  it("is additive: preserves the existing dashboards and workspaces", () => {
    for (const route of ["app/(app)/dashboard/page.tsx", "app/(app)/admin/page.tsx", "app/(app)/properties/page.tsx"]) {
      expect(existsSync(route), route).toBe(true);
    }
  });
});
