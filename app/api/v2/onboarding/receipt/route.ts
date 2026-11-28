import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOnboardingActor } from "@/lib/v2-auth";

export async function GET() {
  const u = await getOnboardingActor();
  if (!u) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const progress = await prisma.onboardingProgress.findUnique({ where: { userId: u.id } });
  const receipt = progress?.authorityReceiptId
    ? await prisma.authorityReceipt.findFirst({ where: { id: progress.authorityReceiptId, tenantId: u.tenantId, userId: u.id } })
    : await prisma.authorityReceipt.findFirst({ where: { tenantId: u.tenantId, userId: u.id }, orderBy: { signedAt: "desc" } });
  return NextResponse.json({ receipt, progress });
}
