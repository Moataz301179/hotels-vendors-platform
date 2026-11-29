import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/rbac";
import { getActor } from "@/lib/v2-auth";

import {
  ErpConnectorUnconfiguredError,
  ErpIdempotencyConflictError,
  ErpTenantScopeError,
  ErpValidationError,
} from "./errors";
import {
  checkErpIdempotency,
  erpFingerprint,
  ERP_IDEMPOTENCY_KEY_PATTERN,
  rememberErpResponse,
  type ErpIdempotencyInput,
} from "./idempotency";
import { parseErpBody } from "./schemas";
import { executeErpOperation } from "./service";
import { ERP_CONTRACT_VERSION } from "./types";
import type { ErpOperation } from "./types";

const NO_STORE = { "Cache-Control": "private, no-store" } as const;

function respond(body: Record<string, unknown>, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function failure(
  input: {
    operation: ErpOperation;
    connector?: "OPERA" | "SAP";
    idempotencyKey: string;
    idempotencyFingerprint: string;
  },
  status: number,
  code: string,
  message: string,
): Record<string, unknown> {
  return {
    contractVersion: ERP_CONTRACT_VERSION,
    operation: input.operation,
    connector: input.connector ?? null,
    dryRun: null,
    mode: "OFFLINE_STUB",
    transport: "NONE",
    idempotencyKey: input.idempotencyKey,
    idempotencyFingerprint: input.idempotencyFingerprint,
    replay: false,
    recordCount: 0,
    payload: null,
    result: null,
    note: "Offline ERP slice — no ERP request was made.",
    error: {
      code,
      message,
      ...(input.connector ? { connector: input.connector } : {}),
      operation: input.operation,
    },
  };
}

/**
 * Shared request path for all five ERP endpoints: actor, tenant, permission,
 * strict body validation, idempotency, then local payload building or an
 * offline adapter stub.
 */
export async function handleErpRequest(
  request: Request,
  operation: ErpOperation,
): Promise<NextResponse> {
  let actor;
  try {
    actor = await getActor();
  } catch {
    return respond({ error: { code: "UNAUTHENTICATED", message: "Authentication required" } }, 401);
  }
  if (!actor) {
    return respond({ error: { code: "UNAUTHENTICATED", message: "Authentication required" } }, 401);
  }
  if (!actor.tenantId || typeof actor.tenantId !== "string" || actor.tenantId.length < 5) {
    return respond(
      { error: { code: "TENANT_CONTEXT_REQUIRED", message: "Tenant context unavailable" } },
      403,
    );
  }

  const ctx = {
    userId: actor.id,
    tenantId: actor.tenantId,
    platformRole: actor.platformRole,
  };

  try {
    await requirePermission(ctx, "integration:manage");
  } catch {
    return respond(
      { error: { code: "PERMISSION_DENIED", message: "Missing integration:manage" } },
      403,
    );
  }

  const raw = await request.json().catch(() => null);
  let body;
  try {
    body = parseErpBody(operation, raw);
  } catch (err) {
    const details = err instanceof ErpValidationError ? err.details : "body is invalid";
    return respond(
      { error: { code: "ERP_INVALID_BODY", message: `Invalid ERP request: ${details}` } },
      400,
    );
  }

  const idempotencyKey = request.headers.get("idempotency-key");
  if (!idempotencyKey || !ERP_IDEMPOTENCY_KEY_PATTERN.test(idempotencyKey)) {
    return respond(
      {
        error: {
          code: "ERP_INVALID_IDEMPOTENCY_KEY",
          message: "A valid Idempotency-Key header is required (8-128 safe characters)",
        },
      },
      400,
    );
  }

  const idemInput: ErpIdempotencyInput = {
    tenantId: ctx.tenantId,
    operation,
    connector: body.connector,
    idempotencyKey,
    body,
  };

  let idem;
  try {
    idem = checkErpIdempotency(idemInput);
  } catch (err) {
    if (err instanceof ErpIdempotencyConflictError) {
      const bodyResponse = failure(
        {
          operation,
          connector: idemInput.connector,
          idempotencyKey,
          idempotencyFingerprint: erpFingerprint(idemInput),
        },
        409,
        err.code,
        err.message,
      );
      return respond(bodyResponse, 409);
    }
    throw err;
  }

  if (idem.replay && idem.stored) {
    return respond({ ...idem.stored.response, replay: true }, idem.stored.status);
  }

  const base = {
    contractVersion: ERP_CONTRACT_VERSION,
    operation,
    connector: idemInput.connector,
    idempotencyKey,
    idempotencyFingerprint: idem.fingerprint,
  };

  try {
    const execution = await executeErpOperation(operation, ctx, body, idempotencyKey);
    const responseBody: Record<string, unknown> = {
      ...base,
      dryRun: execution.dryRun,
      mode: execution.dryRun ? "DRY_RUN" : "OFFLINE_STUB",
      transport: "NONE",
      replay: false,
      recordCount: execution.recordCount,
      payload: execution.payload,
      result: execution.result,
      error: null,
      note: execution.dryRun
        ? "Offline export preview — no ERP request was made."
        : "Offline adapter stub — no ERP request was made.",
    };
    rememberErpResponse(idemInput, idem.fingerprint, { status: 200, response: responseBody });
    return respond(responseBody, 200);
  } catch (err) {
    if (err instanceof ErpConnectorUnconfiguredError) {
      const responseBody = failure(
        { ...base, connector: err.connector },
        err.statusCode,
        err.code,
        err.message,
      );
      rememberErpResponse(idemInput, idem.fingerprint, {
        status: err.statusCode,
        response: responseBody,
      });
      return respond(responseBody, err.statusCode);
    }
    if (err instanceof ErpTenantScopeError) {
      const responseBody = failure(base, err.statusCode, err.code, err.message);
      return respond(responseBody, err.statusCode);
    }
    const responseBody = failure(base, 500, "ERP_INTERNAL_ERROR", "ERP operation failed");
    return respond(responseBody, 500);
  }
}
