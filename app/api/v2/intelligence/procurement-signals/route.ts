import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { buildProcurementSignals, type SpendRow } from "@/lib/intelligence/procurement-signals";

/** Hotel-scope procurement signals computed from the recorded monthly spend ledger. */
export async function GET() {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (user.platformRole !== "HOTEL") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const scope = user.hotelId ? { tenantId: user.tenantId, hotelId: user.hotelId } : { tenantId: user.tenantId };
  const rows = await prisma.spendRecord.groupBy({
    by: ["year", "month", "category"],
    where: { ...scope, deletedAt: null },
    _sum: { amount: true, orderCount: true },
    orderBy: [{ year: "asc" }, { month: "asc" }, { category: "asc" }],
  });

  const spendRows: SpendRow[] = rows.map((row) => ({
    year: row.year,
    month: row.month,
    category: row.category,
    amount: Number(row._sum.amount ?? 0),
    records: Number(row._sum.orderCount ?? 0),
  }));

  const result = buildProcurementSignals(spendRows);
  return NextResponse.json({
    signals: result.signals.map((signal) => ({
      kind: signal.kind,
      category: signal.category,
      headline: signal.headline,
      detail: signal.detail,
      confidence: signal.confidence,
      basis: signal.basis,
      action: signal.action ?? null,
    })),
    summary: {
      categoriesConsidered: result.categoriesConsidered,
      monthsConsidered: result.monthsConsidered,
      basisDescription: result.basisDescription,
    },
  });
}
