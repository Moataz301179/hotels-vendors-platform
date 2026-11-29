/**
 * GET /api/v1/invoice-matching/export?format=csv|json
 *
 * Stream A — local file export of approved, matched invoices for payables.
 * Tenant identity comes from the authenticated session; format is the only
 * client-controlled input. No accounting connector or live API is contacted.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { buildPayablesExport } from "@/lib/invoice-matching/export";
import {
  createPrismaInvoiceMatchRepository,
  type PrismaLike,
} from "@/lib/invoice-matching/repository";

const querySchema = z
  .object({
    format: z.enum(["csv", "json"]).default("csv"),
  })
  .strict();

function errorResponse(code: string, status: number) {
  return NextResponse.json(
    { error: code },
    { status, headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function GET(request: Request) {
  const session = await getServerSession();
  const user = session?.user;
  if (!user) return errorResponse("UNAUTHENTICATED", 401);
  if (!user.tenantId) return errorResponse("TENANT_CONTEXT_REQUIRED", 403);

  const ctx = {
    userId: user.id,
    tenantId: user.tenantId,
    platformRole: user.platformRole,
  };
  try {
    await requirePermission(ctx, "invoice:read");
  } catch {
    return errorResponse("PERMISSION_DENIED", 403);
  }

  const params = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse(Object.fromEntries(params.entries()));
  if (!parsed.success) return errorResponse("INVALID_QUERY", 400);

  try {
    const repository = createPrismaInvoiceMatchRepository(
      prisma as unknown as PrismaLike
    );
    const sources = await repository.listApprovedMatched(user.tenantId);
    const result = buildPayablesExport(sources, user.tenantId);
    const body = parsed.data.format === "csv" ? result.csv : result.json;

    return new NextResponse(body, {
      headers: {
        "Content-Type":
          parsed.data.format === "csv"
            ? "text/csv; charset=utf-8"
            : "application/json; charset=utf-8",
        "Content-Disposition":
          parsed.data.format === "csv"
            ? 'attachment; filename="payables-export.csv"'
            : 'attachment; filename="payables-export.json"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return errorResponse("EXPORT_UNAVAILABLE", 500);
  }
}
