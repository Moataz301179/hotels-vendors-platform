/**
 * Pre-PO one-truth solver — concept types (shadow / verification only).
 * Architecture: docs/strategy/pre-po-one-truth-solver-architecture-agreement.md
 */

export const SOLVER_SEMVER = "0.1.0-concept" as const;

export type StorageModel = "NONE" | "LIMITED" | "FULL";
export type PortfolioTopology = "SINGLE" | "MULTI_SITE" | "CHAIN";

export type DecisionAction =
  | "BUY"
  | "BUY_LESS"
  | "HOLD"
  | "DEFER"
  | "DO_NOT_BUY"
  | "PROTECT_BUY";

export type TenantDecisionProfile = {
  profileVersion: string;
  storageModel: StorageModel;
  portfolioTopology: PortfolioTopology;
  /** Soft force weights; normalized at solve time. */
  weightOccupancy: number;
  weightExpiryWaste: number;
  weightBudget: number;
  weightCash: number;
  /** Hard: minimum days of cover for protected SKUs. */
  serviceProtectionFloorDays: number;
  /** Hard: remaining category budget in EGP (minor units avoided — integer milliemes ×1000 as integer EGP*100). */
  budgetRemainingEgpCents: number;
  /** Soft preference: cash tight → prefer DEFER when cover ok. */
  cashTight: boolean;
};

export type SkuSignal = {
  skuId: string;
  onHandQty: number;
  /** Average daily usage; 0 means unknown — fail closed if needed for cover. */
  avgDailyUsage: number;
  /** Days until earliest expiry; null = non-perishable / unknown. */
  daysToExpiry: number | null;
  unitCostEgpCents: number;
  /** Requested / planned buy qty before solver. */
  plannedBuyQty: number;
  protectedService: boolean;
};

export type SignalBundle = {
  weekId: string;
  occupancyPct7d: number;
  occupancyPct28d: number;
  skus: SkuSignal[];
};

export type ConstraintStatus = {
  budget: "PASS" | "FAIL";
  serviceFloor: "PASS" | "FAIL" | "N_A";
  dataComplete: "PASS" | "FAIL";
};

export type SkuDecision = {
  skuId: string;
  action: DecisionAction;
  recommendedBuyQty: number;
  daysOfCoverBefore: number | null;
  daysOfCoverAfter: number | null;
  estimatedSpendEgpCents: number;
  reasons: string[];
};

export type DecisionArtifactBody = {
  solverSemVer: typeof SOLVER_SEMVER;
  profileVersion: string;
  weekId: string;
  signalBundleHash: string;
  decisions: SkuDecision[];
  totalRecommendedSpendEgpCents: number;
  constraints: ConstraintStatus;
};

export type DecisionArtifact = DecisionArtifactBody & {
  artifactHash: string;
};

export type AuditorVerdict = "VERIFIED" | "FLAGGED" | "REJECTED";
