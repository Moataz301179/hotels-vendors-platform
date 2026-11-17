# HOVIN — Autonomous Catalog & Supplier Flow

**Purpose:** define the operating loop HOVIN must run, and map the installed agent skills to each
stage so implementation follows one coherent system rather than ad-hoc scripts.
**Audience:** Codex / implementation agents working on HOVIN.
**Status:** design alignment. No application code changed by this document.

---

## 1. The catalog is the product

The "catalog" is not a scrape output or a spreadsheet import. It is the platform's core asset and
the thing every other flow depends on:

```
catalog item → RFQ → quote → order → receiving → GRN → invoice → factoring
```

If the catalog carries a wrong unit, a stale price, or a supplier that cannot deliver to Hurghada,
every downstream record inherits the error. So the catalog must be **structured, sourced, dated,
confidence-scored and reversible**. Nothing reaches a hotel as a live offer until a supplier has
confirmed it and the platform has validated it.

**One canonical model. No second catalog.** Every import, scrape or supplier upload writes into the
same product/supplier tables with `source`, `confidence`, `status`, `valid_from`, `valid_until`.
Research data is labelled research; it is never presented as a binding offer.

---

## 2. The loop

```
A. Ingest        →  B. Enrich      →  C. Qualify     →  D. Reach out
   supplier files     normalized item     supplier        targeted cadence
   + web research      + attributes        scorecard       by category × zone
                                                                  ↓
G. Monitor       ←  F. Publish     ←  E. Onboard
   price/stock         live listing      documents, KYC,
   refresh, retire     (human-approved)  terms, pilot order
```

Each stage has an owner, an automation level and a human gate.

| Stage | Automation | Human gate |
|---|---|---|
| A. Ingest | automated extraction + dedupe | source approval |
| B. Enrich | automated descriptions/attributes/images | spot-check sample |
| C. Qualify | automated scorecard | scorecard weights approved |
| D. Reach out | automated cadence + personalization | message copy approved once |
| E. Onboard | automated checklist + document parsing | activation + credit limit |
| F. Publish | automated publish when gates pass | supplier confirms price/stock |
| G. Monitor | automated staleness/expiry | removal of disputed items |

---

## 3. Stage detail

### A. Ingest

Sources, in priority order:

1. Supplier price lists (PDF / XLSX / CSV / WhatsApp image).
2. Supplier self-serve upload (later).
3. Web research and directory data (Firecrawl / agent-reach) for **discovery only**, never as a
   live price.
4. Hotel demand signals (RFQs, repeat orders) to prioritise which items to source next.

Rules:

- Keep the raw source file and a hash; every field traces back to it.
- Deduplicate on `supplier_id + supplier_sku`, then on normalized name + pack size.
- Reject rows without unit, pack size or price basis. A price without a unit is not a price.
- Firecrawl is currently at 0 credits (resets 2026-12-01); use the browser research skill or manual
  upload until then.

### B. Enrich — `product-content-enrichment`

Use it to:

- generate plain, factual descriptions (no invented claims, no fake certifications);
- extract attributes (material, size, pack, storage, handling, category);
- tag images and map them to the item;
- map supplier language (Arabic/English) to the five platform categories: **F&B, Consumables,
  Guest Supplies, FF&E, Services**.

Output per item: name, description, category, subcategory, unit/UOM, pack size, price, currency,
VAT treatment, lead time, minimum order, delivery zones (Sharm / Hurghada / Cairo / Alexandria /
North Coast), ETA e-invoice readiness, image, confidence.

### C. Qualify — `supplier-recommendation`

Score every candidate before outreach, not after. Suggested dimensions (weights approved by the
owner, not hard-coded):

| Dimension | What it checks |
|---|---|
| Category fit | can supply the exact SKUs, not a vague category |
| Price competitiveness | against the current catalog and public benchmarks |
| Capacity | can serve 100–500-room properties, multiple outlets |
| Compliance | commercial registration, tax ID, ETA e-invoice capability |
| Logistics | delivers to the Red Sea zone; cold chain where needed |
| Risk | ownership/credit signals, dispute history |
| Responsiveness | reply time in first contact |

Only candidates above the threshold enter outreach. Rejections are logged with the reason — that
log is how the scorecard improves.

### D. Reach out — `sales-outbound-sequence`

- Segment: category × zone × compliance readiness. Never one generic list.
- Cadence: email/WhatsApp/phone mix, 5–8 touches over 2–3 weeks, explicit stop rules, recycle after
  90 days. Commit to the metric thresholds before launch.
- Personalization: reference a real demand signal ("hotels in Hurghada are ordering X") rather than
  a template.
- Handoff: a reply moves the supplier to qualification, not to onboarding. Qualification is a gate,
  not a formality.

### E. Onboard — `marketplace-building` + `b2b-commerce`

Use `marketplace-building` for the platform mechanics (multi-vendor structure, onboarding, commission
and payout rules) and `b2b-commerce` for the wholesale mechanics HOVIN actually sells:

- company accounts with per-hotel credit limits (Net-30 / Net-60);
- custom price lists per hotel/chain;
- quote-to-order workflow;
- purchase orders and invoices;
- net terms and the factoring hand-off.

