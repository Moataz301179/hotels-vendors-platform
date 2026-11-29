# ERP connector integration note

Status: **interface slice only**. Every adapter in this slice is an offline
stub. No ERP request is made from any endpoint, and no connector is configured.

## Where the boundary is

- `lib/erp/types.ts` — versioned `v1` request/response DTOs and the typed
  `ErpConnector` contract (push orders, invoices, stock levels; pull supplier
  and product master data).
- `lib/erp/adapters.ts` — two named offline shapes, `OPERA` (Oracle Opera
  PMS/ERP export shape) and `SAP` (enterprise ERP export shape). Every method
  throws `ERP_CONNECTOR_UNCONFIGURED`; there is no transport client.
- `lib/erp/payloads.ts` — builds `v1` payloads from tenant-scoped local data
  with explicit field whitelists.
- `app/api/v1/erp/` — five versioned `POST` endpoints. Auth comes from the
  session, tenant from the actor, permission is `integration:manage`, bodies are
  strict Zod schemas, and `Cache-Control: private, no-store` is always set.

Requests require an `Idempotency-Key` header (8–128 safe characters). Responses
echo it together with a SHA-256 fingerprint of contract version, tenant,
operation, connector and body. A repeated key with the same fingerprint returns
the stored response; a reused key with a different fingerprint returns `409`.
The store is process-local for this slice.

`dryRun` defaults to `true`. Dry runs return locally built payloads or pull
request descriptors. `dryRun: false` calls the selected offline stub and returns
`501 ERP_CONNECTOR_UNCONFIGURED`.

## How a real connector plugs in

1. Implement all five methods of `ErpConnector` in a new module under
   `lib/erp/adapters/`; keep `contractVersion: "v1"` or negotiate a new version
   explicitly rather than changing `v1` payloads in place.
2. Accept tenant-specific configuration through a server-side config provider
   (endpoint, credentials, company/property identifiers, field mappings). Do not
   read secrets in client code or hardcode them in an adapter.
3. Supply the transport and authentication inside the adapter. Fail closed when
   any required config is absent: throw a typed, tenant-safe error before any
   outbound call.
4. Map each `v1` DTO to the ERP's own representation. Return external document
   references through `ErpPushResult` and master-data rows as versioned pull
   responses; never echo private supplier bank, source URL or commercial fields
   that are not part of the authorized exchange.
5. Honour the incoming idempotency key at the ERP boundary as well as locally,
   and return the fingerprint on every response so retries can be correlated.
6. Normalize external failures into versioned `ErpErrorBody` values. Add retry,
   dead-letter handling and audit writes in the service that owns the adapter —
   none exist in this slice.
7. Register the implementation in `getErpConnector()` only after the config
   provider and health checks are available. Keep the offline stubs as the
   default until then.

## Still missing

- No outbound HTTP client, OAuth/signature flow, endpoint or credential store.
- No tenant-specific connection registry or activation/health-check gate.
- No durable idempotency store; the map is process-local and resets on restart.
- No retry policy, dead-letter queue, or immutable audit trail for ERP results.
- No field-mapping validation against a real Opera or SAP tenant, and no
  sandbox acceptance tests.
- No response translation for external document identifiers beyond the empty
  `ErpPushResult` shape.
- No alignment decision with the repo's existing `x-idempotency-key` convention
  used elsewhere; this slice uses `Idempotency-Key` as planned.
- Existing `lib/integration/` classes are intentionally untouched. Reconciling
  its simulated sync engine with this typed contract is a separate decision.

## Verification boundary

Unit tests are located in `tests/p0/erp-connectors.spec.ts`. They cover contract
versioning, tenant scoping, adapter failure, idempotency fingerprinting, route
auth/validation/dry-run, and a static check that this slice contains no network
calls. They do not prove any ERP behaviour because no ERP is involved.
