import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const invoiceId = searchParams.get("invoiceId");
  const where: any = { tenantId: actor.tenantId, deletedAt: null };
  if (invoiceId) where.invoiceId = invoiceId;
  const [matches, exceptions] = await Promise.all([
    prisma.invoiceMatch.findMany({ where, orderBy: { computedAt: "desc" }, take: 50 }),
    prisma.matchException.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return NextResponse.json({ matches, exceptions });
}
