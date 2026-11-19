# WIRING — HotelsVendors Account Wiring — Source of Truth

## Roles
Hotel, Supplier, Carrier, Funder, Admin

## Tenant Isolation — Absolute
- Hotel A never sees Hotel B — no POs, no alerts, no prices, no messages.
- Supplier sees only own POs, own bids, own deliveries, own alerts.
- Carrier sees only own trips / orders, never price, fee, funding, hotel credit.
- Funder sees only POs it funded / is asked to fund. Sees funding, overdue, payment, credit-line alerts for those POs only.
- Admin sees all, with tenant filter. Only role that can see cross-tenant.

## Approvals — Segregation of Duties
- Creator != Approver
- GRN confirmer != Invoice approver
- Funding approver != Payment confirmer
- No agent approves alone. Human Gate required.

## Pricing — Dual Price
- Hotel: 100 in 90 @ 0%, Extend 180 = 107.5 (2.5% months 4-6 only)
- Supplier: Credit 100, Cash 88 in 48h via funder, Buffer 12%
- HV fee: 2% x cash price, e.g. 3080 cash = 61.60 fee, not 70
- Never show cash price to hotel. Never show funder fee to hotel.
- HV never touches money, never lender / factor / supplier / seller.

## PO Chain
Request -> RFQ -> Bids -> Award -> PO -> Carrier -> Pickup Temp -> Arrival Temp -> GRN -> Invoice -> Funding -> Scheduled Payments Due -> Paid. One linked chain. Partial payment -> alert + balance + credit-line reconciliation. Allocation: Interest -> HV fee -> Principal. Overdue = Available 0, new POs blocked.

## Weekly Price Map — Supplier Tab Only
Weekly, not monthly. Shows Weekly Average, Low, High, Winning Range, Your Last Bid, Position vs Average, Trend (last 8 weeks). NEVER buyer, quantity, supplier name, RFQ / PO ID, delivery date, who won. If <3 bids or <2 winning bids -> "Not enough data". No export.

## Messaging + WhatsApp — Corrected
No phone / email / WhatsApp / QR between any two users. ONLY WhatsApp number is HV's. All WhatsApp = User <-> HV only, never User <-> User. HV Inbox is only messaging between users. Masking applied. Ghost in Messaging watches bypass keywords + patterns.
WhatsApp Allowed ONLY:
- A. Onboarding via WhatsApp Flows: Structured, multi-screen, opt-in, verified business. Collects Role, Business name, Trade license / tax, City, Contact person, Email, Role-specific fields. Consent logged. Handoff via magic link to HV web / HOVIN. Data written immediately to HV DB. Never collect bank, password, OTP, secret, payment in WhatsApp.
- B. Support via WhatsApp: FAQ from Help Center, ticket creation, human handoff in 2 tries. Support NEVER creates PO, changes price, approves payment, confirms GRN, takes order. If user says "I want to order", bot replies "Ordering is not on WhatsApp". Tap here to create RFQ in HV. + Link. No PO created.
- C. Notifications via WhatsApp: Template, opt-in, one-way + link to HV. Action happens in HV, not WhatsApp. Photo of temp log in WhatsApp = draft only, must be confirmed in HOVIN with probe + scan + photo.

NOT allowed in WhatsApp: Ordering, bidding, negotiating, PO creation, GRN confirmation, invoice approval, payment, price change. WhatsApp as system of record = BLOCKED.

## Alerts — Where + Who
- Web Dashboard Top Bell: Every role, own alerts only.
- Web Dashboard Banner: CRITICAL = red banner, WARNING = yellow banner, until acknowledged.
- PO Detail Page Alerts Tab: Alerts for that PO only.
- HOVIN Mobile: CRITICAL = push + full-screen block until acknowledged in HOVIN. WARNING = push + card. INFO = in-app only.
- WhatsApp (HV number only): Notification + link to HV. No action in WhatsApp. Acknowledgement must be in HV web / HOVIN.
- Email + SMS: CRITICAL only, with link to HV.
- Hotel: Own POs only. Supplier: Own POs / Bids only. Carrier: Own Trips only. Funder: Funded POs only. Admin: All.
- Alert URL for other tenant = 403 + log violation attempt.
- Lifecycle: Created -> Sent -> Delivered -> Acknowledged (in-app, by owner role) -> Resolved -> Closed. CRITICAL not acknowledged in 30 min -> Escalate to Admin. Not acknowledged in 2h + funding affected -> Escalate to GM + Funder + Pause PO.

Show less
