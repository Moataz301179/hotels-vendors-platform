/**
 * Recommend-only concept endpoint for the Cost Control Plane one-truth solver.
 * Synthetic beachhead only — does not write orders or money.
 * Engine lives under lib/pre-po/one-truth (internal domain path); product name is Cost Control Plane.
 */
import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import {
  CONCEPT_BEACHHEAD_LABEL,
  conceptBeachheadBundle,
  conceptFullStoreProfile,
  conceptNoStorageProfile,
} from "@/lib/pre-po/one-truth/beachhead-fixture";
import { auditReplay, solvePrePo } from "@/lib/pre-po/one-truth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const url = new URL(request.url);
  const storage = url.searchParams.get("storage") === "NONE" ? "NONE" : "FULL";
  const profile =
    storage === "NONE" ? conceptNoStorageProfile() : conceptFullStoreProfile();
  const bundle = conceptBeachheadBundle();
  const artifact = solvePrePo(profile, bundle);
  const { verdict } = auditReplay(profile, bundle, artifact);

  return NextResponse.json({
    mode: "CONCEPT_PREVIEW",
    product: "Cost Control Plane",
    productClass: "primary_decision_saas",
    disclaimer: CONCEPT_BEACHHEAD_LABEL,
    evidenceGrade: "INFERENCE",
    moneyMoved: false,
    orderReleased: false,
    placement: {
      primary: "/cost-control",
      deep: "/cost-control",
      nav: "OpenCode shell redesign owns first-class workspace entry — do not treat as a Today feature",
      note: "Standalone product workspace. Not embedded on dashboard Today.",
    },
    profile: {
      profileVersion: profile.profileVersion,
      storageModel: profile.storageModel,
      portfolioTopology: profile.portfolioTopology,
      cashTight: profile.cashTight,
      budgetRemainingEgp: profile.budgetRemainingEgpCents / 100,
    },
    weekId: artifact.weekId,
    solverSemVer: artifact.solverSemVer,
    signalBundleHash: artifact.signalBundleHash,
    artifactHash: artifact.artifactHash,
    auditorVerdict: verdict,
    constraints: artifact.constraints,
    totalRecommendedSpendEgp: artifact.totalRecommendedSpendEgpCents / 100,
    decisions: artifact.decisions.map((d) => ({
      skuId: d.skuId,
      action: d.action,
      recommendedBuyQty: d.recommendedBuyQty,
      daysOfCoverBefore: d.daysOfCoverBefore,
      daysOfCoverAfter: d.daysOfCoverAfter,
      estimatedSpendEgp: d.estimatedSpendEgpCents / 100,
      reasons: d.reasons,
    })),
  });
}
