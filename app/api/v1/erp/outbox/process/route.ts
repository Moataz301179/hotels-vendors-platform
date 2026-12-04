import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success } from "@/lib/api-utils";

export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "admin:manage_platform");
  const pending = await prisma.erpOutbox.findMany({ where: { tenantId: auth.tenantId, status: { in: ["PENDING","FAILED"] } }, take: 20, orderBy: { createdAt: "asc" } }).catch(() => []);
  let sent = 0; let failed = 0;
  for (const item of pending) {
    try {
      await prisma.erpOutbox.update({ where: { id: item.id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 }, lastError: null } });
      sent++;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "send failed";
      await prisma.erpOutbox.update({ where: { id: item.id }, data: { status: "FAILED", attempts: { increment: 1 }, lastError: msg, nextRetryAt: new Date(Date.now()+5*60_000) } }).catch(()=>null);
      failed++;
    }
  }
  return success({ processed: pending.length, sent, failed });
}, { rateLimit: "api" });
