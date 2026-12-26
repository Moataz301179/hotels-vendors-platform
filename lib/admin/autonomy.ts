import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";

/**
 * Autonomy policy for the administrator desk.
 *
 * The platform is designed to run without an operating team: the machine
 * decides, records why, and escalates only what falls outside the policy. The
 * administrator is not supposed to type review notes for every listing — the
 * exception is what reaches a person.
 *
 * This module is deliberately deterministic. Every rule below reads stored
 * evidence and returns the same decision for the same record, so a decision
 * can be replayed and audited later. There is no model call and no silent
 * write: `assessAutonomy` is a pure read, and `applyAutonomy` is the only
 * function that mutates anything, one record at a time, with an audit entry.
 *
 * Thresholds are explicit and live here so they can be argued with. Widening
 * them is a business decision, not a code detail.
 */
export const AUTONOMY_POLICY = {
  /** A return may be credited without a human only under this amount. */
  autoReturnCreditLimitEgp: 2500,
  /** …and only for this many units or fewer. */
  autoReturnMaxUnits: 5,
  /** A listing may be published without a human only when every check passes. */
  catalogRequiresVerifiedSupplier: true,
  catalogRequiresImage: true,
  catalogRequiresSourceOnSupplierDomain: true,
} as const;

export type AutonomyDecision =
  | { action: "PUBLISH"; reasons: string[] }
  | { action: "APPROVE_RETURN"; reasons: string[] }
  | { action: "ESCALATE"; reasons: string[] };

export type AutonomyCandidate = {
  entity: "PRODUCT" | "RETURN";
  id: string;
  label: string;
  supplier: string | null;
  image: string | null;
  createdAt: string;
  detail: string;
  decision: AutonomyDecision;
};

function hostOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function imageUrls(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return raw.startsWith("http") ? [raw] : [];
  }
}

/**
 * A listing is publishable without a human when the supplier is eligible, the
 * product carries an image, and its source page sits on the supplier's own
 * recorded domain. Anything less is an exception, not a guess.
 */
export async function assessCatalogPublication(product: {
  id: string;
  name: string;
  sku: string;
  images: string | null;
  sourceKey: string | null;
  tenantId: string;
  createdAt: Date;
  supplier: { name: string; website: string | null; isVerified: boolean; status: string } | null;
}): Promise<AutonomyCandidate> {
  const reasons: string[] = [];
  const supplier = product.supplier;
  const images = imageUrls(product.images);
  const sourceHost = hostOf(product.sourceKey);
  const supplierHost = hostOf(supplier?.website);

  if (!supplier) reasons.push("No supplier record is attached.");
  else {
    if (AUTONOMY_POLICY.catalogRequiresVerifiedSupplier) {
      if (!supplier.isVerified) reasons.push("Supplier is not verified.");
      if (supplier.status !== "ACTIVE") reasons.push(`Supplier status is ${supplier.status.toLowerCase()}.`);
    }
    if (AUTONOMY_POLICY.catalogRequiresImage && images.length === 0) reasons.push("No product image is recorded.");
    if (AUTONOMY_POLICY.catalogRequiresSourceOnSupplierDomain) {
      if (!sourceHost) reasons.push("No source page is recorded.");
      else if (!supplierHost) reasons.push("Supplier website is not recorded, so the source cannot be tied to them.");
      else if (sourceHost !== supplierHost) reasons.push(`Source page is on ${sourceHost}, not the supplier's ${supplierHost}.`);
    }
  }

  // A missing supplier, an unverified supplier or a missing image is a task
  // for the supplier, not a reason to destroy their submission. The engine
  // escalates; it never rejects a record a person has not seen.
  if (reasons.length === 0) {
    // Duplicate guard: publishing a second copy of the same SKU would create
    // two listings for one product, which the catalogue must never hold.
    const duplicate = await prisma.product.count({
      where: { tenantId: product.tenantId, sku: product.sku, status: "ACTIVE", deletedAt: null, id: { not: product.id } },
    });
    if (duplicate > 0) {
      return {
        entity: "PRODUCT",
        id: product.id,
        label: product.name,
        supplier: supplier?.name ?? null,
        image: images[0] ?? null,
        createdAt: product.createdAt.toISOString(),
        detail: product.sku,
        decision: { action: "ESCALATE", reasons: ["An active listing with this SKU already exists."] },
      };
    }
    return {
      entity: "PRODUCT",
      id: product.id,
      label: product.name,
      supplier: supplier?.name ?? null,
      image: images[0] ?? null,
      createdAt: product.createdAt.toISOString(),
      detail: product.sku,
      decision: {
        action: "PUBLISH",
        reasons: [
          "Supplier verified and active.",
          "Product image recorded.",
          "Source page sits on the supplier's recorded domain.",
          "No duplicate SKU is active.",
        ],
      },
    };
  }

  return {
    entity: "PRODUCT",
    id: product.id,
    label: product.name,
    supplier: supplier?.name ?? null,
    image: images[0] ?? null,
    createdAt: product.createdAt.toISOString(),
    detail: product.sku,
    decision: { action: "ESCALATE", reasons },
  };
}

