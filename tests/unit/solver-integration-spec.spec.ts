/**
 * Inventory + Cashflow — Part D — Solver Integration Spec (unit tests).
 */
import { AddTool, toolInputSchemaValidator, SOLVER_TOOL_INVENTORY } from "@/lib/procurement/solver-integration-spec";

test("AddTool registers a tool with correct shape", () => {
  const tool = AddTool({
    name: "verifySupplier",
    toolType: "read",
    path: "lib/sourcing/verify-supplier.ts",
    executionContext: "solver",
    integrationCallback: "lib/procurement/",
    outputParser: "none",
    inputSchema: { hostCallable: true },
  });
  expect(tool.name).toBe("verifySupplier");
  expect(tool.toolType).toBe("read");
});

test("toolInputSchemaValidator: empty string when host-callable, error otherwise", () => {
  expect(toolInputSchemaValidator({ hostCallable: true })).toBe("");
  expect(toolInputSchemaValidator({ hostCallable: false })).toContain("ToolInputSchemaError");
});

test("SOLVER_TOOL_INVENTORY has 9 tools per Part D", () => {
  expect(SOLVER_TOOL_INVENTORY.length).toBe(9);
});

test("every solver tool has a name and path", () => {
  for (const t of SOLVER_TOOL_INVENTORY) {
    expect(t.name).toBeTruthy();
    expect(t.path).toBeTruthy();
  }
});
