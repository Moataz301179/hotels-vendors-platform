/**
 * Deterministic Pre-PO concept solver — pure function.
 * LLM is not imported and must never enter this module.
 */

import { sha256Hex } from "./canonical";
import {
  SOLVER_SEMVER,
  type DecisionAction,
  type DecisionArtifact,
  type DecisionArtifactBody,
  type SignalBundle,
  type SkuDecision,
  type SkuSignal,
  type TenantDecisionProfile,
} from "./types";

function normalizeWeights(profile: TenantDecisionProfile): {
  occupancy: number;
  expiry: number;
  budget: number;
  cash: number;
} {
  const raw = [
    Math.max(0, profile.weightOccupancy),
    Math.max(0, profile.weightExpiryWaste),
    Math.max(0, profile.weightBudget),
    Math.max(0, profile.weightCash),
  ];
  const sum = raw.reduce((a, b) => a + b, 0);
  if (sum <= 0) {
    return { occupancy: 0.25, expiry: 0.25, budget: 0.25, cash: 0.25 };
  }
  return {
    occupancy: raw[0] / sum,
    expiry: raw[1] / sum,
    budget: raw[2] / sum,
    cash: raw[3] / sum,
  };
}

function daysOfCover(onHand: number, avgDailyUsage: number): number | null {
  if (avgDailyUsage <= 0) return null;
  return Math.round((onHand / avgDailyUsage) * 1000) / 1000;
}

function targetCoverDays(profile: TenantDecisionProfile): number {
  switch (profile.storageModel) {
    case "NONE":
      return 2;
    case "LIMITED":
      return 5;
    case "FULL":
      return 10;
  }
}

function occupancyFactor(bundle: SignalBundle): number {
  // Lower forward occupancy → reduce buys. Clamp 0.5–1.2.
  const fwd = Math.min(bundle.occupancyPct7d, bundle.occupancyPct28d);
  const factor = 0.5 + fwd / 100;
  return Math.round(Math.min(1.2, Math.max(0.5, factor)) * 1000) / 1000;
}

function decideSku(
  sku: SkuSignal,
  profile: TenantDecisionProfile,
  bundle: SignalBundle,
  weights: ReturnType<typeof normalizeWeights>,
  budgetLeftCents: { value: number },
): SkuDecision {
  const reasons: string[] = [];
  const coverBefore = daysOfCover(sku.onHandQty, sku.avgDailyUsage);
  const target = targetCoverDays(profile);
  const occ = occupancyFactor(bundle);
  const floor = profile.serviceProtectionFloorDays;

  if (sku.avgDailyUsage <= 0 && sku.plannedBuyQty > 0) {
    return {
      skuId: sku.skuId,
      action: "HOLD",
      recommendedBuyQty: 0,
      daysOfCoverBefore: coverBefore,
      daysOfCoverAfter: coverBefore,
      estimatedSpendEgpCents: 0,
      reasons: ["DATA_INCOMPLETE_AVG_DAILY_USAGE"],
    };
  }

  // Demand-adjusted target cover.
  let neededCover = target * (weights.occupancy * occ + (1 - weights.occupancy));
  neededCover = Math.round(neededCover * 1000) / 1000;

  if (sku.protectedService) {
    neededCover = Math.max(neededCover, floor);
  }

  const neededQty =
    sku.avgDailyUsage > 0
      ? Math.max(0, Math.ceil(neededCover * sku.avgDailyUsage - sku.onHandQty))
      : 0;

  let qty = Math.min(sku.plannedBuyQty, neededQty);
  let action: DecisionAction = "HOLD";

  // Expiry / waste pressure: if daysToExpiry < cover after buy, cut.
  if (sku.daysToExpiry !== null && sku.avgDailyUsage > 0) {
    const coverIfBuyAll = daysOfCover(sku.onHandQty + sku.plannedBuyQty, sku.avgDailyUsage);
    if (coverIfBuyAll !== null && coverIfBuyAll > sku.daysToExpiry) {
      const maxQty = Math.max(
        0,
        Math.floor(sku.daysToExpiry * sku.avgDailyUsage - sku.onHandQty),
      );
      if (maxQty < qty) {
        qty = maxQty;
        reasons.push("EXPIRY_CAP");
      }
      if (weights.expiry >= 0.3 && sku.daysToExpiry <= target) {
        reasons.push("EXPIRY_FORCE_HIGH");
      }
    }
  }

  // Storage NONE: never recommend more than ~2 days usage even if planned higher.
  if (profile.storageModel === "NONE" && sku.avgDailyUsage > 0) {
    const cap = Math.ceil(2 * sku.avgDailyUsage);
    if (qty > cap) {
      qty = cap;
      reasons.push("NO_STORAGE_CADENCE_CAP");
    }
  }

  // Occupancy soft cut when forward occ low.
  if (bundle.occupancyPct7d < 45 && qty > 0 && weights.occupancy >= 0.2) {
    const cut = Math.floor(qty * 0.5);
    if (cut < qty) {
      qty = cut;
      reasons.push("LOW_OCCUPANCY_CUT");
    }
  }

  // Cash tight + adequate cover → defer planned spend (even if need already 0).
  const coverNow = coverBefore ?? 0;
  const coverOkForCash = coverNow >= Math.max(floor, neededCover * 0.9);
  if (
    profile.cashTight &&
    weights.cash >= 0.2 &&
    coverOkForCash &&
    !sku.protectedService &&
    sku.plannedBuyQty > 0
  ) {
    qty = 0;
    action = "DEFER";
    reasons.push("CASH_TIGHT_DEFER");
  }

  // Service protection: if cover would fall below floor without buy, protect.
  if (sku.protectedService && sku.avgDailyUsage > 0) {
    const coverIfNoBuy = coverBefore ?? 0;
    if (coverIfNoBuy < floor) {
      const protectQty = Math.ceil(floor * sku.avgDailyUsage - sku.onHandQty);
      qty = Math.max(qty, protectQty);
      action = "PROTECT_BUY";
      reasons.push("SERVICE_FLOOR");
    }
  }

  // Budget hard constraint — sequential SKU order is stable (sorted by skuId upstream).
  let spend = qty * sku.unitCostEgpCents;
  if (spend > budgetLeftCents.value) {
    const maxAffordable = Math.floor(budgetLeftCents.value / Math.max(1, sku.unitCostEgpCents));
    if (maxAffordable <= 0) {
      qty = 0;
      spend = 0;
      action = action === "PROTECT_BUY" ? "HOLD" : "DO_NOT_BUY";
      reasons.push("BUDGET_BLOCK");
    } else {
      qty = maxAffordable;
      spend = qty * sku.unitCostEgpCents;
      action = "BUY_LESS";
      reasons.push("BUDGET_CAP");
    }
  }

  if (qty === 0 && action === "HOLD" && sku.plannedBuyQty > 0 && !reasons.includes("CASH_TIGHT_DEFER")) {
    action = coverNow >= neededCover ? "DO_NOT_BUY" : "HOLD";
    if (action === "DO_NOT_BUY") reasons.push("COVER_SUFFICIENT");
  } else if (qty > 0 && action !== "PROTECT_BUY" && action !== "DEFER") {
    if (qty < sku.plannedBuyQty) {
      action = "BUY_LESS";
      reasons.push("REDUCED_VS_PLANNED");
    } else {
      action = "BUY";
      reasons.push("NEED_COVER");
    }
  }

  budgetLeftCents.value -= spend;
  if (budgetLeftCents.value < 0) budgetLeftCents.value = 0;

  const coverAfter =
    sku.avgDailyUsage > 0
      ? daysOfCover(sku.onHandQty + qty, sku.avgDailyUsage)
      : null;

  return {
    skuId: sku.skuId,
    action,
    recommendedBuyQty: qty,
    daysOfCoverBefore: coverBefore,
    daysOfCoverAfter: coverAfter,
    estimatedSpendEgpCents: spend,
    reasons: reasons.length ? reasons : ["NO_CHANGE"],
  };
}

