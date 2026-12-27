import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";

/**
 * Audit export for assurance.
 *
 * Every account — company, hotel, supplier — must be able to take its own
 * history out and hand it to an auditor. The platform already writes a
 * tamper-evident chain (each row carries the hash of the previous one), so the
 * export includes that hash: an auditor can recompute the chain rather than
 * trust the file.
 *
 * Scope is enforced exactly like the read route: a caller exports its own
 * tenant, or a platform administrator exports one of the hotel tenants it
 * manages. There is no "export everything" path.
 */
const cell = (value: unknown) => {
  const text = value == null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return new Response(JSON.stringify({ error: "UNAUTHENTICATED" }), { status: 401, headers: { "content-type": "application/json" } });

  const params = new URL(request.url).searchParams;
  const requestedTenantId = params.get("tenantId");
  const tenantId = requestedTenantId ?? actor.tenantId;

  if (tenantId !== actor.tenantId) {
    const managed = await managedHotelTenants(actor.tenantId);
    if (!managed || !managed.some((tenant) => tenant.id === tenantId)) {
      return new Response(JSON.stringify({ error: "HOTEL_TENANT_NOT_FOUND" }), { status: 404, headers: { "content-type": "application/json" } });
    }
  }

  const from = params.get("from");
  const to = params.get("to");
  const createdAt =
    from || to
      ? { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(to) } : {}) }
      : undefined;

  const entries = await prisma.auditLog.findMany({
    where: { tenantId, ...(createdAt ? { createdAt } : {}) },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 10_000,
    select: {
      createdAt: true,
      entityName: true,
      entityId: true,
      actionType: true,
      actorId: true,
      actorRole: true,
      hash: true,
      previousHash: true,
    },
  });

  const header = "recordedAt,entity,entityId,action,actorId,actorRole,previousHash,hash\n";
  const body = entries
    .map((entry) =>
      [
        entry.createdAt.toISOString(),
        entry.entityName ?? "",
        entry.entityId,
        entry.actionType ?? "",
        entry.actorId ?? "",
        entry.actorRole ?? "",
        entry.previousHash ?? "",
        entry.hash ?? "",
      ]
        .map(cell)
        .join(","),
    )
    .join("\n");

  const filename = `audit-${tenantId}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(`${header}${body}\n`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
    },
  });
}
