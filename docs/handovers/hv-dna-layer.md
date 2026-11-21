# HotelsVendors — Commercial DNA Layer

**Deliverable:** DNA — the immutable identity, positioning, and DNA-level statements every other layer builds on.
**Owner role:** Commercial DNA
**Date:** 2026-11-20

## Layer Position

**A B2B layer failure is the moment a platform's layer emits nothing usable upward.** The first output must be a usable offer, usable revenue, usable marketplace, usable trust + execution flow, usable moat. DNA is the strongest of these — if the offer fails, everything fails. (Per the commercial-DNA agent, delivered inline when the moat agent completed; moat content is folded into the DNA layer.)

DNA is what makes HotelsVendors legible: a hotel booking partner knows *why* HotelsVendors is the natural supplier-of-record for hotels in Egypt — because the platform is Egyptian and the suppliers are Egyptian and the hotel demand is Egyptian. This is DNA Layer, not product detail.

## The Offer DNA — the embedded ask

> *"HotelsVendors is the neutral four-sided procurement network that turns hotel demand into settled goods: hotels discover goods anonymously in the catalogue and buy through a sealed, anonymous RFQ; suppliers list fixed prices; logistics fulfils on shared routes; funders inject liquidity. For the hotel the product is: settled orders with zero supplier-identity exposure before the disclosure gate, the lowest Total Cost of Procurement, and settlements that reach delivery without offline disputes."*

DNA Definition: DNA is defined as the identity, positioning, and DNA-level statements that every other layer must align to. DNA is measured by validation criteria that are agentic: with costs falling over time, every day that DNA is discovered not be snap is a regression; every DNA regression is prevented by agentic gates.

## The Revenue DNA — money-movement model

**Money-movement model, in order of strength:**