/** A small return on a delivered order is credited automatically; anything larger is a human decision. */
export function assessReturn(row: {
  id: string;
  orderNumber: string | null;
  reason: string;
  requestedQty: number;
  amount: number;
  orderStatus: string | null;
  createdAt: Date;
}): AutonomyCandidate {
  const reasons: string[] = [];
  if (row.orderStatus !== "DELIVERED") reasons.push(`Order is ${row.orderStatus ? row.orderStatus.toLowerCase().replaceAll("_", " ") : "not delivered"}.`);
  if (row.requestedQty > AUTONOMY_POLICY.autoReturnMaxUnits) {
    reasons.push(`${row.requestedQty} units exceeds the ${AUTONOMY_POLICY.autoReturnMaxUnits}-unit automatic limit.`);
  }
  if (row.amount > AUTONOMY_POLICY.autoReturnCreditLimitEgp) {
    reasons.push(`${row.amount} EGP exceeds the ${AUTONOMY_POLICY.autoReturnCreditLimitEgp} EGP automatic limit.`);
  }
  return {
    entity: "RETURN",
    id: row.id,
    label: row.orderNumber ?? row.id.slice(-8).toUpperCase(),
    supplier: null,
    image: null,
    createdAt: row.createdAt.toISOString(),
    detail: row.reason.replaceAll("_", " ").toLowerCase(),
    decision:
      reasons.length === 0
        ? {
            action: "APPROVE_RETURN",
            reasons: [
              "Order was delivered.",
              `Within ${AUTONOMY_POLICY.autoReturnMaxUnits} units and ${AUTONOMY_POLICY.autoReturnCreditLimitEgp} EGP.`,
            ],
          }
        : { action: "ESCALATE", reasons },
  };
}

/** Dry read: what the machine would do right now, and why. Mutates nothing. */
export async function assessAutonomy(adminTenantId: string) {
  const tenants = await managedHotelTenants(adminTenantId);
  if (!tenants) return null;
  const tenantIds = tenants.map((tenant) => tenant.id);

  const [products, returns] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null, source: "MANUAL", sourceProvider: "SUPPLIER_SUBMISSION", status: "INACTIVE" },
      select: {
        id: true, name: true, sku: true, images: true, sourceKey: true, tenantId: true, createdAt: true,
        supplier: { select: { name: true, website: true, isVerified: true, status: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
    prisma.returnRequest.findMany({
      where: { tenantId: { in: tenantIds }, status: "REQUESTED" },
      select: { id: true, requestedQty: true, amount: true, reason: true, createdAt: true, Order: { select: { orderNumber: true, status: true } } },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
  ]);

  const catalog = await Promise.all(products.map(assessCatalogPublication));
  const returnCandidates = returns.map((row) =>
    assessReturn({
      id: row.id,
      orderNumber: row.Order?.orderNumber ?? null,
      reason: row.reason,
      requestedQty: row.requestedQty,
      amount: Number(row.amount),
      orderStatus: row.Order?.status ?? null,
      createdAt: row.createdAt,
    }),
  );

  const all = [...catalog, ...returnCandidates];
  return {
    policy: AUTONOMY_POLICY,
    candidates: all,
    totals: {
      automatic: all.filter((item) => item.decision.action !== "ESCALATE").length,
      exceptions: all.filter((item) => item.decision.action === "ESCALATE").length,
      published: all.filter((item) => item.decision.action === "PUBLISH").length,
      credited: all.filter((item) => item.decision.action === "APPROVE_RETURN").length,
    },
  };
}

/**
 * Applies only the decisions the policy allows, one record at a time, each with
 * an audit entry naming the rule that fired. Escalations are untouched.
 */
export async function applyAutonomy(adminTenantId: string, actorId: string, actorRole: string) {
  const assessment = await assessAutonomy(adminTenantId);
  if (!assessment) return null;

  const applied: Array<{ id: string; action: string; label: string }> = [];
  const failures: Array<{ id: string; error: string }> = [];

  for (const candidate of assessment.candidates) {
    if (candidate.decision.action === "ESCALATE") continue;
    try {
      if (candidate.entity === "PRODUCT" && candidate.decision.action === "PUBLISH") {
        const product = await prisma.product.findUnique({ where: { id: candidate.id }, select: { tenantId: true, status: true } });
        if (!product || product.status !== "INACTIVE") continue;
        await prisma.$transaction([
          prisma.product.update({ where: { id: candidate.id }, data: { status: "ACTIVE" } }),
          prisma.auditLog.create({
            data: {
              id: randomUUID(),
              entityId: candidate.id,
              entityName: "PRODUCT",
              actionType: "AUTO_APPROVE",
              actorId,
              actorRole,
              tenantId: product.tenantId,
              changes: { policy: "catalog-publication", reasons: candidate.decision.reasons },
            },
          }),
        ]);
        applied.push({ id: candidate.id, action: "PUBLISH", label: candidate.label });
      }

      if (candidate.entity === "RETURN" && candidate.decision.action === "APPROVE_RETURN") {
        const row = await prisma.returnRequest.findUnique({
          where: { id: candidate.id },
          select: { tenantId: true, status: true, requestedQty: true },
        });
        if (!row || row.status !== "REQUESTED") continue;
        await prisma.$transaction([
          prisma.returnRequest.update({
            where: { id: candidate.id },
            data: { status: "APPROVED", approvedQty: row.requestedQty, resolvedAt: new Date() },
          }),
          prisma.auditLog.create({
            data: {
              id: randomUUID(),
              entityId: candidate.id,
              entityName: "RETURN_REQUEST",
              actionType: "AUTO_APPROVE",
              actorId,
              actorRole,
              tenantId: row.tenantId,
              changes: { policy: "return-credit", reasons: candidate.decision.reasons },
            },
          }),
        ]);
        applied.push({ id: candidate.id, action: "APPROVE_RETURN", label: candidate.label });
      }
    } catch (error) {
      failures.push({ id: candidate.id, error: error instanceof Error ? error.message : "Unknown failure" });
    }
  }

  return { applied, failures, remaining: assessment.totals.exceptions };
}
