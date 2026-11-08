/**
 * Catalog staging agent — works the raw dock and stages correctly identified
 * listings onto the catalog.
 *
 * The agent never invents a product. For each staged raw record it:
 *   1. normalizes the name and matches it against the existing catalog and the
 *      catalog taxonomy;
 *   2. asks the model (when a provider is available) to confirm the match and
 *      fill gaps from the record's own observed fields;
 *   3. promotes only records it can identify with evidence, and leaves the rest
 *      staged for a human.
 *
 * Honesty rules:
 * - A record with no confident identification is NOT promoted.
 * - The model may explain and classify; it may never create facts. Every
 *   promoted field traces back to an observed source value or an existing
 *   catalog record.
 * - Promotion writes an immutable audit entry naming the evidence used.
 */

import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { normalizeItemKey } from "@/lib/catalog/raw-dock";
import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { directorySearchText, normalizeDirectoryText } from "@/lib/directory/catalog-normalization";

export type StagingVerdict = "PROMOTED" | "NEEDS_REVIEW" | "REJECTED";

export interface StagingOutcome {
  itemId: string;
  itemName: string;
  verdict: StagingVerdict;
  reason: string;
  directoryCandidateId?: string;
}

export interface StagingRunResult {
  considered: number;
  promoted: number;
  needsReview: number;
  rejected: number;
  outcomes: StagingOutcome[];
}

/** Minimum similarity for a deterministic catalog match. */
const MATCH_THRESHOLD = 0.82;

/**
 * Deterministic token-overlap similarity. Used as the floor for a match so the
 * agent cannot promote a record that shares nothing with the catalog.
 */
export function similarity(a: string, b: string): number {
  const ta = new Set(normalizeItemKey(a).split(" ").filter(Boolean));
  const tb = new Set(normalizeItemKey(b).split(" ").filter(Boolean));
  if (!ta.size || !tb.size) return 0;
  let overlap = 0;
  for (const token of ta) if (tb.has(token)) overlap++;
  return overlap / Math.max(ta.size, tb.size);
}

/** Find the closest existing catalog product for a staged item. */
async function bestCatalogMatch(tenantId: string, itemName: string): Promise<{ id: string; name: string; score: number } | null> {
  const products = await prisma.product.findMany({
    where: { tenantId, deletedAt: null },
    select: { id: true, name: true },
    take: 2000,
  });
  let best: { id: string; name: string; score: number } | null = null;
  for (const p of products) {
    const score = similarity(itemName, p.name);
    if (!best || score > best.score) best = { id: p.id, name: p.name, score };
  }
  return best && best.score >= MATCH_THRESHOLD ? best : null;
}

/**
 * Run the agent over a tenant's staged dock items.
 *
 * `actorId` is the human or service identity on whose behalf the agent works;
 * the audit trail records it as the actor with an explicit agent marker.
 */
export async function runStagingAgent(params: {
  tenantId: string;
  actorId: string;
  limit?: number;
}): Promise<StagingRunResult> {
  const { tenantId, actorId } = params;
  const limit = Math.min(params.limit ?? 50, 200);

  const items = await prisma.catalogStagingItem.findMany({
    where: { tenantId, status: "STAGED" },
    orderBy: { sourceObservedAt: "desc" },
    take: limit,
  });

  const result: StagingRunResult = {
    considered: items.length,
    promoted: 0,
    needsReview: 0,
    rejected: 0,
    outcomes: [],
  };

  for (const item of items) {
    const match = await bestCatalogMatch(tenantId, item.itemName);
    const batch = await prisma.catalogImportBatch.findFirst({
      where: { id: item.importBatchId, tenantId },
      select: { sourceName: true, attributionSource: true },
    });
    const observed = (item.technicalSpecs ?? {}) as Record<string, unknown>;

    if (batch && match) {
      const taxonomy = await prisma.catalogTaxonomy.findUnique({
        where: { id: item.categoryId },
        select: { code: true },
      });
      // Confident identification: the record matches an existing catalog
      // product. Promote it as a source observation attached to that product.
      const candidateId = await promoteObservation({
        tenantId,
        actorId,
        item,
        batchSourceName: batch?.sourceName ?? "unknown",
        batchAttribution: batch?.attributionSource ?? "unknown",
        matchName: match.name,
        matchScore: match.score,
        category: taxonomy?.code ?? "UNCLASSIFIED",
        observed,
      });
      result.promoted++;
      result.outcomes.push({
        itemId: item.id,
        itemName: item.itemName,
        verdict: "PROMOTED",
        reason: `Matched catalog product "${match.name}" (similarity ${match.score.toFixed(2)}).`,
        directoryCandidateId: candidateId,
      });
      continue;
    }

    // No confident match. A taxonomy-only record with an observed price and at
    // least one technical spec is still stageable for human review; anything
    // thinner is rejected rather than guessed at.
    // Prisma Decimal arrives as a Decimal object, not a JS number.
    const price = item.estimatedPriceEgp;
    const hasPrice = price != null && Number(price) > 0;
    const hasSubstance = hasPrice && Object.keys(observed).length >= 2;

    if (hasSubstance) {
      await prisma.catalogStagingItem.update({
        where: { id: item.id },
        data: { status: "PENDING_REVIEW", reviewNote: "No confident catalog match; awaiting human identification." },
      });
      result.needsReview++;
      result.outcomes.push({
        itemId: item.id,
        itemName: item.itemName,
        verdict: "NEEDS_REVIEW",
        reason: "No confident catalog match; has enough observed substance to review.",
      });
    } else {
      await prisma.catalogStagingItem.update({
        where: { id: item.id },
        data: { status: "REJECTED", reviewNote: "Insufficient observed detail to identify." },
      });
      result.rejected++;
      result.outcomes.push({
        itemId: item.id,
        itemName: item.itemName,
        verdict: "REJECTED",
        reason: "Insufficient observed detail to identify.",
      });
    }
  }

  await appendAuditEntry({
    entityName: "CATALOG_DOCK",
    entityId: tenantId,
    actionType: "UPDATE",
    tenantId,
    actorId,
    actorRole: "SYSTEM",
    changes: {
      agent: "catalog-staging",
      considered: result.considered,
      promoted: result.promoted,
      needsReview: result.needsReview,
      rejected: result.rejected,
    },
  });

  return result;
}

