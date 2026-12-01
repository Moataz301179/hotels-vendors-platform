/**
 * Synthetic coastal beachhead used only for concept UI / tests.
 * Never claim as live hotel data.
 */
import type { SignalBundle, TenantDecisionProfile } from "./types";

export const CONCEPT_BEACHHEAD_LABEL =
  "CONCEPT PREVIEW — synthetic beachhead SKUs, not live hotel data";

export function conceptFullStoreProfile(): TenantDecisionProfile {
  return {
    profileVersion: "v1-coastal-full-store",
    storageModel: "FULL",
    portfolioTopology: "SINGLE",
    weightOccupancy: 0.3,
    weightExpiryWaste: 0.3,
    weightBudget: 0.2,
    weightCash: 0.2,
    serviceProtectionFloorDays: 3,
    budgetRemainingEgpCents: 50_000_000,
    cashTight: false,
  };
}

export function conceptNoStorageProfile(): TenantDecisionProfile {
  return {
    ...conceptFullStoreProfile(),
    profileVersion: "v1-coastal-no-storage",
    storageModel: "NONE",
  };
}

export function conceptBeachheadBundle(): SignalBundle {
  return {
    weekId: "2026-W47",
    occupancyPct7d: 72,
    occupancyPct28d: 68,
    skus: [
      {
        skuId: "SKU-CHICKEN-IQF",
        onHandQty: 40,
        avgDailyUsage: 20,
        daysToExpiry: 8,
        unitCostEgpCents: 12_000,
        plannedBuyQty: 100,
        protectedService: true,
      },
      {
        skuId: "SKU-MILK-UHT",
        onHandQty: 80,
        avgDailyUsage: 15,
        daysToExpiry: 20,
        unitCostEgpCents: 3_500,
        plannedBuyQty: 60,
        protectedService: false,
      },
      {
        skuId: "SKU-OIL-SUNFLOWER",
        onHandQty: 200,
        avgDailyUsage: 10,
        daysToExpiry: null,
        unitCostEgpCents: 8_000,
        plannedBuyQty: 50,
        protectedService: false,
      },
    ],
  };
}
