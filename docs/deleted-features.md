# Deleted Features — Jobs Simplicity Audit

Jobs Lens: "If we remove this, does the hotel still get value in 30 seconds?" If yes, remove it.

| Feature | Why Deleted | Screen |
|---------|-------------|--------|
| Catalog grid with 1000+ SKUs | Hotel buys known brands; Chef accepts products, not generic catalog browsing | Order |
| 20 charts on Dashboard | Focus on ONE metric: Cash saved this month | Dashboard |
| Generic marketplace | HV is not Amazon Business; it's an operating network | All |
| Cash price vs credit price comparison table | Hotel never sees funder fee or 3-month vs 6-month pricing as "interest" | Order |
| Manual setup wizard | HV does setup; hotel sees Demo PO-1042 in 30 seconds | Onboarding |
| Free-text chat bot | AI is structured diagnostic, not chatbot; wizard steps only | AI Diagnostic |
| Supplier cash price field | Backend stores Credit + Cash + Buffer; UI never overrides | Product Catalog |
| Price comparison showing cash price | Violates rule: never show supplier cash price to hotel | Order |
| 20-chart dashboard | One metric per screen (Cashflow: Cash-out next 90 days) | Dashboard |
| Stock photos for categories | Category covers only; product rows use subject-matched visuals | Marketplace |
| Multi-step approval with checkboxes | Auto-approval rules; human approval only when needed | RFQ |
| Manual GPS tracking | GPS is PRIMARY; time is secondary | Delivery |
| WhatsApp price negotiation | No WhatsApp price deals after RFQ in HV | RFQ |
| Supplier price edit after confirmation | Auto-reject if increase >5% without approval | PO Journey |
| Carrier van assignment | Specialized hotel shipping companies only | Delivery |
| Hotel "browse catalog" CTA | Replace with "Create first PO" / "Run Diagnostic" | All |
| Empty dashboard | Empty state shows: What it is, 1 example, 1 button | Dashboard |
| Long onboarding forms | 30-second value: Demo PO-1042, then "Start with your first real PO" | Onboarding |
| Manual PO creation from scratch | Create PO → One PO even if 3 suppliers | Order |
| Hotel building their own catalog | HV does setup; hotel does nothing | Onboarding |
| Supplier deciding new price for HV | HV gets price from existing price list or last 5 invoices | Catalog |
| 3 separate pushes for PO approval | Batch: "3 POs need approval" at 09:00 | Notifications |
| Offline receiving | Storekeeper can receive offline; sync when back online | HOVIN Mobile |
| Separate supplier/carrier login | Same login, same PO; role-based access | All |
| Funder seeing other funder prices | Payment view only, no prices of other funders | Funder |
| Procurement seeing 20 charts | One screen = one job; delete 2 of 3 | Procurement |
| GM seeing all charts | GM: all, but each chart earns its place | GM Dashboard |
| Admin seeing supplier cash prices | Admin: all, but UI never shows cash price | Admin |
| Hotel seeing supplier cash price | Never — backend only | All |
| Funder seeing supplier identity | Supplier sees only POs to them; funder sees payment data only | Funder |
| Carrier seeing hotel other suppliers | Carrier: LOGISTICS only; never reads APPROVAL | Carrier |
| Temperature >6°C undetected | Auto-flag Reject/Partial, auto claim | Cold Run |
| Price increase >5% auto-approved | Auto-reject if hotel set rule | PO Journey |
| ETA duplicate not blocked | BLOCK — system-wide UUID check | Payment |
| Buffer <8% ignored | "Buffer too low, factoring not profitable" | Before PO |
| Hotel A seeing Hotel B volumes | RBAC isolation; zero cross-tenant leakage | All |
| Supplier seeing other supplier prices | Role: SUPPLIER — sees only own POs | Supplier |
| Procurement seeing other dept prices | RBAC by department | Procurement |
| 20-chart dashboard for CFO | One metric: Cash saved this month | CFO Dashboard |
| Multiple currencies | EGP only | All |
| Manual shipping cost calculation | Fixed shipping before PO; no surprises | Order |