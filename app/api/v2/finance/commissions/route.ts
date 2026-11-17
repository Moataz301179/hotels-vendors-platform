import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { marketplaceRate } from "@/lib/fintech/order-commission";

/**
 * Supplier-side marketplace commission history.
 * SUPPLIER sees only its own confirmed-order fees; ADMIN sees the tenant.
 * The rate and gross amount are stored on every record, so the arithmetic a
 * supplier sees is exactly the arithmetic that was charged.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  if (actor.platformRole === "SUPPLIER") {
    if (!actor.supplierId) return NextResponse.json({ entries: [], note: "No supplier organization is linked to this account." });
    const entries = await prisma.platformCommission.findMany({
      where: { tenantId: actor.tenantId, supplierId: actor.supplierId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, orderId: true, grossAmount: true, rate: true, commission: true, netAmount: true, currency: true, basis: true, createdAt: true },
    });
    const totals = entries.reduce((sum, entry) => ({
      gross: sum.gross + Number(entry.grossAmount),
      commission: sum.commission + Number(entry.commission),
      net: sum.net + Number(entry.netAmount),
    }), { gross: 0, commission: 0, net: 0 });
    return NextResponse.json({ entries, totals, currentRate: marketplaceRate(), basis: "Recorded at order confirmation; rate and gross are stored on every row." });
  }

  if (actor.platformRole === "ADMIN") {
    const entries = await prisma.platformCommission.findMany({
      where: { tenantId: actor.tenantId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return NextResponse.json({ entries, currentRate: marketplaceRate() });
  }

  return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
}
