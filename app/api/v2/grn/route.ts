import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { validateReceipt, type ReceiptLineInput } from "@/lib/logistics/grn-acceptance";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { postReceiptJournal } from "@/lib/accounting/posting";
import { orderStatusWriteGuard } from "@/lib/orders/order-state-service";

const receivingRoles = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK"];

function receiptEvidenceUrls(value: unknown) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 8) return null;
  const urls = [...new Set(value)];
  if (!urls.every((url) => {
    if (typeof url !== "string" || url.length > 2000) return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  })) return null;
  return urls as string[];
}

function receiptEvidenceFileIds(value: unknown) {
  if (value === undefined || value === null) return [] as string[];
  if (!Array.isArray(value) || value.length > 8) return null;
  const ids = [...new Set(value)];
  if (!ids.every((id) => typeof id === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(id))) return null;
  return ids as string[];
}

const receiptIdempotencyKey = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,191}$/;

function sameFeeSnapshot(existing: { feeBase: unknown; appliedRate: unknown; feeAmount: unknown }, order: { feeBase: unknown; appliedFeeRate: unknown; feeAmount: unknown }) {
  return existing.feeBase != null && existing.appliedRate != null && existing.feeAmount != null &&
    order.feeBase != null && order.appliedFeeRate != null && order.feeAmount != null &&
    Number(existing.feeBase) === Number(order.feeBase) &&
    Number(existing.appliedRate) === Number(order.appliedFeeRate) &&
    Number(existing.feeAmount) === Number(order.feeAmount);
}

