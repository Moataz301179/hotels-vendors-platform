# HotelsVendors — Network + Execution Layer (PRD v2, 2026-11-17)

## What HV is
A network + execution layer, not a marketplace and not a supplier. It connects partner platforms and the hotel's own suppliers into ONE workflow: PO placement → supplier confirmation → delivery → receiving (with brand check) → invoice matching → payment tracking.

The hotel sees one PO, one delivery, one invoice — even when items come from three sources.

## Catalog sources (permission only)
1. **Private layer** — the hotel's own suppliers' price lists (Excel/PDF/WhatsApp), imported with permission. Prices private to that hotel. Stored in `HotelVendorPrice`.
2. **Network layer** — partner platforms (Suplyd, Qio, VerQuote, La2e, others) whose catalog is imported with written permission. Brand and price are PUBLIC inside HV. Stored in `NetworkCatalogItem` + `NetworkSource`; nothing lists without `permissionStatus = PERMISSION_GRANTED`.

No scraping, ever. Manual import is sufficient for v1.

## Day-1 hotel experience (zero work)
Search shows real brands and real prices immediately:
- "Your Supplier A — [Brand X] — EGP [private price] — Delivery tomorrow"
- "Partner 1 — [Brand Y] — EGP [public price] — Delivery tomorrow"
One tap → PO. Free-text/voice PO is also accepted ("200 towels 70x140 by Thursday").
Private-catalog import is offered only after 3–5 orders, as an upgrade.

## Execution workflow (the product)
PO creation (network / private / free-text) → routing to the correct source → confirmation (in-app, or WhatsApp/email relay when the partner has no API) → delivery proof (photo + timestamp + GPS) → brand-check receiving (chef approves F&B; wrong brand rejects with photo) → invoice match (PDF/photo vs PO + receipt, mismatch flag) → payment status only ("matched, due X, approved for payment"); HV holds no money on day 1.

## Build order (v1)
Unified search (private+network) → PO router → supplier adapter with WhatsApp/email fallback → delivery proof → brand-check receiving → invoice match → payment status.

## Explicitly out of v1
Inventory, demand forecasting, multi-property dashboards, analytics, AI negotiation.

## Revenue
Execution fee per fulfilled PO; factoring referral later via partners. Never interest, never a loan.
