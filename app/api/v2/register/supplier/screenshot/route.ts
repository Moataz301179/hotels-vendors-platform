import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOnboardingActor } from "@/lib/v2-auth";
import { readEvidence, removeEvidence, writeEvidence } from "@/lib/documents/evidence-store";

/**
 * Screenshot evidence for a funder referral.
 *
 * POST stores one image for the signed-in supplier's own readiness check and
 * registers it as a Document row for that check. Bytes live in the database
 * (FunderEvidenceFile), the way receipt evidence does, and are readable only
 * through the GET below, which is tenant-scoped.
 *
 * Accepted: PNG, JPEG, WebP. The declared content type must match the bytes.
 * Limit: 8 MB.
 */

const MAX_BYTES = 8 * 1024 * 1024;

const EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function sniffImage(bytes: Buffer): string | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length > 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

function fileUrlFor(documentId: string): string {
  return `/api/v2/register/supplier/screenshot?documentId=${encodeURIComponent(documentId)}`;
}

export async function POST(request: Request) {
  const actor = await getOnboardingActor();
  if (!actor || actor.platformRole !== "SUPPLIER") {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const readinessId = typeof form?.get("readinessId") === "string" ? String(form.get("readinessId")).trim() : "";

  if (!readinessId) return NextResponse.json({ error: "READINESS_ID_REQUIRED" }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ error: "EVIDENCE_FILE_REQUIRED" }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: "EVIDENCE_FILE_EMPTY" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "EVIDENCE_FILE_TOO_LARGE" }, { status: 413 });

  const check = await prisma.funderReadinessCheck.findFirst({
    where: { id: readinessId, tenantId: actor.tenantId, userId: actor.id, deletedAt: null },
    select: { id: true, status: true },
  });
  if (!check) return NextResponse.json({ error: "CHECK_NOT_FOUND" }, { status: 404 });
  // Evidence belongs to a handoff that already happened; it cannot be attached
  // to a checklist the member has not reached.
  if (check.status !== "HANDED_OFF" && check.status !== "MEMBER_CONFIRMED_APP") {
    return NextResponse.json({ error: "HANDOFF_REQUIRED_FIRST" }, { status: 409 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImage(bytes);
  if (!sniffed) return NextResponse.json({ error: "EVIDENCE_TYPE_INVALID" }, { status: 400 });
  const declared = (file.type || sniffed).toLowerCase();
  if (declared !== sniffed) return NextResponse.json({ error: "EVIDENCE_TYPE_MISMATCH" }, { status: 400 });

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const fileName = `credit-approval.${EXTENSION[sniffed]}`;

  // The image goes to the private evidence directory, then the rows point at
  // it. A failure after the document row exists removes it, so no orphan
  // document and no unreferenced file is left behind.
  let storagePath = "";
  try {
    storagePath = await writeEvidence(actor.tenantId, `evidence-${sha256.slice(0, 24)}-${Date.now()}`, EXTENSION[sniffed], bytes);
  } catch {
    return NextResponse.json({ error: "EVIDENCE_STORE_FAILED" }, { status: 500 });
  }

  const document = await prisma.document.create({
    data: {
      tenantId: actor.tenantId,
      fileName,
      // Replaced below with the authenticated read path for this document.
      fileUrl: "",
      fileType: sniffed,
      fileSize: bytes.length,
      entityType: "FUNDER_READINESS",
      entityId: check.id,
      category: "DISCLOSURE_DOC",
      uploadedBy: actor.id,
    },
    select: { id: true },
  });

  try {
    await prisma.document.update({
      where: { id: document.id },
      data: { fileUrl: fileUrlFor(document.id) },
    });
    await prisma.funderEvidenceFile.create({
      data: {
        tenantId: actor.tenantId,
        documentId: document.id,
        uploadedById: actor.id,
        sha256,
        contentType: sniffed,
        byteSize: bytes.length,
        storagePath,
      },
      select: { id: true },
    });
  } catch {
    await prisma.document.delete({ where: { id: document.id } }).catch(() => undefined);
    await removeEvidence(storagePath);
    return NextResponse.json({ error: "EVIDENCE_STORE_FAILED" }, { status: 500 });
  }

  return NextResponse.json(
    { documentId: document.id, fileName, contentType: sniffed, byteSize: bytes.length, sha256 },
    { status: 201 },
  );
}

/** Authenticated read of one stored screenshot. Tenant-scoped, never public. */
export async function GET(request: Request) {
  const actor = await getOnboardingActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const documentId = new URL(request.url).searchParams.get("documentId")?.trim() ?? "";
  if (!documentId) return NextResponse.json({ error: "DOCUMENT_ID_REQUIRED" }, { status: 400 });

  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      deletedAt: null,
      ...(actor.platformRole === "ADMIN" ? {} : { tenantId: actor.tenantId }),
    },
    select: { id: true, fileName: true },
  });
  if (!document) return NextResponse.json({ error: "DOCUMENT_NOT_FOUND" }, { status: 404 });

  const evidence = await prisma.funderEvidenceFile.findFirst({
    where: { documentId: document.id, deletedAt: null },
    select: { storagePath: true, contentType: true },
  });
  if (!evidence) return NextResponse.json({ error: "EVIDENCE_NOT_FOUND" }, { status: 404 });

  let bytes: Buffer;
  try {
    bytes = await readEvidence(evidence.storagePath);
  } catch {
    return NextResponse.json({ error: "EVIDENCE_NOT_FOUND" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "content-type": evidence.contentType,
      "content-disposition": `inline; filename="${document.fileName}"`,
      "cache-control": "private, no-store",
    },
  });
}
