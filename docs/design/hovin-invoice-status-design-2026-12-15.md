# Design — HOVIN read-only invoice status (B2b)

Owner sign-off: 2026-12-15, option B2b (after choosing B2 and confirming that no
governed invoice-approval flow exists to extend).

## User-visible outcome

The HOVIN phone can display a hotel invoice's **facts** — lifecycle status,
payment status, amount and dates — together with the linked order's recorded
approval chain and the tenant's audit trail for that invoice/order. It offers
**no approval action** and no money movement. No product decision about who
approves an invoice is implied.

## Scope

| Item | Value |
|---|---|
| New route | `app/api/v2/mobile/invoice-status/route.ts` (`GET`) |
| New test | `tests/p0/hovin-invoice-status.spec.ts` |
| Supporting specs authored | `docs/ARCHITECTURE_OVERHAUL_PLAN.md`, `docs/authority-matrix-spec.md` |
| Deferred | Approval actions, offline queue, notifications, stocktake, reports |

The route sits under `app/api/v2/mobile/` beside its sibling mobile endpoints
(`orders`, `receipts`, `delivery-code`). This is a deliberate co-location choice
over the G9 `v1` wording: the entire mobile surface is v2 and no `v1/mobile`
tree exists; a parallel v1 tree would fragment the API.

## Contract

`GET /api/v2/mobile/invoice-status?invoiceId=<id>`

Gates, in order: `getActor()` → 401; `platformRole === HOTEL` and a finance role
(`OWNER`, `REGIONAL_GM`, `GM`, `FINANCIAL_CONTROLLER`) → 403; Zod-validated
`invoiceId` → 400; `requirePermission(ctx, "invoice:read")` and
`requirePermission(ctx, "order:read")` → 403 on `PermissionDeniedError`; then a
Prisma query scoped by `tenantId`, and by `hotelId` when the actor is bound to a
property.

Response contains only: invoice identity/dates/amount/status enums, the linked
order identity/status and its `OrderApproval` rows (approver name + platform
role + action + reason + timestamp), and a bounded audit-trail projection
(entity, action, actor role, timestamp).

Explicitly excluded: supplier identity and commercial data, source URLs,
`etaUuid`, `digitalSignature`, `submissionLog`, ETA endpoints/keys/payloads
(G4), factoring company/rates/credit decisions, and any write capability.

## Invariant locks touched

None of the harness locks: no solver code, no colour literals or tokens, no
routes removed, no registry metrics, no marketing controls. G1/G2/G3/G4/G11 are
honoured as described above. No deploy.

## Pass/fail checkpoints

- `npx tsc --noEmit -p tsconfig.json`
- `npx vitest run tests/p0/hovin-invoice-status.spec.ts`
- `npm test` (full suite, must stay 219 files / 1103+ tests)
- `npm run build` (palette guard + built-release check)
