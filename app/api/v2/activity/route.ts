import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";
import { verifyTenantAuditRecords } from "@/lib/audit/tamper-proof";

/**
 * An account's own history.
 *
 * Owner requirement, 2026-12-27: a hotel or a supplier must be able to review,
 * recall and export what happened on its account — user management, approvals,
 * orders, invoices — for its own assurance and for an auditor.
 *
 * Until now the only audit surface was administrator-only, so a hotel could not
 * see its own record at all.
 *
 * Scope is the actor's own tenant and nothing else. There is no `tenantId`
 * parameter here on purpose: an account reads its own history, and a platform
 * administrator uses the admin routes for anything wider.
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? "").trim();
  if (query.length > 100) {
    return NextResponse.json({ error: "Search must be at most 100 characters" }, { status: 400 });
  }
  const cursor = params.get("cursor");
  const verify = params.get("verify") === "true";

  const entries = await prisma.auditLog.findMany({
    where: {
      tenantId: actor.tenantId,
      ...(query
        ? {
            OR: [
              { entityId: { contains: query } },
              { actorId: { contains: query } },
              { actionType: { equals: query.toUpperCase() as never } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 51,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      createdAt: true,
      entityName: true,
      entityId: true,
      actionType: true,
      actorId: true,
      actorRole: true,
      hash: true,
    },
  });

  return NextResponse.json(
    {
      tenantId: actor.tenantId,
      entries: entries.slice(0, 50),
      nextCursor: entries.length > 50 ? entries[49].id : null,
      verification: verify ? await verifyTenantAuditRecords(actor.tenantId) : null,
      verificationScope: "Record hashes for this account. It does not establish global-chain completeness.",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
