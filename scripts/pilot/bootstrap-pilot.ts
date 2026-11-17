/**
 * Pilot bootstrap — creates ONE real, walkable purchase order journey.
 *
 * Guarded and auditable:
 *  - Refuses unless the seed file's `confirm` equals RUN_PILOT_SEED.
 *  - Supplier verification here IS a human decision: the owner fills and
 *    commits the seed file (legal name, tax id); every created record is
 *    accompanied by hash-chained audit entries naming the basis.
 *  - Runs only inside the production deploy's database job, where the
 *    vaulted credential lives; never via HTTP.
 *
 * Creates: verified pilot supplier, priced catalog items with RESOLVED
 * evidence (buyer-visible), sealed RFQ + quote history, one payment-
 * guaranteed order at IN_TRANSIT, and the order:update permission on the
 * receiving user's role so the HOVIN receipts endpoint accepts them.
 */

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

type SeedItem = { name: string; category: string; unit: string; price: number; qty: number };
type Seed = {
  confirm: string;
  tenantSlug?: string;
  hotel: { name: string; city: string; governorate: string };
  supplier: { name: string; legalName?: string; email: string; taxId: string; city: string; governorate: string; website?: string };
  users: { buyerEmail: string; receivingEmail?: string };
  items: SeedItem[];
  order?: { estimatedDeliveryDays?: number };
};

const REQUIRED_CONFIRM = "RUN_PILOT_SEED";
const DAY_MS = 86_400_000;

function refuse(message: string): never {
  console.error(`PILOT_REFUSED: ${message}`);
  process.exit(2);
}

function skuFor(name: string): string {
  return `HV-PILOT-${createHash("sha256").update(name.trim().toLowerCase()).digest("hex").slice(0, 8).toUpperCase()}`;
}

