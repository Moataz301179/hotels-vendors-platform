# Stream A — Invoice matching and accounting export

**Status:** implemented (local branch `feat/invoice-matching`; no deployment, no migration applied).

## Scope

Build a local, deterministic three-way matching path for purchase order (PO), goods receipt (GRN) and supplier invoice:

1. Line-level quantity and price comparison with caller-visible, explicit tolerances.
2. One persisted discrepancy record per exception, containing the reason and the numbers that caused it.
3. Payables export (CSV + JSON) of **approved, matched invoices only**. This is a file-generating function and a local download route. It is not an accounting connector; no external accounting API is contacted.
4. A read-only review screen for exception documents and reasons, in Light Atelier styling: warm paper, charcoal ink, muted mauve accent, rust/amber status tones. No indigo or blue. No fake rows: an empty result renders one plain sentence.

Non-goals: ETA changes, Authority Matrix changes, auth changes, navigation changes, migrations against any shared/live database, push/deploy/merge.

## Data model (`prisma/schema.prisma` only)

New models:

- `SupplierInvoiceLine` — invoice line captured for matching: `invoiceId`, `tenantId`, optional `poLineId`, `sku`, description, integer `quantity`, integer minor-unit `unitPriceMinor`/`lineTotalMinor`.
- `InvoiceMatchRecord` — one deterministic result per invoice: `tenantId`, `invoiceId`, `orderId`, `goodsReceiptId`, `status`, `fingerprint`, `tolerances` JSON, `lineResults` JSON, `summary` JSON, `approvedForPayables`, `approvedAt`, `approvedById`. Unique on `(tenantId, invoiceId)`.
- `InvoiceDiscrepancy` — one row per exception: `tenantId`, `matchRecordId`, `reason`, `lineRef`, `field`, `expectedValue`, `actualValue`, `delta`, `tolerance`, `message`.

New enums:

- `InvoiceMatchStatus`: `MATCHED`, `PRICE_VARIANCE`, `QUANTITY_VARIANCE`, `MISSING_RECEIPT`, `UNMATCHED_LINE`.
- `InvoiceDiscrepancyReason`: `UNMATCHED_INVOICE_LINE`, `UNMATCHED_PO_LINE`, `MISSING_RECEIPT`, `QUANTITY_VARIANCE`, `PRICE_VARIANCE`.

Back-relations are added to `Tenant`, `Invoice`, `Order` and `GoodsReceiptNote`. No migration file is created and no database is changed by this branch.

## Matching rules

- All money is compared in integer minor units (EGP cents) to avoid binary-float drift. Quantities are integers.
- Tolerances are supplied explicitly as `{ absoluteUnits, percentBps }` for quantity and `{ absoluteMinorUnits, percentBps }` for price. Defaults: quantity `0 + 0 bps` (exact); price `0 + 25 bps` (0.25%). Allowance is `absolute + floor(reference * bps / 10,000)`; negative tolerances are rejected.
- Lines link by `poLineId` first. Without it, a unique SKU match is used; a missing or ambiguous SKU match is `UNMATCHED_LINE`.
- Quantities aggregate PO ordered, GRN accepted and invoice billed per line. Invoice quantity is compared with both ordered and received quantities. A missing/empty receipt for an invoiced line is `MISSING_RECEIPT`.
- Price compares invoice unit price with PO unit price per line.
- A deterministic status is assigned by precedence: `UNMATCHED_LINE` → `MISSING_RECEIPT` → `QUANTITY_VARIANCE` → `PRICE_VARIANCE` → `MATCHED`. Lower-precedence discrepancies are still recorded.
- A SHA-256 fingerprint over canonical input + tolerances + engine version makes the result reproducible. Wall-clock time is never part of the fingerprint.

## Export rules

- Eligibility is `status === MATCHED && approvedForPayables === true && tenantId === session tenant`. Exception records are never exported.
- CSV has a fixed header and RFC 4180-style quoting. JSON has a `schemaVersion`, an `exportId` derived from the sorted match fingerprints, and the same row fields in minor units.
- Fields: tenant, invoice number/date/due date, supplier name/tax id, hotel name/tax id, currency, PO number, GRN number, subtotal/tax/total/net payable in minor units, match fingerprint and matched timestamp.

## Implementation files

- `lib/invoice-matching/types.ts`, `engine.ts`, `export.ts`, `review.ts`, `repository.ts`.
- `app/api/v1/invoice-matching/export/route.ts` — Zod format validation, session-derived tenant, `requirePermission(..., "invoice:read")`, CSV/JSON response only.
- `app/(dashboard)/finance/invoice-matching/page.tsx` + `page.module.css` — read-only server-rendered exception review. The deprecated `(app)` route group is not used (G8).

## Test plan

Vitest unit tests under `tests/p0/invoice-matching.spec.ts` with a focused config
(`vitest.invoice-matching.config.mts`), because the default config only includes
`tests/p0/**` and the repo-wide run has unrelated CSS/native-module failures:

- one case for each of the five statuses;
- tolerance boundary (inside/outside) for quantity and price;
- unmatched and ambiguous lines;
- one discrepancy per exception with the exact expected/actual/delta numbers;
- identical fingerprint for reordered input keys and lines;
- export includes only approved MATCHED records, never exceptions;
- CSV escaping and JSON schema/export-id determinism;
- exception view-model produces no placeholder rows for an empty result;
- static style check rejecting indigo/blue colour values in the new screen.

Verification commands: focused Vitest run (`vitest.invoice-matching.config.mts`), `prisma validate` (schema only, dummy URL, no database contact), and a targeted TypeScript check (`tsconfig.invoice-matching.json`). The repository-wide `npx tsc --noEmit` and `npm run lint` were already failing before this branch's work; they are recorded as baseline, not as new regressions. No migration, deploy or production verification is in scope.
