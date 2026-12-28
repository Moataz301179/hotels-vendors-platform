# Reconciliation method — pilot close pack

This is the published method behind every figure on
`/properties/[propertyId]/pilot` and in `lib/pilot/close-pack.ts`. It exists so
the field operator, the hotel Financial Controller and the weekly scorecard all
read the same arithmetic. Nothing here extrapolates beyond recorded lines.

## 1. What is in the pack

For one property and a period (inclusive `from`–`to`, default the last 30 UTC
days), optionally one category (`LINEN`, `CHEMICALS`, `OTHER`):

- **PO-backed invoices** — `Invoice` rows issued in the period whose order is
  not `DRAFT` or `CANCELLED`. Each is classified against its PO (`Order` +
  `OrderItem`), accepted receipts (`GoodsReceiptNote` + `GrnLineItem`) and
  payment state (`Payment` rows with `status = PAID`, or a `Payable.paidAmount`).
- **External supplier invoices** — `PilotInvoice` rows recorded from the
  photo/PDF relay or pasted text for the money already spent. These are the
  price and receipt-gap baseline; they carry `NO_PO` and are **never** counted
  as matched.

Category filter: an invoice is included when any line/item maps to the category.
An invoice's match is always evaluated on the whole document, then its lines
are used for price analysis in the selected category.

## 2. Classification of a PO-backed invoice

| Status | Rule |
|---|---|
| `NO_GRN` | No accepted receipt quantity exists for any order item. |
| `AMOUNT_VARIANCE` | Invoice basis (`invoice.subtotal`, or total when subtotal is absent) differs from `accepted GRN value + shippingCost` by more than 0.01 EGP. `accepted GRN value = Σ acceptedQuantity × locked PO unitPrice`. |
| `QTY_VARIANCE` | Amount agrees (or not), and at least one item has accepted quantity below ordered quantity. |
| `MATCHED` | Accepted receipt exists, amount agrees within 0.01, and accepted quantities equal ordered quantities. |

`AMOUNT_VARIANCE` takes precedence over `QTY_VARIANCE` in the status column;
both facts are reported (variance as an exception, shortfall as a receipt gap).

### Matched within 48 hours

Only a `MATCHED` invoice can be matched within 48 hours. The clock runs from
the invoice's recorded time (`Invoice.createdAt`) to the later of that time and
the latest receipt evidence (`GoodsReceiptNote.acceptedAt`, else `receivedAt`,
else `createdAt`). Matched ≤ 48h when that elapsed time is ≤ 48 hours.

- `matchedRate = matchedCount / hvInvoiceCount`
- `matchedWithin48hRate = matchedWithin48hCount / hvInvoiceCount`

The denominator is PO-backed invoices only — the invoices that have a PO and a
receipt to match against. External invoices are listed in the pack and shown as
`external baseline`, so the screen states both numbers rather than hiding the
baseline in a percentage.

## 3. Payment status

- `PAID` — confirmed `Payment` rows (status `PAID`) or `Payable.paidAmount` ≥ invoice total − 0.01.
- `PARTIAL` — confirmed amount above zero and below the total.
- `UNPAID` — a PO-backed invoice with no confirmed payment.
- `UNRECORDED` — an external pilot invoice whose payment happened outside the
  record; the pack does not claim it is unpaid.

## 4. Exceptions (the queue)

Derived from the current pack; each has a stable fingerprint.

- `NO_GRN:{invoiceId}` — invoice with no accepted receipt; payment should wait.
- `AMOUNT_VARIANCE:{invoiceId}` — difference between invoice basis and accepted receipt value plus delivery.
- `RECEIPT_GAP:{orderId}:{orderItemId}` — ordered quantity minus accepted
  quantity on an order that has at least one accepted receipt line (a delivery
  actually occurred). Value = gap × locked PO unit price.

A verdict is recorded by a person: `OPEN`, `TRUE_POSITIVE` or `FALSE_POSITIVE`
(with an optional note). Refreshing the pack upserts the derived set and keeps
the verdict; exceptions that no longer derive stay in history but leave the
active queue.

Scorecard inputs from the queue: true-positive rate = `TRUE_POSITIVE /
(TRUE_POSITIVE + FALSE_POSITIVE)`; alerts per property per week = active
exceptions derived for that property in the week.

## 5. Calculated opportunities

Each opportunity carries its method text on the screen and in the pack JSON.

### Price variance (materiality 3%, ADR-0002)

1. Take every line in the period: PO item lines (description = product name,
   unit = product unit of measure, unit price = locked PO price) and pilot
   invoice lines (description, unit, unit price as invoiced).
2. Group by `currency + normalised description + unit`. Normalisation lowercases,
   strips punctuation and collapses whitespace; different units never group.
3. Reference = lowest observed unit price in the group.
4. If `(max − min) / min ≥ 3%`, the opportunity is
   `Σ quantity × (line unit price − lowest price)` over lines above the lowest.
   Lines at the lowest price add zero; nothing is multiplied beyond recorded
   quantities.

### Receipt gap

`gap quantity × locked PO unit price` for each receipt gap above. It is a claim
for credit or replacement, not an extrapolated saving.

`opportunityTotal` on the pack is the sum of all opportunity amounts.

## 6. Instrumented habit

Opening the pilot close pack page records one `PilotHabitEvent`
(`kind = QUEUE_OPEN`) for the signed-in user, property and UTC day,
deduplicated by `(tenant, property, user, day, kind)`. It is recorded by the
server, not self-reported. `queueOpenDays` for a week is the count of distinct
days on which any user opened the pack.

## 7. Weekly scorecard and the six criteria

`/properties/[propertyId]/pilot` carries the week 1–8 form; each week is stored
per property (`PilotWeeklyMetric`) and the group verdict is evaluated on
`/properties` by `lib/pilot/scorecard.ts`:

| Criterion | Threshold (≥2 of 3 properties, all six) | Source |
|---|---|---|
| Invoice capture | ≥90% of category invoices ingested for 3 consecutive weeks | operator count + intake records |
| Reconciliation integrity | ≥95% matched to PO + GRN within 48h | close pack `matchedWithin48hRate` |
| Exception quality | ≥80% true positives; ≤8 alerts/property/week | exception verdicts + derived count |
| Habit | queue opened ≥4 days/week | `PilotHabitEvent` (instrumented) |
| Repeat behaviour | ≥2 repeat orders per property in weeks 6–8 | orders recorded in the period |
| Value | ≥1 calculated opportunity with published method, and ≥1 order changed by the record | opportunities + operator flag |

Kill criteria and conversion conditions are in `docs/pilot/PILOT-2026-12.md`.

## 8. Limits stated up front

- Image OCR is not automatic: the operator pastes OCR text or types the values
  and reviews them; the parser leaves anything unreadable blank with a warning.
- External invoices have no PO/GRN in the record by definition; they are
  baseline, not matched.
- The 48-hour clock starts when the invoice is recorded in the system; backfilled
  invoices recorded after the receipt exists show as matched at 0 hours.
- No number is projected from one property or one month to another.
