import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PrismaReleaseStore } from "@/lib/payments/release/store-prisma";
import { olivReleaseFunder } from "@/lib/payments/release/funder-oliv";
import { reconcileStatement, type StatementRow } from "@/lib/payments/release";

/**
 * Reconcile HV release records against a funder statement.
 *
 * The statement is supplied by whoever pulls it from the funder (finance or a
 * scheduled job); this route never invents statement rows. Access is limited to
 * platform finance roles of the same tenant.
 */
const ALLOWED_ROLES = ["FINANCE_MANAGER", "FINANCE_DIRECTOR", "ADMIN", "OWNER"];

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!ALLOWED_ROLES.includes(String(actor.platformRole))) {
    return NextResponse.json({ error: "FINANCE_ROLE_REQUIRED" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { funder?: string; rows?: StatementRow[] } | null;
  if (!body?.rows || !Array.isArray(body.rows)) {
    return NextResponse.json({ error: "STATEMENT_ROWS_REQUIRED" }, { status: 400 });
  }

  const report = await reconcileStatement(
    { store: new PrismaReleaseStore(prisma), funder: olivReleaseFunder },
    { funder: body.funder ?? "OLIV", rows: body.rows, actorId: actor.id }
  );

  return NextResponse.json(report);
}
