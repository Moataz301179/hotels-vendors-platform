import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const notifications = await prisma.notification.findMany({
    where: { tenantId: actor.tenantId, userId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  }).catch(() => []);
  return NextResponse.json({ notifications });
}
