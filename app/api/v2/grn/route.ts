import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { validateReceipt } from "@/lib/logistics/grn-acceptance";
import {
  buildGrnFingerprintForCanonicalRequest,
  evaluateGrnStoredReplay,
  grnReplayInclude,
  isGrnIdempotencyUniqueViolation,
  publicGrnReplay,
  type GrnCanonicalFingerprintRequest,
  type GrnReplayRecord,
} from "@/lib/logistics/grn-idempotency";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";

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

function grnConflictResponse(error: string) {
  return NextResponse.json({ error }, { status: 409 });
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
  if (
    !body || typeof body !== "object" || typeof body.orderId !== "string" || !Array.isArray(body.lines)
  ) {
    return NextResponse.json({ error: "Order ID and receipt lines are required." }, { status: 400 });
  }
  // Identifiers are used exactly as supplied — no trimming.
  const orderId = body.orderId;
  const evidenceUrls = receiptEvidenceUrls(body.evidenceUrls);
  if (!evidenceUrls) return NextResponse.json({ error: "Receipt evidence must contain up to eight secure HTTPS URLs." }, { status: 400 });
  const evidenceFileIds = receiptEvidenceFileIds(body.evidenceFileIds);
  if (!evidenceFileIds) return NextResponse.json({ error: "RECEIPT_EVIDENCE_FILE_INVALID" }, { status: 400 });
  const idempotencyKey = req.headers.get("x-idempotency-key")?.trim() || null;
  if (idempotencyKey && !receiptIdempotencyKey.test(idempotencyKey)) {
    return NextResponse.json({ error: "RECEIPT_IDEMPOTENCY_KEY_INVALID" }, { status: 400 });
  }
  // Original contract: a *supplied* shipmentId must be a non-empty string.
  // An empty string is an error, not absence; null is supplied and invalid too.
  if (body.shipmentId !== undefined && (typeof body.shipmentId !== "string" || body.shipmentId.length === 0)) {
    return NextResponse.json({ error: "shipmentId must be a non-empty string when provided." }, { status: 400 });
  }
  // Raw request lines go to validateReceipt (unknown object properties are
  // ignored there) and to fingerprint derivation. Only fingerprint derivation
  // maps values to their persisted form; acceptance and storage stay verbatim.
  const canonicalRequest: GrnCanonicalFingerprintRequest = {
    orderId,
    shipmentId: typeof body.shipmentId === "string" ? body.shipmentId : null,
    lines: body.lines,
    evidenceUrls,
    evidenceFileIds,
  };

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Serialize receipts for this order so simultaneous requests cannot over-receive.
      // pg_advisory_xact_lock returns void; execute it as a command rather
      // than asking Prisma to deserialize a result row.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${orderId}, 0))`;
      const order = await tx.order.findFirst({
        where: { id: orderId, tenantId: actor.tenantId, deletedAt: null },
        include: { items: { where: { deletedAt: null }, select: { id: true, productId: true, quantity: true, receivedQuantity: true } } },
      });
      if (!order) return { error: "ORDER_NOT_FOUND", status: 404 as const };

      const findExisting = () => {
        if (!idempotencyKey) return Promise.resolve(null);
        return tx.goodsReceiptNote.findFirst({
          where: { tenantId: actor.tenantId, idempotencyKey, deletedAt: null },
          include: grnReplayInclude,
        });
      };
      // Replay is checked before the order-status/remaining-quantity gates and
      // uses the receipt's stored line snapshot (see evaluateGrnStoredReplay),
      // never the live order lines. Exact retries therefore still replay after
      // a final delivery or a later order edit.
      if (idempotencyKey) {
        const existing = await findExisting();
        if (existing) {
          const replay = evaluateGrnStoredReplay(existing as unknown as GrnReplayRecord, canonicalRequest);
          if (replay.type === "replay") return { grn: replay.grn, orderStatus: replay.orderStatus, idempotent: true as const };
          return { error: replay.error, status: replay.status };
        }
      }

      if (!order.paymentGuaranteed || !["IN_TRANSIT", "PARTIALLY_DELIVERED"].includes(order.status)) {
        return { error: "ORDER_NOT_RECEIVABLE", status: 409 as const };
      }
      let shipmentId: string | null = null;
      if (canonicalRequest.shipmentId) {
        const shipment = await tx.shipment.findFirst({
          where: {
            id: canonicalRequest.shipmentId,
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
        shipmentId = canonicalRequest.shipmentId;
      }

      const priorRows = await tx.grnLineItem.findMany({
        where: { grn: { orderId: order.id, deletedAt: null } },
        select: { orderItemId: true, acceptedQuantity: true },
      });
      const prior: Record<string, number> = {};
      for (const row of priorRows) prior[row.orderItemId] = (prior[row.orderItemId] || 0) + row.acceptedQuantity;
      for (const item of order.items) prior[item.id] = Math.max(prior[item.id] || 0, item.receivedQuantity || 0);

      const checked = validateReceipt(order.items, prior, body.lines);
      if (!checked.ok) return { error: checked.error, status: 400 as const };

      // Derive the fingerprint from the values the validator accepted and the
      // storage below persists (the helper applies the original `|| null` and
      // `new Date()` mapping plus the validator's rejectionReason trim).
      const built = buildGrnFingerprintForCanonicalRequest({ ...canonicalRequest, shipmentId }, order.items);
      if (!built.ok) return { error: built.error, status: 400 as const };
      const requestFingerprint = built.fingerprint;
      if (idempotencyKey) {
        const existing = await findExisting();
        if (existing) {
          const replay = evaluateGrnStoredReplay(existing as unknown as GrnReplayRecord, canonicalRequest);
          if (replay.type === "replay") return { grn: replay.grn, orderStatus: replay.orderStatus, idempotent: true as const };
          return { error: replay.error, status: replay.status };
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
          requestFingerprint,
          lineItems: { create: checked.lines.map((line) => ({
            orderItemId: line.orderItemId,
            productId: line.productId,
            orderedQuantity: line.orderedQuantity,
            receivedQuantity: line.receivedQuantity,
            acceptedQuantity: line.acceptedQuantity,
            rejectedQuantity: line.rejectedQuantity,
            rejectionReason: line.rejectionReason || null,
            batchNumber: line.batchNumber || null,
            expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
            conditionNotes: line.conditionNotes || null,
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
        where: { id: order.id, status: order.status, deletedAt: null },
        data: { status: checked.orderStatus },
      });
      if (changed.count !== 1) throw new Error("ORDER_CHANGED");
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
      return { grn, orderStatus: checked.orderStatus };
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({
      grn: publicGrnReplay(result.grn),
      orderStatus: result.orderStatus,
      idempotent: "idempotent" in result && result.idempotent === true,
    }, { status: "idempotent" in result && result.idempotent ? 200 : 201 });
  } catch (error) {
    if (idempotencyKey && isGrnIdempotencyUniqueViolation(error)) {
      const existing = await prisma.goodsReceiptNote.findFirst({
        where: { tenantId: actor.tenantId, idempotencyKey, deletedAt: null },
        include: grnReplayInclude,
      });
      if (existing) {
        // Recompute from the persisted receipt snapshot, not from live order
        // lines or a fingerprint captured earlier in the transaction.
        const replay = evaluateGrnStoredReplay(existing as unknown as GrnReplayRecord, canonicalRequest);
        if (replay.type === "replay") {
          return NextResponse.json({
            grn: publicGrnReplay(replay.grn),
            orderStatus: replay.orderStatus,
            idempotent: true,
          });
        }
        return grnConflictResponse(replay.error);
      }
    }
    return NextResponse.json({ error: "RECEIPT_COULD_NOT_BE_RECORDED" }, { status: 500 });
  }
}
