import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { Prisma } from "@prisma/client";

/**
 * Supplier-reported ETA acceptance.
 *
 * The ETA e-seal belongs to the party that issues the invoice, so the supplier
 * is the only actor that can obtain an accepted document. HOVIN does not sign
 * and does not submit on the supplier's behalf: it records what the supplier
 * obtained, checks the shape of it, keeps the provenance with the invoice, and
 * writes an audit entry. Nothing here invents a UUID, a status or a signature.
 *
 * The record is deliberately labelled SUPPLIER_REPORTED wherever it is shown.
 * Shape checks are not cryptographic verification of the signature.
 */

const UUID_SHAPE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const BASE64_SHAPE = /^[A-Za-z0-9+/=\s]+$/;
const DUPLICATE_UUID_MESSAGE = "That ETA identifier is already recorded on another invoice. Each invoice needs the identifier the ETA returned for its own document.";

export async function POST(request: Request, ctx: { params: Promise<{ invoiceId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["SUPPLIER", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "ISSUER_ROLE_REQUIRED" }, { status: 403 });
  }

  const { invoiceId } = await ctx.params;
  const body = await request.json().catch(() => null);
  const etaUuid = typeof body?.etaUuid === "string" ? body.etaUuid.trim() : "";
  const digitalSignature = typeof body?.digitalSignature === "string" ? body.digitalSignature.trim() : "";
  const acceptedAt = body?.acceptedAt ? new Date(String(body.acceptedAt)) : new Date();
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";

  if (!UUID_SHAPE.test(etaUuid)) {
    return NextResponse.json({ error: "The ETA identifier must be the UUID the ETA returned for this document." }, { status: 400 });
  }
  if (digitalSignature.length < 100 || !BASE64_SHAPE.test(digitalSignature)) {
    return NextResponse.json({ error: "The CAdES-BES signature must be the base64 value from the signed document." }, { status: 400 });
  }
  if (Number.isNaN(acceptedAt.getTime())) {
    return NextResponse.json({ error: "The acceptance time must be a date." }, { status: 400 });
  }

  const invoice = await prisma.invoice.findFirst({
    where: actor.platformRole === "ADMIN"
      ? { id: invoiceId, deletedAt: null }
      : { id: invoiceId, deletedAt: null, supplier: { id: actor.supplierId ?? "", tenantId: actor.tenantId } },
    select: { id: true, tenantId: true, etaStatus: true, etaUuid: true, orderId: true, invoiceNumber: true, status: true },
  });
  if (!invoice) return NextResponse.json({ error: "Invoice not found for this issuer." }, { status: 404 });
  if (invoice.etaStatus === "ACCEPTED" && invoice.etaUuid) {
    return NextResponse.json({ error: "An ETA acceptance is already recorded for this invoice.", etaUuid: invoice.etaUuid }, { status: 409 });
  }

  const provenance = {
    source: "SUPPLIER_REPORTED",
    recordedById: actor.id,
    recordedByRole: actor.platformRole,
    acceptedAt: acceptedAt.toISOString(),
    note,
  };

  const duplicateUuid = await prisma.invoice.findFirst({
    where: { etaUuid, deletedAt: null, NOT: { id: invoice.id } },
    select: { invoiceNumber: true },
  });
  if (duplicateUuid) {
    return NextResponse.json({ error: DUPLICATE_UUID_MESSAGE, etaUuid, heldByInvoiceNumber: duplicateUuid.invoiceNumber }, { status: 409 });
  }

  try {
  const saved = await prisma.$transaction(async (tx) => {
    const updated = await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        etaUuid,
        etaStatus: "ACCEPTED",
        digitalSignature,
        status: invoice.status === "DRAFT" ? "ISSUED" : invoice.status,
        submissionLog: JSON.stringify(provenance),
      },
    });
    const auditLogId = await appendAuditEntry({
      entityName: "INVOICE",
      entityId: invoice.id,
      actionType: "SUBMITTED",
      tenantId: invoice.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { invoiceNumber: invoice.invoiceNumber, orderId: invoice.orderId, etaUuid, acceptedAt: provenance.acceptedAt, source: provenance.source, note },
    }, tx);
    return { updated, auditLogId };
  });

  return NextResponse.json({
    invoice: {
      id: saved.updated.id,
      invoiceNumber: saved.updated.invoiceNumber,
      status: saved.updated.status,
      etaStatus: saved.updated.etaStatus,
      etaUuid: saved.updated.etaUuid,
    },
    provenance,
    auditLogId: saved.auditLogId,
  }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: DUPLICATE_UUID_MESSAGE, etaUuid }, { status: 409 });
    }
    throw error;
  }
}
