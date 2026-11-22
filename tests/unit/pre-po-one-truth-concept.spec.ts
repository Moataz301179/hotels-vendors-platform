/**
 * Concept verification for Pre-PO one-truth solver.
 * Proves: same freeze → same hash; profile changes decisions; budget hard gate;
 * auditor replay; no LLM on decision path (import graph).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  auditReplay,
  freezeSignalBundle,
  sha256Hex,
  solvePrePo,
  SOLVER_SEMVER,
  type SignalBundle,
  type TenantDecisionProfile,
} from "@/lib/pre-po/one-truth";

const baseProfile = (): TenantDecisionProfile => ({
  profileVersion: "v1-coastal-full-store",
  storageModel: "FULL",
  portfolioTopology: "SINGLE",
  weightOccupancy: 0.3,
  weightExpiryWaste: 0.3,
  weightBudget: 0.2,
  weightCash: 0.2,
  serviceProtectionFloorDays: 3,
  budgetRemainingEgpCents: 500_000_00, // 500,000 EGP in cents
  cashTight: false,
});

const beachheadBundle = (): SignalBundle => ({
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
});

test("SOLVER_SEMVER is pinned for concept proof", () => {
  expect(SOLVER_SEMVER).toBe("0.1.0-concept");
});

test("one-truth: identical profile+bundle → identical artifactHash across N runs", () => {
  const profile = baseProfile();
  const bundle = beachheadBundle();
  const hashes = Array.from({ length: 25 }, () => solvePrePo(profile, bundle).artifactHash);
  expect(new Set(hashes).size).toBe(1);
});

test("freeze hash is stable regardless of sku insertion order", () => {
  const a = beachheadBundle();
  const b = beachheadBundle();
  b.skus = [...b.skus].reverse();
  expect(freezeSignalBundle(a).signalBundleHash).toBe(freezeSignalBundle(b).signalBundleHash);
});

test("auditor replay VERIFIED on same freeze", () => {
  const profile = baseProfile();
  const bundle = beachheadBundle();
  const first = solvePrePo(profile, bundle);
  const { verdict, recomputed } = auditReplay(profile, bundle, first);
  expect(verdict).toBe("VERIFIED");
  expect(recomputed.artifactHash).toBe(first.artifactHash);
});

test("auditor REJECTED when profile changes", () => {
  const profile = baseProfile();
  const bundle = beachheadBundle();
  const first = solvePrePo(profile, bundle);
  const other = { ...profile, profileVersion: "v2-no-storage", storageModel: "NONE" as const };
  const { verdict } = auditReplay(other, bundle, first);
  expect(verdict).toBe("REJECTED");
});

test("client tailoring: NONE storage vs FULL storage changes decisions (same engine)", () => {
  const bundle = beachheadBundle();
  const full = solvePrePo(baseProfile(), bundle);
  const none = solvePrePo(
    { ...baseProfile(), profileVersion: "v1-no-storage", storageModel: "NONE" },
    bundle,
  );
  expect(full.artifactHash).not.toBe(none.artifactHash);
  const fullChicken = full.decisions.find((d) => d.skuId === "SKU-CHICKEN-IQF")!;
  const noneChicken = none.decisions.find((d) => d.skuId === "SKU-CHICKEN-IQF")!;
  expect(noneChicken.recommendedBuyQty).toBeLessThanOrEqual(fullChicken.recommendedBuyQty);
});

test("budget hard gate: tiny envelope blocks spend beyond remaining", () => {
  const bundle = beachheadBundle();
  const tight = solvePrePo(
    {
      ...baseProfile(),
      profileVersion: "v1-budget-tight",
      budgetRemainingEgpCents: 50_000, // 500 EGP
    },
    bundle,
  );
  expect(tight.totalRecommendedSpendEgpCents).toBeLessThanOrEqual(50_000);
  expect(tight.constraints.budget).toBe("PASS");
});

test("cash tight + adequate cover → DEFER on non-protected when cash weight present", () => {
  const bundle = beachheadBundle();
  // Oil has high cover; cash tight should defer it.
  const art = solvePrePo(
    {
      ...baseProfile(),
      profileVersion: "v1-cash-tight",
      cashTight: true,
      weightCash: 0.5,
      weightOccupancy: 0.2,
      weightExpiryWaste: 0.2,
      weightBudget: 0.1,
    },
    bundle,
  );
  const oil = art.decisions.find((d) => d.skuId === "SKU-OIL-SUNFLOWER")!;
  expect(oil.action).toBe("DEFER");
  expect(oil.recommendedBuyQty).toBe(0);
});

test("low occupancy cut reduces planned buys vs high occupancy (same profile)", () => {
  const profile = baseProfile();
  const high = beachheadBundle();
  high.occupancyPct7d = 90;
  high.occupancyPct28d = 88;
  const low = beachheadBundle();
  low.occupancyPct7d = 30;
  low.occupancyPct28d = 28;
  const highArt = solvePrePo(profile, high);
  const lowArt = solvePrePo(profile, low);
  expect(lowArt.totalRecommendedSpendEgpCents).toBeLessThanOrEqual(
    highArt.totalRecommendedSpendEgpCents,
  );
  expect(highArt.artifactHash).not.toBe(lowArt.artifactHash);
});

test("decision path module must not import LLM/AI SDKs", () => {
  const solveSrc = readFileSync(
    resolve(process.cwd(), "lib/pre-po/one-truth/solve.ts"),
    "utf8",
  );
  const indexSrc = readFileSync(
    resolve(process.cwd(), "lib/pre-po/one-truth/index.ts"),
    "utf8",
  );
  const banned = ["ollama", "openai", "anthropic", "@ai-sdk", "from \"ai\"", "from 'ai'"];
  for (const b of banned) {
    expect(solveSrc.toLowerCase().includes(b.toLowerCase())).toBe(false);
    expect(indexSrc.toLowerCase().includes(b.toLowerCase())).toBe(false);
  }
});

test("sha256 of identical canonical payloads matches", () => {
  expect(sha256Hex({ a: 1, b: [2, 3] })).toBe(sha256Hex({ b: [2, 3], a: 1 }));
});
