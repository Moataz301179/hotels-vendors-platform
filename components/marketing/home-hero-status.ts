/**
 * One place for the Live / Partial / Planned labels on the home hero panels.
 * Flip a value here only when the feature ships AND is proven on live.
 * Basis for each value (checked against code on f90b3fd7, 2026-11-28):
 *  approval     Live     web approvals flow, action-queue API, "Approvals" home slide is Live
 *  cost         Partial  spend signals from recorded SpendRecord rows (lib/intelligence/procurement-signals.ts); no cost % view
 *  wastage      Partial  read-only variance findings from inventory counts (lib/ghost/engine.ts); inference, not a wastage dashboard
 *  invoiceLink  Partial  invoice linked to PO with ETA ID status (/invoices); three-way match only in milestone route and integrations engine
 *  invoiceScan  Planned  no invoice upload or OCR is wired; document-intelligence-pipeline.ts is a structural stub
 *  predictive   Partial  order suggestions from recorded delivery cycle (/api/v2/procurement/par-levels); no AI forecast, no auto-ordering
 *  phoneReceiving Partial HOVIN receiving screen (home-hovin-screens); mobile flow not proven end to end on a device
 *  cameraScan   Planned  HOVIN camera scan of a paper invoice is not built (not shown in the hero any more)
 */
export type HeroStatus = "Live" | "Partial" | "Planned";

export const HERO_STATUS = {
  approval: "Live",
  cost: "Partial",
  wastage: "Partial",
  invoiceLink: "Partial",
  invoiceScan: "Planned",
  costWastage: "Partial",
  predictive: "Partial",
  phoneReceiving: "Partial",
  cameraScan: "Planned",
} as const satisfies Record<string, HeroStatus>;