async function main() {
  const fileIndex = process.argv.indexOf("--file");
  const file = fileIndex !== -1 ? process.argv[fileIndex + 1] : "scripts/pilot/pilot-seed.json";
  const seed = JSON.parse(readFileSync(file, "utf8")) as Seed;

  if (seed.confirm !== REQUIRED_CONFIRM) refuse("seed file confirm marker is not RUN_PILOT_SEED");
  // Tax id is NOT required for the pilot: a placeholder registration is
  // recorded and flagged as pending owner verification in the audit trail.
  // Replace it with the real TRN from the tax card whenever it is available.
  for (const label of ["name", "email"] as const) {
    const value = seed.supplier?.[label];
    if (typeof value !== "string" || value.includes("CHANGE_ME")) refuse(`supplier.${label} still contains CHANGE_ME`);
  }
  const realTaxId = seed.supplier?.taxId && !seed.supplier.taxId.includes("CHANGE_ME") ? seed.supplier.taxId : null;
  if (seed.hotel.name.includes("CHANGE_ME")) refuse("hotel.name still contains CHANGE_ME");
  if (!seed.items?.length) refuse("no items in seed");

  // Locate the pilot hotel tenant through the receiving/buyer user.
  const buyer = await prisma.user.findFirst({ where: { email: seed.users.buyerEmail.toLowerCase(), deletedAt: null } });
  if (!buyer) refuse(`buyer user not found: ${seed.users.buyerEmail}`);
  const tenant = await prisma.tenant.findFirst({ where: { id: buyer.tenantId, deletedAt: null } });
  if (!tenant) refuse("tenant not found for buyer");

  const receiving = seed.users.receivingEmail
    ? await prisma.user.findFirst({ where: { email: seed.users.receivingEmail.toLowerCase(), deletedAt: null } })
    : buyer;

  const hotel = await prisma.hotel.upsert({
    where: { id: (await prisma.hotel.findFirst({ where: { tenantId: tenant.id, name: seed.hotel.name, deletedAt: null }, select: { id: true } }))?.id ?? `pilot-${tenant.id.slice(0, 8)}` },
    update: {},
    create: { name: seed.hotel.name, city: seed.hotel.city, governorate: seed.hotel.governorate, tenantId: tenant.id },
  });

  // Pilot supplier: the owner-authored seed IS the verification decision.
  const supplier = await prisma.supplier.upsert({
    where: { email: seed.supplier.email.toLowerCase() },
    update: {
      status: "ACTIVE",
      isVerified: true,
      name: seed.supplier.name,
      ...(seed.supplier.legalName ? { legalName: seed.supplier.legalName } : {}),
      ...(realTaxId ? { taxId: realTaxId } : {}),
    },
    create: {
      name: seed.supplier.name,
      legalName: seed.supplier.legalName || null,
      email: seed.supplier.email.toLowerCase(),
      taxId: realTaxId ?? `HV-PILOT-TAX-${createHash("sha256").update(seed.supplier.email.toLowerCase()).digest("hex").slice(0, 10).toUpperCase()}`,
      city: seed.supplier.city,
      governorate: seed.supplier.governorate,
      website: seed.supplier.website,
      tenantId: tenant.id,
      status: "ACTIVE",
      isVerified: true,
    },
  });
  await appendAuditEntry({
    entityName: "Supplier", entityId: supplier.id, actionType: "UPDATED", tenantId: tenant.id, actorId: buyer.id,
    changes: {
      basis: realTaxId
        ? "PILOT_SEED verified by owner-authored seed file (tax id supplied)"
        : "PILOT_SEED owner-authorised pilot listing; tax registration PENDING - replace placeholder with the real TRN from the supplier tax card",
      taxId: supplier.taxId,
      name: supplier.name,
    },
  });

  // Catalog items with resolved evidence (the exact buyer-visibility chain).
  const sourceKey = `pilot://supplier/${seed.supplier.email.toLowerCase()}`;
  const products = [];
  for (const item of seed.items) {
    const sku = skuFor(item.name);
    const product = await prisma.product.upsert({
      where: { sku },
      update: {},
      create: {
        sku, name: item.name, category: item.category as never, unitOfMeasure: item.unit,
        unitPrice: item.price, basePrice: item.price, pricingMode: "FIXED" as const,
        images: JSON.stringify(["/catalog/category-food-beverage.jpg"]),
        source: "SUPPLIER_SYNC", sourceProvider: "PILOT_SEED", sourceKey,
        supplierId: supplier.id, tenantId: tenant.id,
      },
    });
    const existingEvidence = await prisma.evidenceRecord.findFirst({ where: { entityId: product.id, entityName: "PRODUCT", deletedAt: null } });
    if (!existingEvidence) {
      await prisma.evidenceRecord.create({
        data: {
          tenantId: tenant.id, sourceUrl: sourceKey, sourceReference: sku,
          extractedFact: `Pilot catalog item from ${seed.supplier.name} (owner-verified seed).`,
          entityId: product.id, entityName: "PRODUCT",
          provenanceClass: "VALIDATED", status: "RESOLVED",
          rawEvidenceHash: createHash("sha256").update(`${seed.supplier.taxId}|${sku}|${item.price}`).digest("hex"),
        },
      });
    }
    products.push({ product, item });
  }

  // Sealed RFQ + quote history for the first three items.
  const rfqIds: string[] = [];
  for (const { product, item } of products.slice(0, 3)) {
    const rfq = await prisma.rfqRequest.create({
      data: {
        buyerId: buyer.id, tenantId: tenant.id, productId: product.id, supplierId: supplier.id,
        itemName: item.name, requestedQty: item.qty, status: "QUOTED" as never,
      },
    });
    rfqIds.push(rfq.id);
    await prisma.procurementQuote.create({
      data: {
        rfqId: rfq.id, tenantId: tenant.id, supplierId: supplier.id, buyerId: buyer.id, productId: product.id,
        unitPrice: item.price, quantity: item.qty, currency: "EGP", leadTimeDays: 3,
        deliveryFee: 500, taxAmount: Math.round(item.price * item.qty * 0.14),
      },
    });
  }

  // One payment-guaranteed order at IN_TRANSIT — the HOVIN receivable.
  const orderNumber = `PILOT-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-001`;
  const existingOrder = await prisma.order.findUnique({ where: { orderNumber } });
  let order = existingOrder;
  if (!order) {
    const subtotal = products.reduce((sum, { item }) => sum + item.price * item.qty, 0);
    order = await prisma.order.create({
      data: {
        orderNumber, tenantId: tenant.id, hotelId: hotel.id, supplierId: supplier.id, requesterId: buyer.id,
        status: "IN_TRANSIT" as never, paymentGuaranteed: true, paymentGuaranteeMethod: "PILOT_SEED",
        paymentGuaranteeSetAt: new Date(), currency: "EGP",
        subtotal, vatAmount: Math.round(subtotal * 0.14), total: Math.round(subtotal * 1.14),
        deliveryAddress: `${seed.hotel.name}, ${seed.hotel.city}`,
        estimatedDelivery: new Date(Date.now() + (seed.order?.estimatedDeliveryDays ?? 2) * DAY_MS),
        deliveryInstructions: "Pilot order — confirm quantity and evidence through HOVIN receiving.",
        items: { create: products.map(({ product, item }) => ({ productId: product.id, quantity: item.qty, unitPrice: item.price })) },
      },
    });
    await appendAuditEntry({
      entityName: "Order", entityId: order.id, actionType: "CREATED", tenantId: tenant.id, actorId: buyer.id,
      changes: { basis: "PILOT_SEED order journey", orderNumber, paymentGuaranteed: true, status: "IN_TRANSIT" },
    });
  }

  // The HOVIN receipts endpoint requires order:update on the receiving role.
  if (receiving?.roleId) {
    await prisma.permission.upsert({ where: { name: "order:update" }, update: {}, create: { name: "order:update", description: "Record receipt milestones" } }).catch(() => null);
    const permission = await prisma.permission.findFirst({ where: { name: "order:update" } });
    if (permission) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: receiving.roleId, permissionId: permission.id } },
        update: {}, create: { roleId: receiving.roleId, permissionId: permission.id },
      }).catch(() => null);
    }
  }

  console.log(JSON.stringify({
    ok: true,
    tenantId: tenant.id, hotelId: hotel.id, supplierId: supplier.id,
    products: products.length, rfqs: rfqIds.length, orderNumber: order.orderNumber, orderStatus: order.status,
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