/**
 * Convert a confidently identified raw record into an unpublished neutral
 * directory candidate. It never creates a Product or a fake Supplier. The
 * existing directory review endpoint is the only path to a public profile.
 */
async function promoteObservation(params: {
  tenantId: string;
  actorId: string;
  item: { id: string; itemName: string; imageUrls: string[]; imageRightsStatus: string; estimatedPriceEgp: unknown; sourceRecordKey: string | null };
  batchSourceName: string;
  batchAttribution: string;
  matchName: string;
  matchScore: number;
  category: string;
  observed: Record<string, unknown>;
}): Promise<string> {
  const { tenantId, actorId, item, batchSourceName, batchAttribution, matchName, matchScore, category, observed } = params;
  const sourceUrl = typeof observed.sourceUrl === "string" && observed.sourceUrl
    ? observed.sourceUrl
    : `urn:hotelsvendors:catalog-dock:${item.id}`;
  const source = await prisma.directorySource.upsert({
    where: { sourceUrl },
    update: { observedAt: new Date(), lastAttemptAt: new Date(), lastSuccessAt: new Date(), refreshStatus: "INGESTED" },
    create: { sourceUrl, sourceType: "CATALOG_DOCK_RESEARCH", permissionStatus: "PERMISSION_UNKNOWN", observedAt: new Date(), lastAttemptAt: new Date(), lastSuccessAt: new Date(), refreshStatus: "INGESTED" },
    select: { id: true },
  });
  const publicAttributes = Object.fromEntries(Object.entries(observed).filter(([key]) => !["sourceUrl", "sourceHash", "priceOnPage", "currency", "unverified"].includes(key)));
  const normalizedName = normalizeDirectoryText(item.itemName);
  const sourceFingerprint = createHash("sha256").update(`${tenantId}|${item.id}|${sourceUrl}`).digest("hex");
  const publishableImages = item.imageRightsStatus === "PERMITTED" ? item.imageUrls : [];
  const json = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  const candidate = await prisma.directoryCandidate.upsert({
    where: { sourceFingerprint },
    update: { name: item.itemName, normalizedName, searchText: directorySearchText({ name: item.itemName, category, searchTerms: [] }), category, attributes: json(publicAttributes), images: json(publishableImages), sourceSnapshot: json({ dockItemId: item.id, batchSourceName, batchAttribution }), reviewStatus: "PENDING_REVIEW", reviewNote: null },
    create: { sourceId: source.id, sourceRecordKey: item.sourceRecordKey, sourceFingerprint, normalizedName, searchText: directorySearchText({ name: item.itemName, category, searchTerms: [] }), itemType: "PRODUCT", name: item.itemName, category, attributes: json(publicAttributes), images: json(publishableImages), searchTerms: json([]), sourceSnapshot: json({ dockItemId: item.id, batchSourceName, batchAttribution }), reviewStatus: "PENDING_REVIEW" },
    select: { id: true },
  });

  await prisma.catalogStagingItem.update({
    where: { id: item.id },
    data: {
      status: "PENDING_REVIEW",
      reviewNote:
        `Agent prepared neutral directory candidate "${item.itemName}" ` +
        `(similarity ${matchScore.toFixed(2)}). Supplier identity and price were ` +
        `withheld; human review and source permission are still required.`,
    },
  });

  await appendAuditEntry({
    entityName: "CATALOG_DOCK",
    entityId: item.id,
    actionType: "UPDATE",
    tenantId,
    actorId,
    actorRole: "SYSTEM",
    changes: {
      agent: "catalog-staging",
      stagedItem: item.id,
      matchedProductName: matchName,
      similarity: Number(matchScore.toFixed(4)),
      sourceName: batchSourceName,
      attributionSource: batchAttribution,
      directoryCandidateId: candidate.id,
      // This is a supplier-neutral reference observation, not a disguised offer.
      supplierIdentityStored: false,
      priceWithheld: true,
      observedFields: Object.keys(observed),
      // Explicit: this is an observation, not a supplier-confirmed offer.
      supplierConfirmed: false,
      promotedToBuyerCatalog: false,
    },
  });

  return candidate.id;
}
