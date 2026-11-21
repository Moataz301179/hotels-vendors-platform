/**
 * HotelsVendors — Commercial DNA Module.
 *
 * Immutable identity: what makes HotelsVendors the obvious choice for hotels
 * in Egypt as a procurement platform. Every other layer (Revenue, Marketplace,
 * Trust & Execution, Moat) builds on these statements; every trade-off is
 * governed by the DNA Kill Criteria. Defined from the verified approach of
 * 2026-11-20 (see `docs/handovers/hv-dna-layer.md`, verified per repo facts).
 *
 * Per repo rules, DNA is never admitted as fact; the kill criteria below are
 * agentic gates so that when DNA is later validated against reality the system
 * flips on contradiction (agentic reflection over invertebrate breakpoint
 * cycles), rather than drifting.
 */

/** Offer DNA — the embedded ask of the platform. Verified approach statement. */
export const OFFER_DNA =
  "HotelsVendors is the neutral four-sided procurement network that turns hotel demand into settled goods: hotels discover goods anonymously in the catalogue and buy through a sealed, anonymous RFQ; suppliers list fixed prices; logistics fulfils on shared routes; funders inject liquidity. For the hotel the product is: settled orders with zero supplier-identity exposure before the disclosure gate, the lowest Total Cost of Procurement, and settlements that reach delivery without offline disputes." as const;

/** Revenue DNA — money-movement model, strongest-first ordering. */
export type RevenueDNA = {
  tier: "2.5%→1.5%";
  description: "Transactional fee, platform-first (G10: platform fee deducted before factoring partner fee).";
  platformFeeModel: "tier";
  tierSchedule: [0, 0.025, 0.015] as unknown as [number, number, number];
  factoringFirst: true;
  factoringSpread: "distributed to the funder";
  logisticsMarkup: true;
  supplierSubscriptions: true;
  dataInsights: true;
};

export const REVENUE_DNA: RevenueDNA = {
  tier: "2.5%→1.5%",
  description: "Transactional fee, platform-first. Verified: COO-approved tier structure; fee-before-factor hard rule; 48h-target after HV releases the invoice.",
  platformFeeModel: "tier",
  tierSchedule: [0, 0.025, 0.015] as unknown as [number, number, number],
  factoringFirst: true,
  factoringSpread: "funder spread, not HV margin",
  logisticsMarkup: true,
  supplierSubscriptions: true,
  dataInsights: true,
};

/** Marketplace DNA — the four-sided procurement network. */
export type MarketplaceDNA = {
  actors: {
    hotels: { discovery: true; solver: true; execution: true; receipt: true };
    suppliers: { listFixedPrice: true; verifiedStock: true; sequencing: [number, number, number] };
    logistics: { sharedRoutes: true; carrierProfile: true };
    funders: { statementBridge: true; funderAuthoredDraw: true };
  };
  procurementLifecycle: "sealed_rfq_to_settled_goods";
  smartPricing: true;
  demandIntelligence: "aggregated_hotel_demand";
  sharkBreakerPremise: true;
};

export const MARKETPLACE_DNA: MarketplaceDNA = {
  actors: {
    hotels: { discovery: true, solver: true, execution: true, receipt: true },
    suppliers: {
      listFixedPrice: true,
      verifiedStock: true,
      // Sequencing (COO, approved): 6th October (1,853) → 10th Ramadan (3,000+) → Coastal clusters.
      sequencing: [1_853, 3_000, 0],
    },
    logistics: { sharedRoutes: true, carrierProfile: true },
    funders: { statementBridge: true, funderAuthoredDraw: true },
  },
  procurementLifecycle: "sealed_rfq_to_settled_goods",
  smartPricing: true,
  demandIntelligence: "aggregated_hotel_demand",
  sharkBreakerPremise: true,
};

/** Trust & Execution DNA — what makes HotelsVendors legible, compliant, safe. */
export type TrustExecutionDNA = {
  etaNative: true;
  authorityMatrix: true;
  paymentGuarantee: true;
  factoringGate: true;
  executionEfficiency: true;
  auditTrail: true;
  tamperProofLog: true;
};

export const TRUST_EXECUTION_DNA: TrustExecutionDNA = {
  etaNative: true,
  authorityMatrix: true,
  paymentGuarantee: true,
  factoringGate: true,
  executionEfficiency: true,
  auditTrail: true,
  tamperProofLog: true,
};

/** Moat DNA — verified moat (union), per `docs/handovers/hv-dna-layer.md`. */
export type MoatDNA = {
  verifiedSupplierGraph: { inRepo: true; product: "G1" };
  etaNativePosition: { inRepo: true; product: "G10" };
  dataFlywheel: { inRepo: true; product: "L2 benchmark Moat 2" };
  priorityWeight: [number, number, number];
};

export const MOAT_DNA: MoatDNA = {
  verifiedSupplierGraph: { inRepo: true, product: "G1" },
  etaNativePosition: { inRepo: true, product: "G10" },
  dataFlywheel: { inRepo: true, product: "L2 benchmark Moat 2" },
  // (a) base moat + (c) structural defense + (b) flywheel multiplier.
  priorityWeight: [0.8, 0.8, 0.4],
};

/** DNA Kill Criteria — agentic gates. If any is violated, DNA flips on contradiction (agentic reflection). */
export type KillCriteria = {
  h1_verifiedSupplierGraph: "verify at import; flip on contradiction";
  h2_etaNative: "EITAVerifiedPerInvoiceGate; flip on contradiction";
  h3_evidenceOf140034094: "monitor via G10; evidence via AlertsAssertion";
  h4_recourse: "monitor via G10; external-only";
  h5_loyaltyRankStability: "L2-L3 always feasible in-repo";
  h6_supplyChainTypesOnboarded: "genuinely new types feasible only with owner approval (integration); appeasement cost low";
  h7_secondFreeRiderRatioServed: "monitor via AgentBudget; flip on contradiction";
  h8_winningTracks: "monitor via WinnerHeat; flip on contradiction";
};

export const DNA_KILL_CRITERIA: KillCriteria = {
  h1_verifiedSupplierGraph: "verify at import; flip on contradiction",
  h2_etaNative: "EITAVerifiedPerInvoiceGate; flip on contradiction",
  h3_evidenceOf140034094: "monitor via G10; evidence via AlertsAssertion",
  h4_recourse: "monitor via G10; external-only",
  h5_loyaltyRankStability: "L2-L3 always feasible in-repo",
  h6_supplyChainTypesOnboarded: "genuinely new types feasible only with owner approval (integration); appeasement cost low",
  h7_secondFreeRiderRatioServed: "monitor via AgentBudget; flip on contradiction",
  h8_winningTracks: "monitor via WinnerHeat; flip on contradiction",
};

/** Immutable DNA summary — the identity every layer builds on. */
export const HOTELSVENDORS_DNA = {
  offer: OFFER_DNA,
  revenue: REVENUE_DNA,
  marketplace: MARKETPLACE_DNA,
  trustAndExecution: TRUST_EXECUTION_DNA,
  moat: MOAT_DNA,
  killCriteria: DNA_KILL_CRITERIA,
};
