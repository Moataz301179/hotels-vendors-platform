import type { ErpConnectorId, ErpErrorBody, ErpOperation } from "./types";

/** Raised by every offline adapter method; no transport code exists behind it. */
export class ErpConnectorUnconfiguredError extends Error {
  readonly code = "ERP_CONNECTOR_UNCONFIGURED";
  readonly statusCode = 501;

  constructor(
    readonly connector: ErpConnectorId,
    readonly operation: ErpOperation,
  ) {
    super(
      `${connector} offline adapter stub is not configured for ${operation}; no ERP request was made.`,
    );
    this.name = "ErpConnectorUnconfiguredError";
  }

  toJSON(): ErpErrorBody {
    return {
      code: this.code,
      message: this.message,
      connector: this.connector,
      operation: this.operation,
    };
  }
}

export class ErpValidationError extends Error {
  readonly code = "ERP_INVALID_BODY";
  readonly statusCode = 400;

  constructor(readonly details: string) {
    super(`Invalid ERP request: ${details}`);
    this.name = "ErpValidationError";
  }

  toJSON(): ErpErrorBody {
    return { code: this.code, message: this.message };
  }
}

export class ErpIdempotencyConflictError extends Error {
  readonly code = "ERP_IDEMPOTENCY_KEY_CONFLICT";
  readonly statusCode = 409;

  constructor(readonly connector: ErpConnectorId) {
    super(
      `${connector} idempotency key was already used for a different ERP request.`,
    );
    this.name = "ErpIdempotencyConflictError";
  }

  toJSON(): ErpErrorBody {
    return {
      code: this.code,
      message: this.message,
      connector: this.connector,
    };
  }
}

export class ErpTenantScopeError extends Error {
  readonly code = "ERP_TENANT_SCOPE_VIOLATION";
  readonly statusCode = 403;

  constructor() {
    super("ERP payload builder refused a record outside the authenticated tenant or supplier scope.");
    this.name = "ErpTenantScopeError";
  }

  toJSON(): ErpErrorBody {
    return { code: this.code, message: this.message };
  }
}
