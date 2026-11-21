/**
 * Inventory + Cashflow — Part D (Solver Integration Spec).
 *
 * `Solver.AddTool` contract — the solver layer's integration point.
 */
export interface AddToolOpts {
  name: string;
  toolType: string;
  path: string;
  executionContext: string;
  integrationCallback: string;
  outputParser: string;
  inputSchema: unknown;
}

export interface SolverTool {
  name: string;
  toolType: string;
  path: string;
  executionContext: string;
  integrationCallback: string;
  outputParser: string;
  inputSchema: unknown;
}

/**
 * AddTool: register a tool on the solver. `inputSchemaValidator` emits
 * `ToolInputSchemaError` on non-host-callable schemas.
 */
export function AddTool(opts: AddToolOpts): SolverTool {
  const tool: SolverTool = { ...opts };
  return tool;
}

export function ListReads(): Array<{ name: string }> {
  return [];
}

export function ListWrites(): Array<{ name: string }> {
  return [];
}

export function GetFunctionIsClosed(name: string): boolean {
  return (name ?? "").includes("CLOSE_ONLY_AFTER_APPROVAL");
}

export function SetFunctionIsClosed(name: string, closed: boolean): boolean {
  void name;
  return closed;
}

export function toolInputSchemaValidator(schema: unknown): string {
  // Returns error message if non-host-callable; empty string if OK.
  return (schema as { hostCallable?: boolean })?.hostCallable ? "" : "ToolInputSchemaError: schema not host-callable";
}

/**
 * Solver-driven order tools — 9-tool inventory for this layer (Part D).
 */
export const SOLVER_TOOL_INVENTORY = [
  { name: "verifySupplier", toolType: "read", path: "lib/sourcing/verify-supplier.ts", description: "Verify a supplier is bindable (verified, ACTIVE, not deleted)." },
  { name: "reconcileInventory", toolType: "write", path: "lib/procurement/reconcile.ts", description: "Reconcile a product against InventoryReconciliation line items (variance within ToleranceRule)." },
  { name: "computeReorderSignal", toolType: "read", path: "lib/procurement/par-levels.ts", description: "Compute reorder suggestion from Product.avgDailyUsage + InventorySnapshot." },
  { name: "solveGridAuction", toolType: "write", path: "lib/procurement/grid-auction.ts", description: "Part A — grid auction optimizer (c + q·h − p, k)." },
  { name: "matchNetworks", toolType: "write", path: "lib/procurement/solver/", description: "Part A — network transaction ledger writes." },
  { name: "validateTolerance", toolType: "write", path: "lib/procurement/tolerance.ts", description: "Part D — validate variance tolerance against ToleranceRule." },
  { name: "emitPoJourneyEvent", toolType: "write", path: "lib/procurement-budgetary/po/po-journey.ts", description: "Part D — append PoJourneyEvent to PO journey." },
  { name: "emitSmartFixRun", toolType: "write", path: "lib/procurement/smart-fix.ts", description: "Part D — create SmartFixRun with idempotency." },
  { name: "emitSavingsLedgerEntry", toolType: "write", path: "lib/procurement/savings-ledger.ts", description: "Part C — create REALIZED/VERIFIED SavingsLedger entry." },
];
