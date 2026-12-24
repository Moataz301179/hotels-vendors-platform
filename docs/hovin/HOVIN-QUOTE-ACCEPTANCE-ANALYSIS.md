# Quote Acceptance Boundary Analysis — 2026-12-24

**Decision requested. No mobile quote-acceptance implementation was added or enabled.**
Endpoint inspected: `app/api/v2/quotes/accept/route.ts` (server exists, `POST`, no mobile client method).

## 1. What accepting a quote means commercially

Acceptance is **not** a recorded intent. The endpoint performs a binding procurement conversion inside one Prisma transaction:

1. Claims the RFQ (`PENDING`/`QUOTED` → `CONVERTED_TO_ORDER`); a second attempt throws `ALREADY_CONVERTED` and returns 409.
2. Marks the quote `ACCEPTED`.
3. Creates a real `Order` with `status: PENDING_APPROVAL`, `orderNumber`, currency, `subtotal`, `shippingCost`, `vatAmount`, `total`, supplier reference, fee base/rate/amount, delivery instructions, and one order item.
4. Snapshots the applicable procurement approval policy (`policyId`, department, primary/secondary approver ids) into the order.
5. Writes a tamper-proof audit entry and a network transaction ledger event (`AUTHORISED_QUOTE_SELECTION`).
6. Returns `hotelAcceptedOrder(order)`, which strips `supplierId`, `feeBase`, `appliedFeeRate`, and `feeAmount` from the buyer response.

So: **a purchase commitment request** (an order pending approval), not a mere expression of interest, and not yet a confirmed purchase. Confirmation remains gated by the Authority Matrix / approval policy.

## 2. Preconditions the server enforces

| Gate | Behaviour |
|---|---|
| Role + permission | `HOTEL` or `ADMIN`, `order:create` |
| Financial access | `requireFinancialAccess(user)` — failure returns 403 with the gate code |
| Quote availability | Own tenant, not deleted, `status: SUBMITTED`, supplier verified and active |
| Cost completeness | Product, delivery, and tax amounts must exist; total must be positive and ≤ 9,000,000,000 |
| Expiry | Rejects expired `validUntil` |
| RFQ state | Must still be `PENDING`/`QUOTED`, same tenant, not deleted |
| Sealed window | Refuses while `responseDeadline` is in the future unless `exceptionReason` (10–500 chars) is provided |
| Early-selection exception | Only allowed when exactly one supplier is assigned; otherwise 409 with the assigned count |
| Product integrity | Verified product, resolved product evidence required |
| Hotel profile | Active hotel in the tenant required |
| Approval policy | Department users without a matching policy get `APPROVAL_POLICY_REQUIRED` |

## 3. Required authorization and audit events

- Authorization: `order:create` + financial access + tenant scope; approval of the resulting order follows the stored policy, not this endpoint.
- Audit: `appendAuditEntry(entityName: "ORDER", actionType: "CREATED", changes: { quoteId, rfqId, orderNumber, costs, fee, selectionTiming, exceptionReason })`.
- Ledger: `appendNetworkTransactionEvent(..., eventType: "CREATED", verificationMethod: "AUTHORISED_QUOTE_SELECTION", payload: { quoteId, orderNumber, costs, fee, exceptionReason })`.

## 4. Relationship to PO creation

This endpoint **is** the PO creation path from a quote: it mints the `Order` (with `orderNumber`) and leaves it `PENDING_APPROVAL`. The purchase order document/number is therefore produced here, while approval and payment guarantee remain separate governed steps.

## 5. Why mobile must not call it yet

1. **Sealed-competition integrity.** The response is anonymous precisely so the buyer cannot identify a supplier before selection. Mobile acceptance would need a confirmation surface that states the supplier becomes named and an order commitment is created — the current product copy explicitly says “That step stays on the hotel desk.”
2. **Authority Matrix.** Mobile has no approval UI, approver context, or dual-authorization path; creating a `PENDING_APPROVAL` order from a phone receiver role could bypass the governance narrative.
3. **Financial access surface.** The phone has no place to show or resolve `requireFinancialAccess` denials (deposit, factoring, split payment, limit extension).
4. **Idempotency (partially closed 2026-12-24).** The endpoint now accepts and validates an optional `idempotencyKey`; an already-accepted quote (including a lost-response retry) is reconciled to the existing order and returned as `{ order, idempotent: true }` instead of `409`. Reconciliation uses the persisted order marker `Supplier quote <quoteId>`, so it is quote-level, not a generic replay store; concurrent cross-quote replay is still stopped only by the RFQ claim.
5. **DTO boundary.** The response strips supplier identity and fee fields; any mobile UI must be designed against that contract, not against the internal order.
6. **Commercial exposure.** One tap would create a real order record with fee and approval snapshot. That requires an explicit, approved interaction design (total, lead time, exception reason, confirmation), not an extension of the comparison list.

## 6. Recommendation

Keep acceptance **desk-only for this release**. If the owner later wants mobile acceptance, the minimum safe scope is:

1. ~~Add `x-idempotency-key` support server-side~~ — **done in source** (`idempotencyKey` in the body is validated; quote-level retry reconciliation returns the existing order). A generic key store remains optional hardening.
2. Define a mobile confirmation surface that shows the server-computed total, delivery, tax, lead time, the fact that the supplier will be named, and that an order enters `PENDING_APPROVAL`.
3. Add an explicit exception-reason flow for open sealed windows, and never auto-fill it.
4. Add a client method returning a typed `hotelAcceptedOrder` DTO and a post-409 reconciliation read (`GET /api/v2/mobile/orders`) so a lost response does not look like failure.
5. Gate the entry point behind hotel workspace + `order:create` + financial access, and document that approval and payment guarantee remain on the desk.
6. Cover it with tenant-isolation, RBAC, sealed-window, expiry, and duplicate-submit tests before enabling.

**Status:** `POST /api/v2/quotes/accept` exists and is server-verified; mobile exposure is **BLOCKED pending owner approval**.