Onboarding checklist:

1. Legal identity and documents (registration, tax card, ETA e-invoicing readiness).
2. Bank and settlement details.
3. Catalog import and QA (items, units, prices, lead times, zones).
4. Credit terms and limit (human approval).
5. Pilot order with a real hotel.
6. Training and escalation contact.

Success = **first live listing**, then **first delivered and accepted order**. Signup is not
onboarding.

### F. Publish

A listing goes live only when:

- supplier confirmed the price and stock window;
- unit, pack and delivery zone are valid;
- ETA invoicing status is known;
- the item passed the catalog QA sample;
and a human (or a pre-approved rule) released it.

### G. Monitor

- Price validity windows; auto-flag stale items.
- Stock/lead-time refresh cadence by category (fresh food faster than FF&E).
- Remove or quarantine disputed items immediately.
- Feed outcomes back into the supplier scorecard (fill rate, rejection rate, on-time delivery).

---

## 4. The agent swarm — `multi-agent-orchestration`

Use a **hierarchical orchestrator** with specialised agents, not one general agent doing everything.
The orchestrator owns the loop; agents own a stage; humans own the gates.

```
Orchestrator
├── Demand analyst        — reads RFQs, orders, seasonality (Oct–Apr high season)
├── Sourcing scout        — finds candidate suppliers/items per category × zone
├── Catalog QA agent      — normalises units, dedupes, flags missing fields
├── Supplier qualifier    — runs the scorecard, writes the rejection reason
├── Outreach agent        — builds the cadence, personalises, logs replies
├── Onboarding coordinator— checklist, document parsing, pilot-order tracking
└── Compliance agent      — ETA e-invoice readiness, RBAC/tenant boundaries, evidence
```

Tailoring by target user:

| Target | Agent emphasis |
|---|---|
| Coastal hotel buyer (Sharm/Hurghada) | demand analyst + catalog QA; fast, unit-true items |
| Food & beverage supplier | outreach + onboarding; cold chain, lead time |
| Consumables/linen supplier | onboarding + monitor; repeat-order reliability |
| FF&E supplier | qualification + quote workflow; capital purchase, longer cycle |
| Carrier / Shark-Breaker | logistics agent; consolidation windows, zones |
| Funder / factoring | compliance agent; evidence, invoice validity, no auto-release |

Orchestration rules:

- Parallelise discovery and enrichment; keep qualification, publication and credit decisions
  sequential with human gates.
- Consensus for anything that touches price or eligibility; never let one agent publish a binding
  offer.
- Every agent action writes an audit entry: actor, input, output, confidence, decision.
- Failure path logs the mandatory disclaimer: *"Restaurants for E-Marketing operates strictly as a
  technical data orchestrator. Zero liability for counterparty collection defaults."*

---

## 5. Guardrails (non-negotiable)

- **Anonymous procurement:** supplier identity, private commercial data, source URLs and binding
  offers stay hidden until the authorized execution stage.
- **No fabrication:** research data is labelled; empty states are shown as empty, never filled with
  synthetic listings.
- **RBAC isolation:** hotel scope and supplier scope never leak into each other.
- **ETA compliance:** an item that cannot produce a compliant e-invoice is flagged before it is
  promoted.
- **Human gates:** supplier activation, credit limits, price publication, and any funding release.
- **Reversibility:** every automated import can be rolled back by source file/hash.

---

## 6. KPIs

| Stage | Metric |
|---|---|
| Ingest | rows accepted / rejected, duplicate rate |
| Enrich | catalog completeness %, items with image + attributes |
| Qualify | candidates above threshold, rejection-reason mix |
| Reach out | reply rate, qualified rate, touches to first reply |
| Onboard | time to first listing, time to first order, document cycle time |
| Publish | live items per category × zone, stale-item rate |
| Operate | fill rate, on-time delivery, rejection rate, repeat-order rate |

---

## 7. Implementation notes for Codex

- Reuse the existing v2 API and Prisma models; do not add a parallel catalog store.
- Suggested additions if missing: `source`, `sourceRef`, `confidence`, `status`, `validFrom`,
  `validUntil` on catalog items; `qualificationScore`, `rejectionReason`, `onboardedAt` on suppliers.
- Keep the mobile app read-only for catalog data; it consumes the same API.
- The receiving/GRN flow must not depend on catalog fields that are still research-grade.
- Do not call Firecrawl until credits reset; route discovery through the browser research skill or
  manual upload.

---

## 8. 30-day rollout

| Week | Scope |
|---|---|
| 1 | Canonical catalog schema, ingest pipeline, QA dashboard, 50 real items |
| 2 | Supplier list + scorecard, first outreach cadence to 30 candidates |
| 3 | Onboarding checklist, 5 pilots, first live listings |
| 4 | Swarm orchestrator, monitoring/refresh, outcome feedback into scorecard |

The loop is working when a hotel can order a live, unit-true item from a supplier who was discovered,
qualified and onboarded through this flow — and the delivery is received without a manual chase.
