# Working Backwards: HotelsVendors Press Release + FAQ + 6-Pager

## Press Release

**HotelsVendors Launches Dual-Price Engine + 48h Factoring Automation**

**CAIRO / SHARM EL-SHEIKH** — HotelsVendors, the hospitality sourcing and procurement network for Egypt, today announced the launch of its dual-price engine and 48-hour factoring automation, transforming how coastal hotels manage supplier payments and cashflow.

The new engine enables hotels to receive one PO with a single invoice, even when items sourcing from three different suppliers. Behind the scenes, the system stores Credit Price (90-day terms @ 0% interest) and Cash Price (48h payment via licensed funder, 12% buffer) for every product. The automation negotiates on Cash Price only, blocks POs where cash price deviates from catalog, and ensures buffer ≥8% for factoring profitability.

**How it works:** A hotel in Hurghada places one PO for F&B supplies. The system splits the order internally to three suppliers, each receiving their own price/terms. The hotel sees One PO, One Delivery, One Invoice — even if items come from three sources. The supplier gets paid in 48 hours by a licensed funder; the hotel pays in 90 days @ 0% interest. If the hotel needs more time, it can extend to 180 days, paying 2.5%/month for months 4-6 only.

**Key protections:** ETA UUID duplicate-blocking prevents double-financing; every transaction logs the mandatory disclaimer: "Restaurants for E-Marketing operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults." Audit trails are hash-chained; RBAC isolates Hotel scopes from Supplier configurations.

**CFO FAQ:**
- *What if supplier changes price?* New version with Effective From Date; old PO stays at old price; alert shows % change vs inflation.
- *What if temp fails in cold run?* Temp >6°C triggers Reject/Partial, auto claim, photo, audit; GPS map shows temp status.
- *What if ETA UUID already factored?* BLOCK — double-factoring same UUID rejected system-wide.
- *What if I need 180 days?* Extend from 90 to 180, pay 2.5%/month for months 4-6 only (e.g., 100 → 107.5 total).
- *What is the HV fee?* 2% per factored order; subscription tiers: Core (execution), AI (add-on), AI + Factoring (extra charge + financing).

**6-Pager**

| Problem | Mechanism | Metric |
|---------|-----------|--------|
| Hotels pay Wholesale prices and chase suppliers for 90-day terms | Dual-price engine stores Credit + Cash prices; automation negotiates on Cash Price only | Time to PO: 30 seconds; Cash saved vs manual negotiation |
| No way to get early supplier payment without 25% interest | 48h factoring via licensed funder, 12% buffer; hotel pays 90@0% | Supplier paid 48h; Hotel pays 90@0% |
| Double-financing risk with ETA UUIDs | UUID verification blocks duplicate factoring | Zero tolerance for duplicate UUIDs |
| Hotel A sees Hotel B prices/volumes | RBAC isolation — each tenant sees only its own data | Zero cross-tenant data leakage |
| No visibility into cold chain compliance | GPS + Temp log at pickup + arrival; >6°C flags reject | Zero temperature excursions undetected |

**Core Commitment:** One PO, One Delivery, One Invoice — regardless of source. HV is a technical data orchestrator, not a lender or factor.