import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";

/**
 * List documents for the authenticated tenant (optionally filtered by entity).
 * GET /api/v2/documents?entityType=&entityId=
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const entityType = searchParams.get("entityType");
  const entityId = searchParams.get("entityId");
  const category = searchParams.get("category");

  const where: Record<string, unknown> = { tenantId: actor.tenantId, deletedAt: null };
  if (entityType) where.entityType = entityType;
  if (entityId) where.entityId = entityId;
  if (category) where.category = category;

  const documents = await prisma.document.findMany({
    where,
    select: {
      id: true,
      fileName: true,
      fileUrl: true,
      fileType: true,
      fileSize: true,
      entityType: true,
      entityId: true,
      category: true,
      uploadedBy: true,
      createdAt: true,
      uuid: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ documents, count: documents.length });
}

/**
 * Register a document reference (file already uploaded/stored externally).
 * POST /api/v2/documents
 */
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const { fileName, fileUrl, fileType, fileSize, entityType, entityId, category } = body;
  if (!fileName || !fileUrl || !entityType || !entityId) {
    return NextResponse.json({ error: "MISSING_FIELDS: fileName, fileUrl, entityType, entityId required" }, { status: 400 });
  }

  const doc = await prisma.document.create({
    data: {
      tenantId: actor.tenantId,
      fileName: String(fileName),
      fileUrl: String(fileUrl),
      fileType: String(fileType || "OTHER"),
      fileSize: Number(fileSize) || 0,
      entityType: String(entityType),
      entityId: String(entityId),
      category: String(category || "OTHER") as any,
      uploadedBy: actor.id,
    },
    select: { id: true, fileName: true, fileUrl: true, fileType: true, category: true, createdAt: true },
  });

  return NextResponse.json(doc, { status: 201 });
}