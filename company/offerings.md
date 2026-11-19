# HotelsVendors — Offerings

## Tiers

- **Tier 1 Core**: execution only
- **Tier 2 + AI**: extra charge (AI add-on)
- **Tier 3 + AI + Factoring**: extra charge + financing

AI and factoring are paid add-ons, not free.

## Money Model (LOCKED by owner)

- **Supplier**: Credit price 100, waits 90 days. Cash price via HV 88, paid in 48h via licensed funder. Buffer 12 for 3 months. Field range 15% to 25% cash vs credit.
- **Hotel**: Pays 100 in 90 days @ 0% interest. Same price, no extra. If needs more time: extends to 180 days, pays 2.5% / month for months 4-6 only = 107.5 total. Price always same for same terms. Time changes price. Interest hidden in given price, never shown as interest on normal order.
- **HV Fees**: HV fee 2% per factored order.

## Compliance

- Funder decides tenor, rate, limit under FRA Law 176 / 2018 + Decision 51 / 2026.
- Invoice verified via FRA system + ETA e-invoicing.
- 1 ETA UUID = max 1 factoring. Supplier and hotel factoring must be on different invoices / orders, never same UUID twice. No double-financing.
- Audit log for every action.

## Dual-Price Engine (Backend, Not UI)

Backend stores for every product: Credit Price + Cash Price + Buffer. Source of truth, UI never overrides.
- Automation for 48h payment negotiates on Cash Price ONLY.
- If supplier gives only credit price, backend converts: Cash = Credit x 0.88 (12% buffer), get supplier confirmation. If no, no factoring, paid in 90 days at 100.
- Before PO: Block if PO cash price != catalog cash price. Block if Buffer < 8%.

## Platform

- **Web App** (desk): CFO/GM Dashboard, Cashflow, Procurement PO, Accounting 3-way match, ETA/FRA, Audit, Reports, AI Diagnostic, Scheduled Orders
- **HOVIN Mobile App** (floor): Chef approve, Storekeeper receive/scan/short/damage/expiry, Supplier/Driver confirm delivery + POD, Procurement approve PO in 1 tap
- Same backend, same login, same PO. Web = where money is decided. Mobile = where work happens.