export function freezeSignalBundle(bundle: SignalBundle): {
  frozen: SignalBundle;
  signalBundleHash: string;
} {
  const frozen: SignalBundle = {
    weekId: bundle.weekId,
    occupancyPct7d: bundle.occupancyPct7d,
    occupancyPct28d: bundle.occupancyPct28d,
    skus: [...bundle.skus]
      .map((s) => ({ ...s }))
      .sort((a, b) => (a.skuId < b.skuId ? -1 : a.skuId > b.skuId ? 1 : 0)),
  };
  return { frozen, signalBundleHash: sha256Hex(frozen) };
}

export function solvePrePo(
  profile: TenantDecisionProfile,
  bundle: SignalBundle,
): DecisionArtifact {
  const { frozen, signalBundleHash } = freezeSignalBundle(bundle);
  const weights = normalizeWeights(profile);

  const dataComplete = frozen.skus.every(
    (s) =>
      Number.isFinite(s.onHandQty) &&
      Number.isFinite(s.plannedBuyQty) &&
      Number.isFinite(s.unitCostEgpCents) &&
      s.avgDailyUsage > 0,
  );

  const budgetLeft = { value: profile.budgetRemainingEgpCents };
  const decisions: SkuDecision[] = frozen.skus.map((sku) =>
    decideSku(sku, profile, frozen, weights, budgetLeft),
  );

  const totalRecommendedSpendEgpCents = decisions.reduce(
    (a, d) => a + d.estimatedSpendEgpCents,
    0,
  );

  let serviceFloor: "PASS" | "FAIL" | "N_A" = "N_A";
  const protectedSkus = decisions.filter((_, i) => frozen.skus[i].protectedService);
  if (protectedSkus.length > 0) {
    serviceFloor = protectedSkus.every((d) => {
      const after = d.daysOfCoverAfter;
      if (after === null) return false;
      return after + 1e-9 >= profile.serviceProtectionFloorDays || d.action === "PROTECT_BUY";
    })
      ? "PASS"
      : "FAIL";
  }

  const constraints = {
    budget:
      totalRecommendedSpendEgpCents <= profile.budgetRemainingEgpCents
        ? ("PASS" as const)
        : ("FAIL" as const),
    serviceFloor,
    dataComplete: dataComplete ? ("PASS" as const) : ("FAIL" as const),
  };

  const body: DecisionArtifactBody = {
    solverSemVer: SOLVER_SEMVER,
    profileVersion: profile.profileVersion,
    weekId: frozen.weekId,
    signalBundleHash,
    decisions,
    totalRecommendedSpendEgpCents,
    constraints,
  };

  return {
    ...body,
    artifactHash: sha256Hex(body),
  };
}

export function auditReplay(
  profile: TenantDecisionProfile,
  bundle: SignalBundle,
  expected: DecisionArtifact,
): { verdict: "VERIFIED" | "REJECTED"; recomputed: DecisionArtifact } {
  const recomputed = solvePrePo(profile, bundle);
  const verdict =
    recomputed.artifactHash === expected.artifactHash &&
    recomputed.signalBundleHash === expected.signalBundleHash
      ? "VERIFIED"
      : "REJECTED";
  return { verdict, recomputed };
}
