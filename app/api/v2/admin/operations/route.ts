import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import {
  operationsMonitor,
  operationsOrderActivity,
  operationsOrders,
  operationsReturns,
  operationsSummary,
  operationsUsers,
} from "@/lib/admin/operations";

const privateHeaders = { "Cache-Control": "private, no-store" };

/**
 * Administrator operations read API.
 *
 * Every view here answers a question the admin desk could not answer before:
 * how many orders exist and what they are (orders), what came back (returns),
 * how one order actually moved (activity), and who holds an account and in
 * what state (users).
 *
 * Authorization is ADMIN-only and is re-checked on every request. Order and
 * return reads are scoped to the hotel tenants this administrator manages by
 * `lib/admin/operations.ts` — this route never widens that scope.
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: privateHeaders });
  if (actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403, headers: privateHeaders });
  }

  const url = new URL(request.url);
  const view = url.searchParams.get("view") ?? "summary";
  const q = url.searchParams.get("q") ?? undefined;
  const status = url.searchParams.get("status") ?? undefined;

  if (view === "monitor") {
    const monitor = await operationsMonitor(actor.tenantId);
    if (!monitor) return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403, headers: privateHeaders });
    return NextResponse.json(monitor, { headers: privateHeaders });
  }

  if (view === "summary") {
    const summary = await operationsSummary(actor.tenantId);
    if (!summary) return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403, headers: privateHeaders });
    return NextResponse.json(summary, { headers: privateHeaders });
  }

  if (view === "orders") {
    const result = await operationsOrders(actor.tenantId, { query: q, status });
    if (!result) return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403, headers: privateHeaders });
    return NextResponse.json(result, { headers: privateHeaders });
  }

  if (view === "returns") {
    const result = await operationsReturns(actor.tenantId);
    if (!result) return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403, headers: privateHeaders });
    return NextResponse.json(result, { headers: privateHeaders });
  }

  if (view === "users") {
    return NextResponse.json(await operationsUsers({ query: q, status }), { headers: privateHeaders });
  }

  if (view === "activity") {
    const orderId = url.searchParams.get("id");
    if (!orderId) return NextResponse.json({ error: "ORDER_ID_REQUIRED" }, { status: 400, headers: privateHeaders });
    const result = await operationsOrderActivity(actor.tenantId, orderId);
    if (!result) return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404, headers: privateHeaders });
    return NextResponse.json(result, { headers: privateHeaders });
  }

  return NextResponse.json({ error: "VIEW_UNKNOWN" }, { status: 400, headers: privateHeaders });
}
