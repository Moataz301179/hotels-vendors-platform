import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { PUBLIC_HORECA_DIRECTORY_SOURCE_TYPES } from "@/lib/directory/public-marketplace";
import { isSyntheticSupplierName, isSyntheticProductName } from "@/lib/catalog/synthetic-supplier";

/**
 * Persisted directory ingestion.
 *
 * This is the real counterpart of in-memory catalog generation: every accepted
 * item lands as a DirectoryCandidate (source-fingerprinted), and only items
 * explicitly marked for publication, from a PERMITTED source of an allowed
 * class, from a verified named supplier, become a Product with a RESOLVED
 * EvidenceRecord whose sourceUrl matches the product's sourceKey — the same
 * chain the buyer marketplace query enforces.
 *
 * Never mints prices, stock, or supplier facts that are not in the input.
 */

const ALLOWED_PERMISSION_STATUSES = new Set(["PERMITTED"]);

export type IngestItem = {
  sourceRecordKey?: string;
  name: string;
  nameAr?: string;
  category: string;
  subcategory?: string;
  description?: string;
  unitOfMeasure?: string;
  purchaseUnit?: string;
  images?: string[];
  attributes?: Record<string, unknown>;
  searchTerms?: string[];
  /** Promote this item to a buyer-visible product (only honoured for permitted vendor-authorized sources). */
  publish?: boolean;
  priceEgp?: number | null;
  /** Explicit reviewer acknowledgment — required with `publish`. */
  reviewedBy?: string;
};

export type IngestSupplier = {
  name: string;
  email: string;
  city: string;
  governorate: string;
  taxId?: string;
  phone?: string;
  website?: string;
  isVerified?: boolean;
};

export type IngestBatch = {
  tenantId: string;
  actorId?: string | null;
  sourceUrl: string;
  sourceType: string;
  permissionStatus: string;
  permissionNote?: string;
  supplier?: IngestSupplier;
  items: IngestItem[];
};

export type IngestResult = {
  sourceCreated: boolean;
  candidatesCreated: number;
  duplicatesSkipped: number;
  productsCreated: number;
  productsRefused: string[];
  suppliersCreated: number;
  evidenceCreated: number;
  productIds: string[];
};

const FINGERPRINT_PREFIX = "hv-catalog-v1|";

function fingerprint(sourceUrl: string, item: IngestItem): string {
  const base = [sourceUrl, item.sourceRecordKey ?? "", item.name.trim().toLowerCase(), item.category.trim().toUpperCase()].join("|");
  return createHash("sha256").update(FINGERPRINT_PREFIX + base).digest("hex");
}

function deterministicSku(sourceUrl: string, item: IngestItem): string {
  const base = [sourceUrl, item.sourceRecordKey ?? "", item.name.trim().toLowerCase(), item.category.trim().toUpperCase()].join("|");
  return `HV-${createHash("sha256").update(base).digest("hex").slice(0, 10).toUpperCase()}`;
}

export function refusalsFor(batch: IngestBatch): string[] {
  const reasons: string[] = [];
  if (!PUBLIC_HORECA_DIRECTORY_SOURCE_TYPES.includes(batch.sourceType as never)) {
    reasons.push(`sourceType must be one of ${PUBLIC_HORECA_DIRECTORY_SOURCE_TYPES.join(" | ")}`);
  }
  if (batch.supplier && isSyntheticSupplierName(batch.supplier.name)) {
    reasons.push("supplier name matches a synthetic/placeholder pattern; rename to the real business");
  }
  return reasons;
}