function publicGrn<T extends { supplierId?: string; order?: unknown }>(grn: T) {
  const copy = { ...grn } as Record<string, unknown>;
  delete copy.supplierId;
  delete copy.order;
  return copy;
}

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole) || (actor.platformRole !== "ADMIN" && !receivingRoles.includes(actor.role))) {
    return NextResponse.json({ error: "RECEIVING_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:update");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "RECEIPT_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const body = await req.json().catch(() => null);
  if (typeof body?.orderId !== "string" || !Array.isArray(body?.lines)) {
    return NextResponse.json({ error: "Order ID and receipt lines are required." }, { status: 400 });
  }
  const evidenceUrls = receiptEvidenceUrls(body.evidenceUrls);
  if (!evidenceUrls) return NextResponse.json({ error: "Receipt evidence must contain up to eight secure HTTPS URLs." }, { status: 400 });
  const evidenceFileIds = receiptEvidenceFileIds(body.evidenceFileIds);
  if (!evidenceFileIds) return NextResponse.json({ error: "RECEIPT_EVIDENCE_FILE_INVALID" }, { status: 400 });
  const mobileDeliveryEvidence = req.headers.get("x-hovin-client") === "mobile";
  if (mobileDeliveryEvidence && (body.receivedLatitude == null || body.receivedLongitude == null || !body.receivedLocationAt)) {
    return NextResponse.json({ error: "DELIVERY_LOCATION_REQUIRED" }, { status: 400 });
  }
  const finiteHeaderNumbers = ["ambientTemperatureC", "receivedLatitude", "receivedLongitude", "receivedLocationAccuracyM"];
  for (const key of finiteHeaderNumbers) {
    if (body[key] !== undefined && body[key] !== null && (typeof body[key] !== "number" || !Number.isFinite(body[key]))) {
      return NextResponse.json({ error: "RECEIPT_HEADER_EVIDENCE_INVALID", detail: `${key} must be a finite numeric value or null.` }, { status: 400 });
    }
  }
  if (body.receivedLocationAt !== undefined && body.receivedLocationAt !== null && (typeof body.receivedLocationAt !== "string" || !Number.isFinite(Date.parse(body.receivedLocationAt)))) {
    return NextResponse.json({ error: "RECEIPT_HEADER_EVIDENCE_INVALID", detail: "receivedLocationAt must be a valid timestamp or null." }, { status: 400 });
  }
  const idempotencyKey = req.headers.get("x-idempotency-key")?.trim() || null;
  if (idempotencyKey && !receiptIdempotencyKey.test(idempotencyKey)) {
    return NextResponse.json({ error: "RECEIPT_IDEMPOTENCY_KEY_INVALID" }, { status: 400 });
  }
  if (body.shipmentId !== undefined && (typeof body.shipmentId !== "string" || body.shipmentId.length === 0)) {
    return NextResponse.json({ error: "shipmentId must be a non-empty string when provided." }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Serialize receipts for this order so simultaneous requests cannot over-receive.
      // pg_advisory_xact_lock returns void; execute it as a command rather
      // than asking Prisma to deserialize a result row.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${body.orderId}, 0))`;
      const order = await tx.order.findFirst({
        where: { id: body.orderId, tenantId: actor.tenantId, deletedAt: null },
        include: { items: { where: { deletedAt: null }, select: { id: true, productId: true, quantity: true, receivedQuantity: true, product: { select: { temperatureReq: true } } } } },
      });
      if (!order) return { error: "ORDER_NOT_FOUND", status: 404 as const };
      if (idempotencyKey) {
        const existing = await tx.goodsReceiptNote.findFirst({
          where: { tenantId: actor.tenantId, idempotencyKey, deletedAt: null },
          include: { order: { select: { status: true } } },
        });
        if (existing) return { grn: existing, orderStatus: existing.order.status, idempotent: true as const };
      }
      if (!order.paymentGuaranteed || !["IN_TRANSIT", "PARTIALLY_DELIVERED"].includes(order.status)) {
        return { error: "ORDER_NOT_RECEIVABLE", status: 409 as const };
      }
      let shipmentId: string | null = null;
      if (body.shipmentId) {
        const shipment = await tx.shipment.findFirst({
          where: {
            id: body.shipmentId,
            deletedAt: null,
            status: "DELIVERED",
            orderIds: { has: order.id },
            // The assignment must already be DELIVERED: the carrier flips it in the
            // same transaction that marks the shipment DELIVERED. Requiring it here
            // closes the gap if that coupling is ever relaxed, so a GRN can never be
            // recorded against a shipment whose carrier assignment is still open.
            assignment: { hotelTenantId: order.tenantId, orderId: order.id, status: "DELIVERED", deletedAt: null },
          },
          select: { id: true },
        });
        if (!shipment) return { error: "DELIVERED_SHIPMENT_REQUIRED", status: 409 as const };
        shipmentId = shipment.id;
      }

      const priorRows = await tx.grnLineItem.findMany({
        where: { grn: { orderId: order.id, deletedAt: null } },
        select: { orderItemId: true, acceptedQuantity: true },
      });
      const prior: Record<string, number> = {};
      for (const row of priorRows) prior[row.orderItemId] = (prior[row.orderItemId] || 0) + row.acceptedQuantity;
      for (const item of order.items) prior[item.id] = Math.max(prior[item.id] || 0, item.receivedQuantity || 0);

      const checked = validateReceipt(order.items.map((item) => ({ ...item, temperatureReq: item.product.temperatureReq })), prior, body.lines as ReceiptLineInput[]);
      if (!checked.ok) return { error: checked.error, status: 400 as const };

      if (checked.orderStatus === "DELIVERED") {
        const existingFee = await tx.supplierFeeInvoice.findFirst({
          where: { orderId: order.id },
          select: { id: true, feeNumber: true, feeBase: true, appliedRate: true, feeAmount: true },
        });
        if (existingFee) {
          if (!sameFeeSnapshot(existingFee, order)) return { error: "ORDER_FEE_SNAPSHOT_MISMATCH", status: 409 as const };
        } else if (order.feeBase == null || order.appliedFeeRate == null || order.feeAmount == null) {
          return { error: "ORDER_FEE_SNAPSHOT_INCOMPLETE", status: 409 as const };
        }
      }

      // A final receipt changes the commercial order to DELIVERED.  That
      // boundary must never be crossed on a self-declared or sandbox ETA value.
      // ETA acceptance and a real signature are both persisted evidence gates.
      if (checked.orderStatus === "DELIVERED") {
        const etaClearance = await tx.invoice.findFirst({
          where: {
            orderId: order.id,
            tenantId: order.tenantId,
            deletedAt: null,
            etaStatus: "ACCEPTED",
            etaUuid: { not: null },
            digitalSignature: { not: null },
          },
          select: { id: true },
        });
        if (!etaClearance) return { error: "ETA_CLEARANCE_REQUIRED_BEFORE_DELIVERY", status: 409 as const };
      }

      // Missing, deleted, or other-tenant files must fail before the receipt is inserted.
      // A later return would commit the goods receipt without its evidence.
      const evidenceFiles = evidenceFileIds.length
        ? await tx.receiptEvidenceFile.findMany({
            where: { id: { in: evidenceFileIds }, tenantId: actor.tenantId, deletedAt: null },
            select: { id: true, sha256: true },
          })
        : [];
      if (evidenceFiles.length !== evidenceFileIds.length) return { error: "RECEIPT_EVIDENCE_NOT_FOUND", status: 404 as const };

      const now = new Date();
      const grn = await tx.goodsReceiptNote.create({
        data: {
          grnNumber: `GRN-${now.getTime().toString(36).toUpperCase()}-${randomUUID().slice(0, 8).toUpperCase()}`,
          status: checked.grnStatus,
          orderId: order.id,
          hotelId: order.hotelId,
          supplierId: order.supplierId,
          tenantId: order.tenantId,
          receivedById: actor.id,
          receivedAt: now,
          inspectedAt: now,
          acceptedAt: checked.grnStatus === "REJECTED" ? null : now,
          shipmentId,
          idempotencyKey,
          ambientTemperatureC: body.ambientTemperatureC ?? null,
          receivedLatitude: body.receivedLatitude ?? null,
          receivedLongitude: body.receivedLongitude ?? null,
          receivedLocationAccuracyM: body.receivedLocationAccuracyM ?? null,
          receivedLocationAt: body.receivedLocationAt ? new Date(body.receivedLocationAt) : null,
          lineItems: { create: checked.lines.map((line) => ({
            orderItemId: line.orderItemId,
            productId: line.productId,
            orderedQuantity: line.orderedQuantity,
            receivedQuantity: line.receivedQuantity,
            acceptedQuantity: line.acceptedQuantity,
            rejectedQuantity: line.rejectedQuantity,
            rejectionReason: line.rejectionReason,
            batchNumber: line.batchNumber || null,
            expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
            conditionNotes: line.conditionNotes || null,
            temperatureC: line.temperatureC != null && Number.isFinite(Number(line.temperatureC)) ? Number(line.temperatureC) : null,
          })) },
        },
        include: { lineItems: true },
      });
      const evidence = await Promise.all(evidenceUrls.map((sourceUrl) => tx.evidenceRecord.create({
        data: {
          tenantId: order.tenantId,
          entityId: grn.id,
          entityName: "GOODS_RECEIPT_NOTE",
          sourceUrl,
          sourceReference: "receipt-evidence",
          rawEvidenceHash: createHash("sha256").update(JSON.stringify({ grnId: grn.id, sourceUrl })).digest("hex"),
          extractedFact: JSON.stringify({ grnNumber: grn.grnNumber, kind: "RECEIPT_EVIDENCE" }),
          provenanceClass: "USER_PROVIDED",
          status: "EXTRACTED",
        },
      })));
      const fileEvidence = await Promise.all(evidenceFiles.map((file) => tx.evidenceRecord.create({
        data: {
          tenantId: order.tenantId,
          entityId: grn.id,
          entityName: "GOODS_RECEIPT_NOTE",
          sourceReference: `receipt-evidence-file:${file.id}`,
          rawEvidenceHash: file.sha256,
          extractedFact: JSON.stringify({ grnNumber: grn.grnNumber, kind: "RECEIPT_EVIDENCE_FILE", exifStripped: true }),
          provenanceClass: "USER_PROVIDED",
          status: "EXTRACTED",
        },
      })));
      evidence.push(...fileEvidence);

      for (const line of checked.lines) {
        const cumulativeAccepted = (prior[line.orderItemId] || 0) + line.acceptedQuantity;
        await tx.orderItem.update({ where: { id: line.orderItemId }, data: { receivedQuantity: cumulativeAccepted } });
      }
      const changed = await tx.order.updateMany({
        where: { id: order.id, ...(orderStatusWriteGuard(order.status, checked.orderStatus, order.paymentGuaranteed) as Record<string, unknown>) },
        data: { status: checked.orderStatus },
      });
      if (changed.count !== 1) throw new Error("ORDER_CHANGED");
      let feeDocument: { id: string; feeNumber: string; feeBase: unknown; appliedRate: unknown; feeAmount: unknown } | null = null;
      if (checked.orderStatus === 'DELIVERED') {
        const existingFee = await tx.supplierFeeInvoice.findFirst({ where: { orderId: order.id }, select: { id: true, feeNumber: true, feeBase: true, appliedRate: true, feeAmount: true } });
        if (existingFee) {
          if (!sameFeeSnapshot(existingFee, order)) throw new Error("ORDER_FEE_SNAPSHOT_MISMATCH");
          feeDocument = existingFee;
        } else {
          if (order.feeBase == null || order.appliedFeeRate == null || order.feeAmount == null) {
            throw new Error("ORDER_FEE_SNAPSHOT_INCOMPLETE");
          }
          try {
            feeDocument = await tx.supplierFeeInvoice.create({ data: {
              feeNumber: `HVF-${randomUUID().slice(0, 12).toUpperCase()}`,
              orderId: order.id,
              supplierId: order.supplierId,
              tenantId: order.tenantId,
              currency: order.currency,
              feeBase: order.feeBase,
              appliedRate: order.appliedFeeRate,
              feeAmount: order.feeAmount,
            }, select: { id: true, feeNumber: true, feeBase: true, appliedRate: true, feeAmount: true } });
            await appendAuditEntry({ entityName: 'INVOICE', entityId: feeDocument.id, actionType: 'CREATED', tenantId: order.tenantId,
              actorId: actor.id, actorRole: actor.platformRole, changes: { event: 'SUPPLIER_FEE_DOCUMENT_ISSUED_FROM_ORDER_SNAPSHOT',
                orderId: order.id, deliveryGrnId: grn.id, feeBase: String(order.feeBase), appliedRate: String(order.appliedFeeRate), feeAmount: String(order.feeAmount) } }, tx);
          } catch (createError) {
            if (typeof createError === "object" && createError !== null && "code" in createError && (createError as { code: string }).code === "P2002") {
              const raced = await tx.supplierFeeInvoice.findFirstOrThrow({ where: { orderId: order.id }, select: { id: true, feeNumber: true, feeBase: true, appliedRate: true, feeAmount: true } });
              if (!sameFeeSnapshot(raced, order)) throw new Error("ORDER_FEE_SNAPSHOT_MISMATCH");
              feeDocument = raced;
            } else {
              throw createError;
            }
          }
        }
      }
      const grnAuditLogId=await appendAuditEntry({
        entityName: "GOODS_RECEIPT_NOTE",
        entityId: grn.id,
        actionType: "CREATED",
        tenantId: order.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: {
          orderId: order.id,
          grnNumber: grn.grnNumber,
          grnStatus: grn.status,
          lineItemCount: grn.lineItems.length,
          evidenceRecordIds: evidence.map((record) => record.id),
        },
      }, tx);
      await appendAuditEntry({
        entityName: "ORDER",
        entityId: order.id,
        actionType: "STATUS_CHANGED",
        tenantId: order.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { from: order.status, to: checked.orderStatus, grnId: grn.id, grnNumber: grn.grnNumber, grnStatus: grn.status, evidenceRecordIds: evidence.map((record) => record.id) },
      }, tx);
      await appendNetworkTransactionEvent(tx, {
        tenantId: order.tenantId, orderId: order.id, sourceEntityName: 'GOODS_RECEIPT_NOTE', sourceEntityId: grn.id,
        eventType: 'CREATED', actorId: actor.id, actorRole: actor.platformRole,
        verificationMethod: 'CONTROLLED_RECEIPT',
        payload: { grnNumber: grn.grnNumber, grnStatus: grn.status, orderStatus: checked.orderStatus, lineItemCount: grn.lineItems.length, evidenceRecordIds: evidence.map((record) => record.id) },
        auditLogId: grnAuditLogId,
      });
      return { grn, orderStatus: checked.orderStatus, feeDocumentId: feeDocument?.id ?? null };
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    // Accounting: post the inventory debit + GR/IR credit for every accepted
    // unit. A posting failure is logged, never rolled back and never blocks the
    // commercial receipt (the GRN is the commercial record; the journal is the
    // accounting record). Idempotent via JournalEntry.sourceId.
    const grnLines = await prisma.grnLineItem.findMany({
      where: { grnId: result.grn.id },
      select: { acceptedQuantity: true },
    });
    const acceptedValue = grnLines.reduce((sum: number, line: { acceptedQuantity: unknown }) => sum + Number(line.acceptedQuantity ?? 0), 0);
    let journalEntryNumber: string | null = null;
    if (acceptedValue > 0) {
      try {
        const posted = await postReceiptJournal({ grnId: result.grn.id, tenantId: result.grn.tenantId, acceptedValue });
        journalEntryNumber = posted.entryId;
      } catch (postingError) {
        console.error("[grn] accounting posting failed (commercial receipt unaffected):", postingError);
      }
    }
    return NextResponse.json({
      grn: publicGrn(result.grn),
      orderStatus: result.orderStatus,
      journalEntryNumber,
      // Fee document details remain supplier-only and are never returned to a hotel caller.
      idempotent: "idempotent" in result && result.idempotent === true,
    }, { status: "idempotent" in result && result.idempotent ? 200 : 201 });
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String((error as { code: string }).code) : "";
    if (code === "P2002" && idempotencyKey) {
      const existing = await prisma.goodsReceiptNote.findFirst({
        where: { tenantId: actor.tenantId, idempotencyKey, deletedAt: null },
        include: { order: { select: { status: true } } },
      });
      if (existing) {
        return NextResponse.json({
          grn: publicGrn(existing),
          orderStatus: existing.order.status,
          idempotent: true,
        });
      }
    }
    return NextResponse.json({ error: "RECEIPT_COULD_NOT_BE_RECORDED" }, { status: 500 });
  }
}
