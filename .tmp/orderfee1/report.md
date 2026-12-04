# Order Fee Snapshot - report

## Files changed
- `prisma/schema.prisma` - added nullable Order columns: `platformFeeRate Decimal(6,4)`, `platformFeeAmount Decimal(12,2)`, `deliveryFeeRate Decimal(6,4)`, `deliveryFeeAmount Decimal(12,2)`, `deliveryCurrency String?`, `deliveryFeeSource String?`.
- `prisma/migrations/20261203090000_add_order_fee_snapshot_columns/migration.sql` - additive-only migration adding exactly those 6 columns via `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS ...`; not applied.
- `app/api/v2/quotes/accept/route.ts` - reads platform fee settings inside the same order-creation transaction, computes fee snapshot via `checkoutPreviewTotals`, stores snapshot fields on Order create; total = subtotal + vatAmount + deliveryFeeAmount + platformFeeAmount (exact sum). Delivery recorded as `deliveryFeeRate: 0`, `deliveryFeeAmount` from quote delivery, `deliveryCurrency` from quote currency, `deliveryFeeSource: 'QUOTE'`.
- `tests/p0/procurement-production.spec.ts` - updated existing accept-quote mocks for new platformSettings read; added 3 tests covering rate-change immutability/readback equality, delivery line fields/source enum, and exact total-sum equality.

## Test command and result
Command:
```bash
npx vitest run tests/p0/procurement-production.spec.ts tests/p0/checkout-preview.spec.ts
```
Result: **PASS** - 2 files passed, 21 tests passed (0 failed). Duration ~1.69s.

## Could not do / notes
- Did not run or apply the migration to any database (per instructions). Migration SQL is additive-only.
- Did not run integration/DB tests; only targeted p0 vitest specs run.
- `deliveryFeeRate` is stored as `0` for quote-sourced delivery because quote model carries a delivery fee amount, not a rate; source is `QUOTE`. `deliveryCurrency` uses quote currency. This satisfies non-null rate/amount/currency/source and allowed source values.
- No user-facing copy changes made. No lint/typecheck run (not requested; existing command not verified in this slice).