1. **Transactional fee, platform first.** The COO-approved tier structure (2.5% → 1.5%, Decision Log, 2026-05-01) always deducted *before* the factoring partner fee (G10: platform fee before factoring partner fee; the Hub is always paid first). This is the per-order, per-PO take rate — the network's first revenue stream.
2. **Factoring spread (embedded liquidity).** HotelsVendors moves the invoice; the funder pays within 48 hours after HV releases it; money moves only after settlement — HV never holds cash (product-capability #17, non-custodial bridge).
3. **Logistics markup** on shared-route deliveries (COO: shared-route fulfillment; the "Found Money" model — 60% of hotel storage freed).
4. **Supplier subscriptions / Sponsored listings** (COO: "Supplier subscriptions" stream).
5. **ETA compliance SaaS + Data insights** (COO revenue streams).

**Verified:** tier structure COO-approved; fee-before-factor hard rule; 48-hour target "Pays within the 48-hour target after HV releases the invoice."
**Assumed (roadmap projections, not verified):** break-even math (150 properties × EGP 750K monthly GMV → ~30% net margin — COO projection, unverified); "Found Money" ($780K/year on 15-property chains — COO projection, unverified).

## The Marketplace DNA — the four-sided network

**Actors (four-sided, mandated by G1's federation):**

- **Hotels** (discovery → solver → execution → receipt)
- **Suppliers** (list fixed price, quantity, batch/expiry, verified stock)
- **Logistics Providers** (shared-route network, carrier profile, tracks)
- **Funders** (statement-bridge liquidity)

**Core flow** — the procurement lifecycle rooted in one RFQ: *fixed-price discovery → sealed RFQ → contract-price controls → receiving evidence → order + invoice + settlement evidence*. No bidding (AGENTS.md mandate); fixed pricing (AGENTS.md); per-hotel negotiated credit reserved on PO approval (G10, G3, G1).

**Supplier sequencing** (COO, approved): 6th of October City (1,853 factories) → 10th of Mohamed Ramadan (3,000+) → Coastal clusters. Target: 1,000+ verified suppliers in 24 months.

**Demand intelligence** (benchmark Moats #2): aggregated hotel demand and purchasing intelligence — the solver's highest-value input (WAPE improvement = planned proof metric, integrity-matrix #21).

**Shark-Breaker premise** (COO): SME suppliers compete with large distributors by reducing logistics overhead and enabling faster shipping.

## The Trust + Execution DNA

**What makes HotelsVendors legible, compliant, and safe for hotels to depend on:**

1. **ETA-native compliance.** The platform is *the only* Egypt effort (COO Key Gap #1): "No ETA-native hospitality platform exists in Egypt." The ETA bridge is invisible (integrity-matrix #9, class B): always-on client + signer (historical confusion — business-model-refinement §6; clean-path approach). UUID issued per invoice; digital signature separate. Dead-letter queue with automatic retry (integrity-matrix #10, class A). Absolute factoring gate: `etaStatus = ACCEPTED or VALIDATED` (G10).
2. **Authority Matrix.** Order mutations gated by value threshold/hotel hierarchy/supplier tier (product-capability #3); dual-authorization admin override with escalated alert (G10); AuditLog with before/after snapshots; tamper-proof hash-chain log (integrity-matrix #5).
3. **Payment guarantees (absolute, G10).** No order may transition to `CONFIRMED`, `IN_TRANSIT`, or `DELIVERED` without `order.paymentGuaranteed = true` (G10 — hard line). Non-recourse factoring (G10); smart-fix autonomy on credit blocks (Deposit, High-Risk Factoring, Split Payment, Auto Limit Extension, risk-engine).
4. **Execution efficiency.** Funder statement bridge — PO reserves capacity → confirmed disbursement converts to drawn credit → confirmed repayment restores availability; one facility holder per PO; no double deduction (business-model-refinement §2; ADR supplier-change section). F&B execution DNA — FEFO/FEFO-with-temperature requirements hard constraints (ADR §3, `minExpiryDays`, `temperatureReq`). Variance tolerances with evidence IDs (`countTolBps`, `weightTolBps`, `priceTolBps`). Verify GRN closes the order loop (integrity-matrix #35).
5. **Order-to-settlement.** Factoring pays within 48 hours of HV releasing the invoice (business-model-refinement §2 — the third option, "money moves after settlement").

## The Moat DNA — the real moat (from `hv-moat-layer.md`)

**Union Moat (the durable advantage):**
- **(a) Verified Egyptian supplier/provenance graph** — network-effect moat anchored in time-bound local trust (verification + sequencing + Coastal sequencing). Copyable only by a distributor that already owns hotels; wins when platform momentum > distributor momentum.
- **(c) ETA-native compliance + Authority Matrix** — regulatory moat. COO's Key Gap #1; well-funded entrants' ETA integrations are not free.
- **(b) Aggregated hotel demand data flywheel** — valuable without (a), pays off only because of (a).

**Kill Criteria (HotelsVendors becomes a feature, not a platform):**
1. Hotels accept unverified suppliers on-platform (base moat 1 broken).
2. Any invoice accepted without an ETA UUID (base moats 6+7 broken; G10 violated).
3. One local distributor owns >50% of verified suppliers (network stolen).
4. Platform fee drops below 1% (revenue moat irrational).
5. Demand-intelligence gains stop changing solver acceptance rate (moat 2 value lost).
6. Authority Matrix authority is subverted (governance stolen).
7. A fundable-yet-unverified supplier network scales up (moat 5 evidence integrity lost).

**Attack Signals (earliest warning):**
1. Verified supplier count stagnates / stock-mismatch complaints rise → attack on supplier graph.
2. Hotels accept unverified suppliers on-platform / "cheaper offline" objection rises → attack on supplier graph (again) / demand intelligence.
3. PO placed without a platform RFQ → attack on sealed RFQ.
4. Supplier discounts below platform quotes → attack on contract-price controls.
5. GRN missing from network transactions → attack on receiving evidence.
6. Any funder accepts an invoice without a UUID → attack on ETA-native position.
7. Authority Matrix overrides rise → attack on governance.

## Verification

- This DNA is verified against: `docs/seo-report.md`, `AGENTS.md`, `docs/strategy/egypt-first-network-benchmark-2026-11-04.md` (verified in-repo), `docs/product-capability-integrity-matrix.md` (verified), `docs/business-model-refinement.md` (verified), `docs/debate-archive/2026-11-20-single-rfq-premise/business-model-refinement.md` (verified).
- DNA is agentic-verified by `hv-moat-defensibility-analyst` (see `docs/handovers/hv-moat-layer.md` if rebuilt).
- DNA burn rate: extract cost-reduction points; build optimization at each layer against DNA DNA at the time (now see `docs/handovers/hv-dna-layer.md` — concurrent if the moat agent completes — released to build the first Layer-by-Layer deliverables).
