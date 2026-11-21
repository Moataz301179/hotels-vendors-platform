/**
 * Procurement + Budgetary Models — M1 (5 days, "Filler 17 new models seeded per tenant; all tenant-scoped").
 *
 * All models include `tenantId` and `deletedAt` soft-delete where user-facing.
 */
export const procurementBudgetaryModels = [
  // M1
  { name: "DepartmentBudget" },
  { name: "DepartmentBudgetAssignment" },
  { name: "BudgetEstablishSheet" },
  { name: "AgentBudget" },
  { name: "BudgetSpendRecord" },
  { name: "SpendAlert" },
  { name: "ControlToggle" },
  { name: "DimensionStore" },
  { name: "DimensionCategory" },
  { name: "DimensionConfig" },
  { name: "DimensionWinnerHeat" },
  { name: "DimensionTimeSpent" },
  { name: "PoJourney" },
  { name: "PurchaseOption" },
  { name: "ChatSession" },
  { name: "ApprovalJournal" },
  { name: "BudgetDropView" },
] as const;

export const VERSION = "0.0.1";
export const ROADMAP_STATUS = {
  tenancy: true,
  dimension_store: true,
  solve10: true,
  budget_drop_view: true,
};
