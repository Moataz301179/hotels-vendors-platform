# HotelsVendors — GTM, onboarding, and retention (2026-12)

**Status:** Plan for owner review. No pilot, LOI, partner or funder commitment is claimed.
**Author:** BD/GTM subagent. **Date:** 2026-12-27.

## Source reconciliation (read this first)

The three documents named in the brief — `docs/PRODUCT-CONCEPT.md`,
`docs/PLATFORM-STRATEGY.md`, `docs/release-readiness/OWNER-DEFAULTS.md` — **do not exist** in this
tree. Nothing in this document cites them. Grounding was taken from what is present and authoritative:

| Evidence | What it establishes | Class |
|---|---|---|
| `company/overview.md` | HV is network + execution SaaS; private layer (hotel's own suppliers) vs network layer (permissioned partners); never lender/factor; never shows supplier cash price | VERIFIED |
| `docs/hv-network-execution-prd.md` (PRD v2, 2026-11-17) | v1 scope = search → PO → confirmation → delivery proof → brand-check receiving → invoice match → payment status. Inventory/forecasting **out of v1** | VERIFIED |
| `docs/adr/0002-procurement-decision-plane.md` | L0–L3 planning plane is **Proposed**, shadow-mode only; supplier disclosure gate; no bidding | VERIFIED (status: Proposed) |
| `docs/debate-v2-round4-final-verdicts.md` | Bob: G13 decision unit unverified, G11 Cairo housekeeping wedge conceded, G17 cluster density unsupported, G20 only owner named, G18 Lane-B revenue undefined | VERIFIED |
| `docs/debate-v2-round0-intake.md` (market claims M01–M35) | 222,716 rooms Q1 2024; branded occupancy 69.9% / ADR EGP 6,471; HORECA distributors already serve hotels w/ embedded financing; FutureLog sells hospitality P2P; FRA factoring EGP 74.6B 2024; ETA B2B real-time since 2023-01-01; e-invoice is the condition for cost proof/VAT recovery | VERIFIED |
| `lib/fintech/fee-math.ts:46-47` | `chargeable: false` — **no fee is chargeable today** | VERIFIED |
| `docs/debate-v2-round0-intake.md` G12 | `chv000` is a referral code, not a facility | VERIFIED |
| `app/(dashboard)/` | Contains only `admin/` — **no rendered hotel console exists** | VERIFIED |
| pickalbatros.com/about-us | 35 hotels, 16,000+ rooms, Hurghada / Sharm / Sahl Hasheesh (+Morocco), founded 1992 | VERIFIED (primary, fetched 2026-12-27) |
| jazhotels.com footer | JAZ Hotel Group HQ = Travco Center, 26th July Corridor, Sheikh Zayed, Giza | VERIFIED (primary, fetched 2026-12-27) |

Consequences that shape everything below: there is no chargeable product, no funder, no live ETA
role, no permissioned SKU set, no hotel UI, and no named human at any hotel. Therefore **the pilot
cannot be sold as a funded network or a marketplace**. It is sold as a reconciliation service that
happens to run on HV's execution API, delivered with human hands.

---

## 0. The answer: why start, and why keep buying

**Why a group starts — tax, not savings.**
ETA e-invoicing has been same-day/real-time for B2B since 2023-01-01, and an expense that is not
e-documented is not recognised as a cost, so its VAT is not recoverable (M10, M12 — VERIFIED). A
Red Sea group buying linen from four vendors over WhatsApp cannot answer, in an audit, "which invoice
covers this delivery". HV's first deliverable is a purchase record that maps 1:1 onto the e-invoices
the suppliers already issue. That is a compliance pull, not a discount pull — and it survives the
objection "we already have suppliers", because the suppliers are precisely who sends the paperwork
the hotel cannot reconcile. HV does **not** become an e-invoice issuer (that legal role is unresolved,
M34); it is the layer that reconciles invoices that already exist.

**Why they keep buying — the month-end close.**
On the 3rd of each month, someone in housekeeping must close the linen and amenity account: par
count, laundry statement, supplier invoices, and what actually arrived. Today that is WhatsApp plus a
spreadsheet, and the number never balances. If HV is the only place where PO + delivery photo + count
+ invoice agree, the buyer returns every month because stopping means restarting the argument with the
laundry. That is the recurring event. **It is not a nightly plan** — the L0–L3 planning plane is
Proposed and shadow-mode only (ADR-0002); promising a nightly plan in an 8-week pilot would be a lie
that destroys the account in week 3.

**One-sentence wedge.** Housekeeping consumables (linen/terry, then cleaning chemicals) for
Egyptian-owned Red Sea groups of 3–12 properties, onboarded through their *existing* suppliers, sold
as a monthly reconciliation that makes the purchase record equal the tax record.

---

## 1. First 20 properties

### 1.1 Why this segment, on economics rather than market size

| Criterion | Red Sea all-inclusive housekeeping | Cairo 4–5 star F&B | Why it decides the wedge |
|---|---|---|---|
| Repeat procurement events/year | Linen at par weekly; chemicals weekly; amenities weekly | F&B daily, but already served | Frequency is the retention input |
| Incumbent strength | Weak: laundry outsourced, linen bought ad hoc, chemicals fragmented | Strong: Horeca Star / One Order / Mass Distribution already deliver consistent pricing with embedded financing (M04, M05) | Do not attack the strongest incumbent on day one |
| Cold chain | None | `temperatureReq` + `minExpiryDays` + FEFO are hard constraints (ADR-0002) | F&B is the highest-dispute, highest-failure surface |
| Spec comparability | GSM, size, cotton %, pack | Recipe/brand/grade variance | Comparable = provable price variance |
| Decision unit | One chairman/owner + group purchasing manager + FC | Brand standards, sometimes global contracts | Short cycle |
| Spend per room-night | Highest in the country (all-inclusive) | High | Same onboarding cost, more volume |

Cairo 4–5 star housekeeping was already **conceded** as unvalidated (G11). It is not re-asserted here.
`ASSUMPTION`: Egyptian-owned groups decide faster than international-brand-managed properties. This is
the load-bearing assumption of the sequence and is tested in week 1, not assumed in week 8.

### 1.2 Phase A — the first three properties (weeks 1–4, this is also the pilot)

Named long-list below is **public knowledge, not commitment**; ownership and property counts are
unverified except where marked. Selection is by filter, not by name, because I cannot verify ownership
from this tree.

**Entry filter (all four must hold):**
1. Egyptian-owned, single ultimate decision-maker (no international brand procurement policy).
2. ≥250 rooms, all-inclusive or half-board (linen burn per room-night is the value driver).
3. Laundry either outsourced to an industrial laundry or in-house with an industrial tunnel — a monthly
   laundry statement must exist, because that statement is the recurring hook.
4. A named Financial Controller who owns the housekeeping cost line (this is the person who feels the
   pain, not the GM).

| # | Candidate | Type | Rooms | Status |
|---|---|---|---|---|
| A1 | Desert Rose Resort, Hurghada | Independent, Egyptian | ASSUMPTION ~600 | Target |
| A2 | Titanic Beach Resort, Hurghada | Independent, Egyptian | ASSUMPTION ~400 | Target |
| A3 | A Pickalbatros single property (Hurghada or Sahl Hasheesh) — **one asset, not the group** | Egyptian group, 35 hotels / 16,000+ rooms | VERIFIED group scale | Target |

Rule: **never open with a group.** Open with one asset of a group, prove the close on that asset, then
ask for the group. Asking a 35-hotel chairman for a pilot before any evidence exists is how the
meeting ends in "send us a proposal".

**These are targets. Nothing here is signed, and no contact has been made.**

### 1.3 Phase B — properties 4–20 (weeks 5–24)

Five groups × four properties = 20. Ordered by approach cost, not by size.

| Order | Group | Basis | Properties to request | Route in |
|---|---|---|---|---|
| 1 | Pickalbatros | VERIFIED 35 hotels / 16,000+ rooms / Hurghada–Sharm–Sahl Hasheesh | 4 (expand from A3) | The property GM from Phase A sponsors internally |
| 2 | Sunrise Resorts & Cruises | ASSUMPTION: Egyptian-owned Red Sea operator | 4 | Industrial laundry operator introduction |
| 3 | JAZ Hotel Group (Travco) | HQ Travco Center, Sheikh Zayed — VERIFIED; Red Sea + Nile cruises | 4 | Linen supplier sales manager; HQ is 20 min from 6th of October supplier cluster |
| 4 | Pyramisa Hotels & Resorts | ASSUMPTION: Egyptian-owned, Cairo + Upper Egypt + Sharm | 4 | Financial-controller peer network (FCs move between groups) |
| 5 | Baron Hotels & Resorts | ASSUMPTION: Egyptian-owned, Cairo + Red Sea | 4 | EHA (Egyptian Hotels Association) working session |

### 1.4 Through whom — channel order

1. **Industrial laundry operators.** They hold the monthly statement the buyer cannot reconcile, they
   run trucks to every property, and linen loss is their dispute too. Highest-leverage intro in Egypt.
   `ASSUMPTION`: laundries will introduce because a clean count reduces their own disputes.
2. **Linen and chemical supplier sales managers.** They know the purchasing manager by name and want
   clean POs instead of WhatsApp. `ASSUMPTION` only — no supplier has been approached.
3. **Financial controllers.** The peer network is small, mobile, and motivated; the FC is the buyer of
   a reconciliation, the GM is not.
4. **EHA / hospitality supply exhibitions (Cairo, Hurghada).** For breadth later, not for the first
   three properties.
5. **PMS/ERP implementation consultants** (Opera installers). Not an intro channel — a *later*
   integration channel.

### 1.5 The first meeting — exactly what to ask for

Ask for data and a name, never for a purchase. Four asks, in this order:

1. *"Give us three months of housekeeping invoices — linen and chemicals — for two properties. Excel,
   PDF, or screenshots of the WhatsApp thread. Whatever you already have."*
2. *"Give us the linen par sheet or last physical count — even a photo of the book."*
3. *"Name the person who signs the housekeeping purchase order, and the amount above which they need
   a second signature."*
4. *"Give us written permission to import your existing suppliers' price lists into your private
   layer."*

Then the close, verbatim: *"In ten working days we return a report showing, per item, the price you
paid each supplier each month, and the gap between what you ordered, what arrived, and what you were
invoiced. If the report tells you nothing you did not already know, we leave and you keep the report."*

Why this works in Egypt: it costs the hotel no money, no IT ticket, no supplier change, and no
commitment. It converts a procurement sale into a diagnostic engagement, and the diagnostic output is
exactly the baseline the solver needs later.

---

## 2. Onboarding design — everything not strictly required is removed

### 2.1 Must supply (five items, nothing else)

| # | Item | Why it is load-bearing | If missing |
|---|---|---|---|
| 1 | 3 months of purchase invoices, 2 categories, ≥2 properties | This *is* the price baseline and the ETA cross-check | No baseline → no report → no pilot |
| 2 | Current supplier list + one contact per supplier | Routing POs; private-layer permission | Cannot place an order |
| 3 | One par sheet or physical count per property | The variance the buyer cannot compute | Reconciliation reported as `PHYSICAL_COUNT_PENDING` (labelled, not guessed) |
| 4 | Named money approver + threshold | Authority Matrix needs a real signatory (ADR-0002) | No approval → no PO |
| 5 | One receiver per property with a phone | Delivery photo + brand-check receiving is the product | No GRN → no match → no value |

### 2.2 Explicitly NOT required (removed from the onboarding script)

- **PMS/occupancy integration.** WAPE needs it later; the reconciliation does not. Demanding it is the
  single most common way this sale dies in an IT queue.
- **ERP/GL integration or bank statement.** Phase 3.
- **IT involvement, SSO, VPN, security review.** Nothing touches their network.
- **Training session, workshop, change-management programme.** A 20-minute call with the receiver.
- **Supplier change, exclusivity, or contract.** We import their suppliers.
- **Budget approval.** The pilot is free and we pay for it.

### 2.3 Time to first value

| Milestone | Target | Basis |
|---|---|---|
| Signed one-page data permission | Day 3 | ASSUMPTION: one signature, no legal review at this value |
| Invoices ingested + suppliers permissioned | Day 7 | File upload (the lowest-friction path already decided in `connector-ingestion-decision.md`) |
| First price-variance + receipt-gap report delivered | Day 10 | This is "time to first plan" for the pilot |
| First PO placed through HV | Day 14 | Requires receiver trained + one supplier live |
| First reconciled close (PO ↔ GRN ↔ invoice) | Day 21 | |
| First L2 weekly schedule in shadow mode | Week 9+ | Blocked by ADR-0002 approval + the V1 shadow gate. **Not promised to the hotel.** |

### 2.4 What makes week one successful

Week one succeeds if, and only if, all five are true for **one** property and **one** category (linen):

1. ≥90% of that category's invoices are in the system with supplier, date, amount, quantity.
2. At least one SKU shows a price variance ≥3% across two suppliers or two months — a number the FC
   did not know. (3% is the ADR-0002 price materiality threshold, reused here.)
3. One supplier has granted catalog permission in writing.
4. One receiver has submitted one delivery photo from a phone.
5. The exception queue has produced ≤5 alerts with ≥80% true positives.

If any of 1–4 fails, week one failed and the property is replaced — not rescued. Rescuing a stalled
onboarding is how an 8-week pilot becomes a 6-month pilot with one customer.

---

## 3. Retention mechanism

### 3.1 The recurring event that brings the buyer back

**Monthly linen & amenity close** — a real monthly ritual in every Egyptian housekeeping department,
because the laundry sends a statement and finance must pay it.

| What fires | When | Who it pulls back | Why it is automatic |
|---|---|---|---|
| **Exception queue** (short delivery, wrong brand/spec, price above last paid, invoice ≠ GRN) | Every delivery, same day | Receiver, then purchasing manager | An unresolved exception is money the FC will ask about |
| **Monthly reconciliation close** | Day 1–3 of each month | Financial Controller + purchasing manager | The laundry statement arrives whether they log in or not |
| **Par-level burn-down** (days of cover per SKU) | Weekly | Housekeeping supervisor | Running out of towels is a guest-visible failure |
| **Settlement calendar** (matched, due, approved-for-payment) | Weekly | FC | Cash planning |

The monthly close is the retention engine. The exception queue is the daily habit. **Neither requires
the planning plane.** The weekly L2 schedule (ADR-0002) is the month-4 upgrade that lifts retention
from "useful" to "load-bearing", and it is gated on V1 shadow mode: solver + auditor on real tenant
data, outputs labelled `INFERENCE`, auditor verdicts recorded, parent-child hashes consistent, **zero
unintended writes**. A green build does not pass that gate.

### 3.2 What would make them stop

| Churn trigger | Early warning | Prevention |
|---|---|---|
| Our record contradicts the supplier's statement and we cannot adjudicate in 48h | Two open disputes >48h | Neutral adjudication protocol; we never take a side by default; append-only evidence |
| We ask them to change supplier before the record is proven | "Can you get us a better price on towels?" in week 2 | Refuse. Prove the record first; alternatives only after 3 closes |
| Manual capture decays | Invoice count per week falls below 80% of week 3 | One named ops person per property; WhatsApp intake, not a portal |
| Alert fatigue | True-positive rate <60%, or >8 alerts/property/week | Tune to the 3% / `countTolBps` thresholds; suppress repeats |
| Finance cannot tie it to the GL | FC asks "which GL account is this?" and we cannot answer | Map to their chart of accounts in week 2, not month 4 |
| The purchasing manager feels deskilled | Acceptance of our proposals <70% | Keep them supervisory: flag, pause, simulate (ADR-0002), never a rubber stamp |
| Neutrality is compromised | A group asks for supplier rebates from HV | Decline in writing. A paid-for-ranking platform loses the FC's trust permanently |

---

## 4. Supplier acquisition

### 4.1 Category order and why

| Order | Category | Cluster | Reason it is first | Reorder cadence |
|---|---|---|---|---|
| 1 | **Linen & terry** (bed linen, towels, bath mats) | 10th of Ramadan (candidate: Egyptian Linens Co — repo seed, unverified) | Highest burn, simplest spec, no cold chain, one decision per PO, and linen loss is the buyer's chronic argument | Weekly at par; replacement cycle quarterly |
| 2 | **Cleaning chemicals** | 6th of October (candidate: Nile Chemicals — repo seed, unverified) | Dosing + SDS; fragmented vendor base = provable price variance; consolidates across properties | Weekly |
| 3 | **Guest amenities** | Mixed | Brand-standard locked, per-unit cheap, logistics-heavy; only after 1–2 prove the record | Weekly |
| — | **F&B — deliberately not first** | — | HORECA distributors already deliver consistent pricing with embedded financing (M04/M05 — VERIFIED), and cold chain adds `temperatureReq`, `minExpiryDays`, FEFO hard constraints plus the largest dispute surface | Daily |

Note: cluster factory counts conflict in the sources (6th of October 1,853; 10th of Ramadan 2,997 vs
5,083 — M25). These are planning inputs, not verified density (G17 REJECTED). Supplier density is
confirmed by walk-in verification, not by citation.

### 4.2 The promise that gets a supplier to list

Do **not** promise reach. Their catalogue is already public (M05 — VERIFIED: Mass Distribution, Shahed,
MTS, Horeca Star, El Sherif all publish HORECA catalogues). Promising "new demand" to a supplier who
already has a public catalogue reads as amateur.

The honest promise, in their language:

> *"We will not sell you demand. We give you a confirmed PO with a delivery window, a delivery photo
> at the door, and an invoice matched to it within 24 hours — so your collection conversation starts
> from agreement instead of argument. It is free, there is no exclusivity, and the permission is
> revocable in writing at any time."*

Supporting terms (all from `docs/partner-pitch-hv.md`, which is the existing approved framing):
price list in Excel/PDF, no API on day one, brand and price stay theirs, no cross-supplier price
exposure, no bypass to their customer, no setup fee.

**What we cannot promise:** early payment. `chv000` is a referral code, there is no funder facility, and
the 48-hour clock only starts after an active facility exists (G12 — VERIFIED). Saying otherwise in a
supplier meeting is the fastest way to lose the supplier permanently.

### 4.3 The fee conversation — script

Fee basis is an owner decision that is not made: 2% is in documents, 0.5% in code, and
`chargeable: false` in `lib/fintech/fee-math.ts`. So the fee conversation today is disclosure, not
collection.

> **Supplier:** *"What does it cost?"*
> **HV:** *"Nothing today. There is no fee on the pilot and we are paying for it. Before you list
> anything chargeable we will tell you the exact percentage, in writing, on one page — and you decide
> then. If the fee makes your net worse than the channel you already have, you leave and we do not
> contest it."*

> **Supplier:** *"So what's the catch?"*
> **HV:** *"You send us your price list and you honour the delivery window you confirmed. If you
> can't honour it, say so in the app and we re-plan — the one thing that ends the relationship is
> silence."*

> **Supplier:** *"Will the hotel see my price?"*
> **HV:** *"Your price is visible to the hotel buying from you. It is never visible to another
> supplier, and we never sell your price data."*

> **Hotel:** *"What do I pay?"*
> **HV:** *"Nothing in the pilot. When there is a fee, it is charged on completed orders, and we will
> show you the saving before we show you the invoice. If the saving is smaller than the fee, you do
> not pay."*

---

## 5. The 8-week pilot

### 5.1 Design

- **Scale:** 3 properties (Phase A), 2 categories (linen, chemicals), ≤6 suppliers, 1 ops person per
  property, 1 HV field operator covering all three.
- **Surface:** because `app/(dashboard)/` contains only `admin/`, there is no rendered hotel console.
  The pilot therefore runs on a **human-grade fallback**: one WhatsApp number per property for photo/PDF
  intake and the exception queue, plus one weekly PDF and one monthly close pack. This is not a
  compromise invented for the pilot; the PRD already specifies a WhatsApp/email relay for partners with
  no API. The hotel-facing console is a parallel build track and must pass the browser gate (V0) before
  it replaces the fallback.
- **Money:** the pilot is free. `chargeable: false`. Nobody is invoiced.
- **Funder and ETA:** out of the pilot's success criteria. `chv000` stays labelled a referral. ETA is
  used as a reconciliation cross-check on invoices that already exist, never as an HV-issued document.

### 5.2 Week-by-week

| Week | Owner | Deliverable | Gate |
|---|---|---|---|
| 1 | BD lead | Entry filter applied; 3 targets selected from the long-list; ownership verified in person | 3 properties meet all 4 filter criteria |
| 1–2 | BD + field ops | Four asks per property (invoices, par sheet, approver, supplier permission) | Signed one-page data permission at ≥2 of 3 properties |
| 2 | Field ops | Ingest 3 months of invoices; supplier permission captured in writing | ≥90% of linen invoices ingested for property 1 |
| 3 | Field ops | First price-variance + receipt-gap report delivered to the FC | **≥1 variance ≥3% the FC did not know**, at 2 of 3 properties |
| 3–4 | Field ops | Receiver trained (20 min); first PO placed through HV | ≥1 real PO placed, not a test order |
| 4 | BD lead | **Mid-point review** | See kill criteria — any failed gate stops the pilot here |
| 5–6 | Field ops | Delivery photo + brand-check receiving live; invoice match live; exception queue tuning | ≥80% exception true-positive rate; ≤8 alerts/property/week |
| 7 | Field ops | First monthly close pack: PO ↔ GRN ↔ invoice ↔ payment status, per property | ≥95% of invoices matched within 48h |
| 7–8 | BD lead | Shadow-mode attempt (if ADR-0002 is approved) | V1 gate: auditor `VERIFIED` ≥95%; parent-child hashes consistent; **zero unintended writes** |
| 8 | BD lead | Paid-conversion conversation, with evidence, at the group level | ≥2 of 3 properties meet all success criteria |

### 5.3 Success criteria (all six, at ≥2 of 3 properties)

| # | Criterion | Threshold | What it proves |
|---|---|---|---|
| 1 | Invoice capture | ≥90% of category invoices ingested for 3 consecutive weeks | Onboarding is not manual labour that decays |
| 2 | Reconciliation integrity | ≥95% of invoices matched to PO + GRN within 48h | The record is trustworthy |
| 3 | Exception quality | ≥80% true positives; ≤8 alerts/property/week | The queue is signal, not noise |
| 4 | Habit | Purchasing manager or FC opens the queue ≥4 days/week (instrumented, not self-reported) | Retention exists before the plan exists |
| 5 | Repeat behaviour | **≥2 repeat orders per property in weeks 6–8** | The floor from G09, now measured rather than asserted |
| 6 | Value | ≥1 `CALCULATED OPPORTUNITY` with published methodology, and ≥1 order where HV's record changed what the hotel would have paid or accepted | The FC has something to show the owner |

Criterion 5 is the direct answer to "why would they keep buying": repeat ordering inside a *free*
pilot, before any fee exists, is the only honest evidence that the behaviour is real.

### 5.4 Kill criteria (stop, do not rescue)

1. **Week 2:** fewer than 2 of 3 properties return the four asks → onboarding is too heavy to scale;
   redesign or stop.
2. **Week 3:** no price variance ≥3% found at 2 of 3 properties → we have no value proposition; stop.
3. **Week 4:** first PO not placed at 2 of 3 properties → the execution loop is not usable; stop.
4. **Week 6:** exception true-positive <60% → alert fatigue will churn the account; stop.
5. **Week 6:** usage <2 days/week at 2 of 3 properties → no habit; stop.
6. **Week 7:** invoice match <90% → the close cannot be produced; stop.
7. **Any week:** two disputes unadjudicated >48h → trust is gone; stop.
8. **Any week:** a property reverts to WhatsApp-only for two consecutive weeks without explanation →
   count as churn; two of three → stop.
9. **Cost:** >12 person-days of HV time per property to first reconciliation → it cannot reach 20
   properties; stop and re-engineer.
10. **Neutrality:** any group demands supplier rebates or paid ranking from HV → decline; if the demand
    persists, stop. A compromised neutral platform is worth zero.

### 5.5 Conversion to paid (defined now, charged later)

Paid conversion happens at the **group** level, after week 8, and only when: (a) 2 of 3 properties pass
all six success criteria, (b) `chargeable` has been authorised by the owner with one signed rate at or
below the 2.5% ceiling (E18), and (c) a written per-order saving is larger than the fee. Until all
three hold, the pilot extends free — invoicing a hotel that has not seen a saving is how the reference
is lost before it is ever given.

---

## 6. Objections and honest answers

**"We already have suppliers."**
So do we — yours. We import them, with your written permission, into a private layer only you can see.
The first thing we do is prove you are paying three different prices for the same towel and receiving
short deliveries you never recorded. If we ever ask you to drop a supplier before that proof exists,
fire us. We never approach your suppliers behind your back; the relationship stays yours.

**"Our ERP does this."**
It records what you were invoiced. It cannot see what arrived. Unless a storekeeper typed 40 towels
short into the system, your ERP shows a complete delivery, which is why the month-end variance keeps
reappearing. We add two things your ERP does not have: delivery evidence at the door (photo, timestamp,
receiver) and cross-property price comparison for the same SKU. And we do not replace the ERP — later
we read it. Honest caveat: hospitality P2P suites with ordering, approvals, inventory, invoices and
e-invoicing already exist globally (FutureLog, with a Dubai case study — VERIFIED). We are not claiming
nobody does this; we are claiming nobody does it against Egyptian supplier clusters and ETA invoices.

**"Why would I pay?"**
You do not, in the pilot. There is no chargeable fee in the product today. You pay when the record
saves more than it costs, we show you the number first, and if the saving is smaller than the fee you
do not pay. The fee will be on completed orders, at or below 2.5%, and disclosed on one page before
anything is billable.

**"Who else uses this?"**
Nobody yet. There is no signed hotel, no signed supplier, no funder facility and no live ETA
submission. If a vendor tells you otherwise about us, ask them for the name — they will not have one.
You are being asked to be first, which is why the pilot is free and why the report is yours to keep
either way.

**"Send us a proposal."**
There is nothing to propose yet. Give us the invoices and we will return a report in ten days; if it is
useful, we write the one-page pilot agreement, which is shorter than the proposal would have been.

**"Our suppliers won't use a new system."**
They will not. They will answer a WhatsApp message that contains a confirmed PO with a delivery window,
because that is what they already do — minus the negotiation. Our field operator does the data entry;
the supplier's only obligations are "confirm the window" and "send the invoice".

---

## 7. Assumptions register

| # | Assumption | Why it is unverified | How the pilot tests it |
|---|---|---|---|
| 1 | Egyptian-owned groups decide faster than brand-managed properties | No repo or external evidence; G13 (decision unit) is unverified | Week 1: count signatures actually required to release invoices |
| 2 | Industrial laundries will introduce HV to properties | No conversation held; no laundry named | Week 1–2: two introductions attempted, one closed |
| 3 | 3 months of invoices exist in a retrievable form | Deposit on legacy behaviour; no evidence | Week 2: invoice capture ≥90% |
| 4 | Linen shows ≥3% price variance across suppliers | Not measured; no Egypt-specific price data in repo | Week 3: variance found at 2 of 3 |
| 5 | Receivers will submit a delivery photo on a phone | Behavioural; untested | Week 5: ≥80% of deliveries have photo evidence |
| 6 | A monthly close is a real ritual at these properties | Inferred from laundry statements existing; not observed | Week 7: close pack produced and used |
| 7 | Suppliers will accept 24h invoice matching as a benefit | Not tested; suppliers unapproached | Week 6: ≥4 suppliers live and confirming windows |
| 8 | A free pilot converts to paid at a defensible fee | `chargeable: false`; fee basis undecided (G18/E18) | Post-week-8 only; not a pilot criterion |
| 9 | Red Sea density justifies the field-operator cost | Cluster counts conflict (M25) and G17 was rejected | Cost kill criterion: ≤12 person-days per property |
| 10 | ETA invoices exist to reconcile against | M10/M12 verified that the mandate exists; no hotel's invoices inspected | Week 2: check whether invoices carry a UUID |
| 11 | Hotel expects a nightly plan | It does not today; ADR-0002 is Proposed | We do not promise it; offered as a month-4 upgrade only |

## What this plan does not have, on purpose

No named contact at any hotel, supplier, laundry, association, ERP vendor or funder. No LOI. No pilot
commitment. No funder facility. No fee. No revenue projection. No claim that HV is unique — the
incumbent distributors, the public HORECA catalogues and the global hospitality P2P suites are all
acknowledged above, because a GTM plan that needs those facts to be false is a plan that will fail in
the first meeting.
