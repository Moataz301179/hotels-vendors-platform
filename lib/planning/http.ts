import { NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { getActor } from "@/lib/v2-auth";
import { resolveSolverBriefScope } from "@/lib/procurement/solver/scope";
import { hasPermission } from "@/lib/auth/rbac";
import { PlanningRuleError } from "./service";

/**
 * Shared server guards for the /api/v1/planning/* routes (ADR-0002):
 * authenticated actor → HOTEL/ADMIN property scope from the session →
 * explicit RBAC permission code → tenant-scoped operation.
 */

export type PlanningContext = {
  actor: User;
  tenantId: string;
  hotelId: string | null;
  scope: "PROPERTY" | "TENANT";
};

export type PlanningContextResult =
  | { ok: true; ctx: PlanningContext }
  | { ok: false; response: NextResponse };

export async function planningContext(): Promise<PlanningContextResult> {
  const actor = await getActor();
  const scope = resolveSolverBriefScope(actor);
  if (!scope.ok) {
    return {
      ok: false,
      response: NextResponse.json({ error: scope.error, detail: scope.detail }, { status: scope.status }),
    };
  }
  return {
    ok: true,
    ctx: { actor: actor as User, tenantId: scope.tenantId, hotelId: scope.hotelId, scope: scope.scope },
  };
}

export async function planningPermission(ctx: PlanningContext, code: string): Promise<NextResponse | null> {
  const allowed = await hasPermission(
    { userId: ctx.actor.id, tenantId: ctx.tenantId, platformRole: ctx.actor.platformRole },
    code,
  );
  if (!allowed) {
    return NextResponse.json({ error: "PLANNING_PERMISSION_REQUIRED", detail: `Missing permission: ${code}` }, { status: 403 });
  }
  return null;
}

/** Finance authority is a separate four-eyes seat inside a hotel tenant. */
export function financeAuthorityAllowed(actor: Pick<User, "platformRole" | "role">): boolean {
  return actor.platformRole === "ADMIN" || actor.role === "FINANCIAL_CONTROLLER" || actor.role === "OWNER";
}

export function planningErrorResponse(error: unknown): NextResponse {
  if (error instanceof PlanningRuleError) {
    return NextResponse.json({ error: error.code, detail: error.message }, { status: error.status });
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  console.error("[planning] unexpected error:", error);
  return NextResponse.json({ error: "PLANNING_UNAVAILABLE" }, { status: 500 });
}