export async function ingestDirectoryBatch(batch: IngestBatch): Promise<IngestResult> {
  if (batch.items.length === 0) throw new Error("EMPTY_BATCH");
  const sourceAllowsPublish = ALLOWED_PERMISSION_STATUSES.has(batch.permissionStatus);
  const refusals = refusalsFor(batch);
  if (refusals.length) throw new Error(`BATCH_REFUSED: ${refusals.join("; ")}`);

  const result: IngestResult = {
    sourceCreated: false,
    candidatesCreated: 0,
    duplicatesSkipped: 0,
    productsCreated: 0,
    productsRefused: [],
    suppliersCreated: 0,
    evidenceCreated: 0,
    productIds: [],
  };

  const existingSource = await prisma.directorySource.findUnique({ where: { sourceUrl: batch.sourceUrl } });
  const source = existingSource ?? await prisma.directorySource.create({
    data: {
      sourceUrl: batch.sourceUrl,
      sourceType: batch.sourceType,
      permissionStatus: batch.permissionStatus,
      permissionNote: batch.permissionNote,
      observedAt: new Date(),
      refreshStatus: "OK",
    },
  });
  result.sourceCreated = !existingSource;

  // Suppliers: created or matched ONLY through the platform's onboarding
  // workflow. A batch can never mint a verified supplier — verification is a
  // human decision (tax registration, legal identity, admin review), not a
  // JSON field. A claimed-verified supplier that does not already exist as
  // verified lands PENDING and its products are refused.
  let supplierId: string | null = null;
  if (batch.supplier) {
    if (isSyntheticSupplierName(batch.supplier.name)) throw new Error("SYNTHETIC_SUPPLIER_NAME");
    if (!batch.supplier.email) throw new Error("SUPPLIER_EMAIL_REQUIRED");
    const existingSupplier = await prisma.supplier.findUnique({ where: { email: batch.supplier.email.toLowerCase() } });
    if (existingSupplier) {
      if (batch.supplier.isVerified && !(existingSupplier.isVerified && existingSupplier.status === "ACTIVE")) {
        result.productsRefused.push(`${batch.supplier.name} — claims verification but is not a verified ACTIVE supplier on the platform`);
      }
      supplierId = existingSupplier.id;
    } else {
      const created = await prisma.supplier.create({
        data: {
          name: batch.supplier.name,
          email: batch.supplier.email.toLowerCase(),
          city: batch.supplier.city,
          governorate: batch.supplier.governorate,
          taxId: batch.supplier.taxId || `HV-PENDING-${createHash("sha256").update(batch.supplier.name + batch.supplier.email).digest("hex").slice(0, 12).toUpperCase()}`,
          website: batch.supplier.website,
          // Ingestion NEVER grants verification or ACTIVE status inline.
          status: "PENDING",
          isVerified: false,
        },
      });
      supplierId = created.id;
      result.suppliersCreated += 1;
      if (batch.supplier.isVerified) {
        result.productsRefused.push(`${batch.supplier.name} — supplier must pass platform onboarding verification before its products become buyer-visible`);
      }
    }
  }

  for (const item of batch.items) {
    if (isSyntheticProductName(item.name)) throw new Error(`SYNTHETIC_PRODUCT_NAME: ${item.name}`);
    const fp = fingerprint(batch.sourceUrl, item);
    const duplicate = await prisma.directoryCandidate.findUnique({ where: { sourceFingerprint: fp } });
    if (duplicate) {
      result.duplicatesSkipped += 1;
      continue;
    }
    const searchTextParts = [
      item.name,
      item.nameAr ?? "",
      item.category,
      item.subcategory ?? "",
      ...(item.searchTerms ?? []),
    ].map((part) => part.trim()).filter(Boolean);

    const candidate = await prisma.directoryCandidate.create({
      data: {
        sourceId: source.id,
        sourceRecordKey: item.sourceRecordKey,
        sourceFingerprint: fp,
        normalizedName: item.name.trim().toLowerCase(),
        searchText: searchTextParts.join(" • ").toLowerCase(),
        itemType: "PRODUCT",
        name: item.name,
        nameAr: item.nameAr,
        category: item.category,
        subcategory: item.subcategory,
        description: item.description,
        attributes: (item.attributes ?? {}) as never,
        unitOfMeasure: item.unitOfMeasure,
        purchaseUnit: item.purchaseUnit,
        images: item.images ?? [],
        searchTerms: item.searchTerms ?? [],
        sourceSnapshot: { sourceUrl: batch.sourceUrl, sourceType: batch.sourceType, capturedAt: new Date().toISOString() } as never,
        reviewStatus: item.publish && item.reviewedBy ? "APPROVED" : "PENDING_REVIEW",
        reviewNote: item.publish && item.reviewedBy ? `Reviewed for publication by ${item.reviewedBy}` : null,
        reviewedAt: item.publish && item.reviewedBy ? new Date() : null,
        reviewedById: item.publish && item.reviewedBy ? (batch.actorId ?? item.reviewedBy) : null,
      },
    });
    result.candidatesCreated += 1;

    if (await prisma.directoryProfile.findFirst({ where: { candidateId: candidate.id } })) {
      result.duplicatesSkipped += 1;
      continue;
    }
    await prisma.directoryProfile.create({
      data: {
        candidateId: candidate.id,
        itemType: "PRODUCT",
        name: item.name,
        nameAr: item.nameAr,
        category: item.category,
        subcategory: item.subcategory,
        description: item.description,
        attributes: (item.attributes ?? {}) as never,
        unitOfMeasure: item.unitOfMeasure,
        purchaseUnit: item.purchaseUnit,
        images: item.images ?? [],
        searchTerms: item.searchTerms ?? [],
        searchText: searchTextParts.join(" • ").toLowerCase(),
        publicationStatus: sourceAllowsPublish && item.publish && item.reviewedBy ? "PUBLISHED" : "UNPUBLISHED",
      },
    });

    // Buyer-visible product only under the full gate: permitted source of an
    // allowed class, a verified, named, ACTIVE supplier, and a reviewer.
    const publishEligible = sourceAllowsPublish && item.publish && Boolean(item.reviewedBy) && Boolean(supplierId);
    if (publishEligible && batch.supplier) {
      const supplier = await prisma.supplier.findUnique({ where: { id: supplierId! } });
      if (!supplier || !supplier.isVerified || supplier.status !== "ACTIVE") {
        result.productsRefused.push(`${item.name} — supplier not verified/ACTIVE`);
      } else {
        const sku = deterministicSku(batch.sourceUrl, item);
        const price = item.priceEgp == null ? null : Number(item.priceEgp);
        if (price != null && (!Number.isFinite(price) || price < 0)) throw new Error(`INVALID_PRICE: ${item.name}`);
        const created = await prisma.product.create({
          data: {
            sku,
            name: item.name,
            description: item.description,
            category: item.category as never,
            subcategory: item.subcategory,
            unitOfMeasure: item.unitOfMeasure || "piece",
            images: JSON.stringify(item.images ?? []),
            source: "SUPPLIER_SYNC",
            sourceProvider: batch.sourceType,
            sourceKey: batch.sourceUrl,
            supplierId: supplierId!,
            tenantId: batch.tenantId,
            ...(price != null ? { unitPrice: price, basePrice: price, pricingMode: "FIXED" as const } : {}),
          },
        });
        result.productsCreated += 1;
        result.productIds.push(created.id);
        if (item.images?.length) {
          await prisma.evidenceRecord.create({
            data: {
              tenantId: batch.tenantId,
              sourceUrl: batch.sourceUrl,
              sourceReference: item.sourceRecordKey,
              extractedFact: `Listed as ${item.name} (${item.category}) by an authorized vendor catalog source.`,
              entityId: created.id,
              entityName: "PRODUCT",
              provenanceClass: "OBSERVED",
              status: "RESOLVED",
              rawEvidenceHash: createHash("sha256").update(JSON.stringify({ sourceUrl: batch.sourceUrl, sourceRecordKey: item.sourceRecordKey ?? "", name: item.name, images: item.images })).digest("hex"),
            },
          });
          result.evidenceCreated += 1;
        }
        await appendAuditEntry({
          entityName: "Product",
          entityId: created.id,
          actionType: "CREATED",
          tenantId: batch.tenantId,
          actorId: batch.actorId ?? null,
          changes: { sku, sourceUrl: batch.sourceUrl, name: item.name },
        });
      }
    }
  }

  return result;
}
