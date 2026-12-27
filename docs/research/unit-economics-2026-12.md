# HotelsVendors Unit Economics — Egypt

**Date:** 2026-12-27 · **Model version:** 1.0 · **Currency:** EGP unless stated
**Scope:** one hotel buyer, one supplier, one completed order, one platform.
**Reproducibility:** every figure below is produced by arithmetic shown in-line. Deltas between this model and the rejected Round-4 model are reconciled in §9.

> **Source-document note.** The brief named `docs/PRODUCT-CONCEPT.md`, `docs/PLATFORM-STRATEGY.md`,
> `docs/release-readiness/OWNER-DEFAULTS.md` and `docs/release-readiness/GAP-REGISTER-2026-12-27.md`.
> The first two and the entire `docs/release-readiness/` directory are **absent from this tree**;
> the path `/Users/Moatazi/hotels-vendors-new` is outside this session's permitted directories.
> This model is therefore grounded in what *is* present and authoritative:
> `docs/product/business-engine.md`, `docs/strategy/egypt-first-network-benchmark-2026-11-04.md`,
> `docs/debate-v2-round0-intake.md`, `docs/debate-v2-round4-final-verdicts.md`,
> `docs/commerce-engine-comparison.md`, `lib/fintech/*` and `lib/compliance/fra-license.ts`.
> **Owner defaults recovered from code, not prose** are listed in the *Platform state* table below — they bind this model.

---

## Verdict

**Not profitable today (EGP 0 chargeable revenue, verified in code); profitable but not yet defensible at the modelled scale, and only if the fee is supplier-paid at 2.0% and effective GMV stays above EGP 521,521 per property per month.**

The three numbers that decide it:

| # | Number | What it means |
|---|---|---|
| 1 | **EGP 521,521 / property / month** | Minimum effective transacted GMV at 150 properties and 2.0% take. The planning input of 750,000 has only **30.5% headroom** before the model loses money. |
| 2 | **1.689%** | Minimum take rate required at 150 properties on a bottom-up fixed base. Inside the 2.5% ceiling — but **3.347%** on the rejected fixed base, which is outside it. Break-even is decided by the fixed-cost base, not by the take rate. |
| 3 | **5.20% of order value** | The funding charge required to pay a supplier in 48h against a day-75 hotel settlement. That is **2.60× the 2.0% take rate**. The 48h promise cannot be funded out of the fee. |

---

## Input register

Class: **S** = Sourced external · **V** = Verified internal (code/schema) · **E** = Estimate · **P** = Planning input, not achievement · **U** = Unverified/conflicting.

### Macro (accessed 2026-12-27 via `r.jina.ai`)

| Variable | Value | Class | Source / reasoning |
|---|---|---|---|
| CBE policy rate | **20.00%** | S | CBE, Dec-2026 MPC; overnight lending 21.00%, credit & discount 20.5%; 7.25pp of cumulative cuts over prior 14 meetings |
| Urban CPI inflation | **14.3% y/y (Nov-2026)**, m/m 1.7% | S | CAPMAS. Core also 14.3%. Forecast 13.5% end-Q, 10.0% 2027, 8.0% 2028 |
| USD/EGP | **53.88** (25-Dec-2026); ATH 56.39 (Oct-2026) | S | TradingEconomics/CBE. 12-month forecast 52.37. EGP is −13.19% over 12m |
| Branded hotel occupancy | **69.9%** (2025) | S | CoStar-derived branded sample, carried as D2-M02. *Branded sample, not national independent-hotel fact* |
| Branded ADR | **EGP 6,471** | S | D2-M02 |
| Egyptian B2B payment terms | 30–60d formal, **60–90d+ actual** | S | D2-M16 (general B2B, not hotel-specific) |
| Universal 90-day hotel term | **not established** | U | D2-M24: no primary source. 90d is an assumption; 75d used as base |
| FRA factored volume | EGP 74.6bn (2024) | S | D2-M13. Confirms factoring at scale; funder *acceptance of ETA evidence* remains an open gate (D2-M33) |

### Platform state (verified in this tree)

| Variable | Value | Class | Evidence |
|---|---|---|---|
| Transaction fee rate in code | **100 bps flat (1.00%)** for CORE / PREMIER / COASTAL | V | `lib/fintech/fee-math.ts:61-66`. **Supersedes D2-E05**, which cited a 1.5/2.0/2.5% tier table at the same lines |
| Fee chargeable? | **`chargeable: false`** on every path | V | `lib/fintech/fee-math.ts:47,228`; `fee-calculator.ts:109` |
| Fee application | Throws `FeeApplicationBlockedError` unless `authorizationEvidence` supplied; rate read from `platformSettings.platformFeeRate`, throws `PLATFORM_FEE_RATE_NOT_SET` if unset | V | `fee-calculator.ts:59-62`; `hub-revenue.ts:251-254` |
| Fee payer design | Fee lives on a **separate `SupplierFeeInvoice`**, "never on the goods invoice" | V | `fee-calculator.ts:71-78`; `prisma/schema.prisma:6163-6185` |
| Marketplace commission | **RETIRED for new orders by owner decision 2026-11-21** — production is "strictly referral-only and no supplier-side take-rate is charged on confirmation" | V | `lib/fintech/order-commission.ts:1-12` |
| Permitted revenue under FRA licence | **"SaaS fees, document processing fees, marketplace commissions"**; **"No factoring fees, no cash custody, no lending, no wallet balances"** | V | `lib/compliance/fra-license.ts:47-56` |
| Cash custody | Platform never holds or moves funds | V | `docs/commerce-engine-comparison.md:46,87-88` |
| Document processing fee | EGP 5.00 per document (hypothetical) | V | `fee-calculator.ts:88` |

**The model below describes a conditional future state.** Every figure assumes the fee is switched to `chargeable: true` under a signed owner rate. At the date of writing, revenue is **exactly EGP 0** and break-even is therefore infinite.

---

## 1. Per-order contribution model

### 1.1 What the unit is

One completed order = one supplier invoice accepted, received, and ETA-cleared. Basket arithmetic:

| Input | Value | Class | Reasoning |
|---|---|---|---|
| Average order value (AOV) | **EGP 12,500** | E | Derived, not assumed: 750,000 GMV ÷ 60 orders. 60 orders/property/month ≈ 2 per working day across F&B + housekeeping |
| Orders per property per month | **60** | E | Same derivation. Sensitive to AOV: at AOV 6,000 it is 125 orders |
| Attach rate implied by 750,000 GMV | **28.1%** of addressable spend on archetype B | E | See §1.2 |

### 1.2 Addressable procurement per property — derived, not back-solved

This replaces the rejected back-solved GMV inputs (D2-E04, D2-E22). GMV is an **output** of property size × attach rate.

```
rooms_revenue   = keys × 30 × occupancy × ADR
total_revenue   = rooms_revenue / rooms_share          (rooms_share = 0.60)
addressable     = F&B_revenue×0.30  + rooms_rev×0.06  + rooms_rev×0.03  + total_rev×0.03
                   (F&B COGS)         (housekeeping)     (amenities)      (engineering)
```

| Archetype | Keys | Occ | ADR | Rooms rev/mo | F&B COGS | Housekeeping | Amenities | Eng. | **Addressable/mo** |
|---|---|---|---|---|---|---|---|---|---|
| A small independent 3–4★ coastal/Cairo | 60 | 55% | 3,200 | 3.17M | 0.48M | 0.19M | 0.10M | 0.16M | **EGP 0.92M** |
| B mid 4★ independent / Cairo | 110 | 62% | 4,500 | 9.21M | 1.38M | 0.55M | 0.28M | 0.46M | **EGP 2.67M** |
| C branded full-service | 200 | 69.9% | 6,471 | 27.14M | 4.07M | 1.63M | 0.81M | 1.36M | **EGP 7.87M** |

**Attach rate implied by each planning input** (the number that matters for target-setting):

| GMV/property/month | Attach on A | Attach on B | Attach on C |
|---|---|---|---|
| 200,000 | 21.8% | 7.5% | 2.5% |
| 400,000 | 43.5% | 15.0% | 5.1% |
| **750,000** | **81.6%** | **28.1%** | **9.5%** |
| 887,794 (rejected derived figure) | 96.6% | 33.3% | 11.3% |

**Consequence:** 750,000/property/month is only credible on a portfolio weighted to archetypes B and C. At 81.6% attach on a small independent it is not credible — no hotel routes four-fifths of its spend through one new platform in year one. **You cannot build 150 × 750,000 on small independents.** Mix test:

| Portfolio mix | Addressable avg | Attach 20% | Attach 35% |
|---|---|---|---|
| A 20 / B 60 / C 20 | 3.36M | 672,000 | 1,176,000 |
| A 35 / B 50 / C 15 | 2.84M | 567,500 | 993,125 |
| A 50 / B 40 / C 10 | 2.32M | 463,000 | 810,250 |

Only a portfolio where **≥40% of properties are archetype B or larger** clears 521,521 at a realistic 20–25% attach.

### 1.3 Variable cost per order

| Line | Formula | Value | Class |
|---|---|---|---|
| Support / servicing | 0.25 h × EGP 170/h loaded | 42.50 | E |
| Dispute & returns provision | 0.50% × AOV | 62.50 | E |
| Fee collection / remittance | 0.10% × AOV (bank transfer, no PSP — platform never touches cash) | 12.50 | E |
| ETA / document processing | EGP 5.00 (code value) | 5.00 | V |
| **Total variable** | | **EGP 122.50 = 0.980% of GMV** | |

**No payment-processing cost is modelled, deliberately.** The FRA licence forbids cash custody (`fra-license.ts:48-49`) and the platform never charges the hotel's card, so the 2.5–3% Egyptian PSP cost that would otherwise consume the whole fee does not fall on the platform. This is one of the few genuine structural advantages — and it is also why the fee must be invoiced supplier-side.

### 1.4 Contribution per completed order

```
contribution_per_order = AOV × take_rate − 122.50
contribution_per_property_year = contribution_per_order × 60 × 12
```

| Take rate | Fee/order | Contribution/order | % of GMV | Contribution/property/yr | Portfolio/yr @150 |
|---|---|---|---|---|---|
| 1.5% | 187.50 | **65.00** | 0.52% | 46,800 | 7,020,000 |
| 1.75% | 218.75 | **96.25** | 0.77% | 69,300 | 10,395,000 |
| 2.0% | 250.00 | **127.50** | 1.02% | 91,800 | 13,770,000 |
| 2.5% | 312.50 | **190.00** | 1.52% | 136,800 | 20,520,000 |

Observed margin band: **0.52%–1.52% of GMV**. The platform keeps half to three-fifths of the headline rate; the rest is servicing and dispute provision.

---

## 2. What the hotel saves — EGP per property per month

All components are computed on **routed GMV**, not on total hotel spend. Base case GMV = 750,000.

```
(a) price advantage      = GMV × 3.0%
(b1) inventory carrying  = GMV×0.70 × (25−8)/30 × 20%/12        [cover 25d→8d, cost of funds = CBE 20%]
(b2) spoilage/shrinkage  = GMV×0.70 × 2.0%
(b3) receiving labour    = orders × (25−10)min/60 × 170
(c) stockout premium     = GMV × 4.0% emergency share × 20% premium
(d) procurement admin    = orders × 0.75h × 170
```

| Component | Base (750,000) | % of GMV | Low (400,000) | High (1.20M) |
|---|---|---|---|---|
| (a) price advantage | 22,500 | 3.00% | 12,000 | 36,000 |
| (b1) inventory carrying on freed stock | 4,958 | 0.66% | 2,644 | 7,933 |
| (b2) spoilage / shrinkage avoided | 10,500 | 1.40% | 5,600 | 16,800 |
| (b3) receiving labour | 2,550 | 0.34% | 1,360 | 4,080 |
| (c) stockout / emergency premium | 6,000 | 0.80% | 3,200 | 9,600 |
| (d) procurement admin time | 7,650 | 1.02% | 4,080 | 12,240 |
| **Total** | **54,158** | **7.22%** | 28,884 | 86,653 |

**Range across all parameter extremes at 750,000 GMV: EGP 28,223 (3.8%) — 54,158 (7.2%) — 86,698 (11.6%) per month.**
Working capital freed by daily delivery: **EGP 297,500** per property (one month of stockable spend × 17/30 cover reduction).

Two honest constraints:

- **Storage converted to revenue is NOT counted.** The COO roadmap's "60% of storage freed → $780K/year for a 15-property chain" (~EGP 52K/property/year) is a **P** planning claim requiring the freed space to be monetised. Most independents cannot convert a store room into revenue. It is excluded from the total; only the capital-carrying and spoilage effects are counted, which are defensible without a conversion event.
- **(a) is the fragile line.** A 3.0% price advantage presupposes the platform price is *below* the hotel's current distributor price. D2-M04 establishes Horeca Star / One Order already distribute with consistent pricing and embedded financing. If the platform merely matches those prices, (a) collapses to zero and the total saving falls to **31,658 (4.2%)**.

### 2.1 Answering "cheaper offline" in arithmetic

| Fee structure | Charge to hotel/month | Net saving | Net % |
|---|---|---|---|
| 1.5% hotel-paid | 11,250 | 42,908 | 5.72% |
| 2.0% hotel-paid | 15,000 | 39,158 | 5.22% |
| 2.5% hotel-paid | 18,750 | 35,408 | 4.72% |
| 2.0% supplier-paid, 60% pass-through | 9,000 | 45,158 | 6.02% |
| **1.75% supplier-paid, 60% pass-through** | **7,875** | **46,283** | **6.17%** |

The objection is not answered by a cheaper headline price. It is answered by a **total-cost-of-procurement stack that is 4.7–6.2% positive even after the platform's fee is passed through**. That claim is falsifiable in one 3-property, 8-week trial (§7, kill criterion 4).

**The competitive frame that actually matters** (D2-M04): a distributor's all-in premium is 12–18%. The platform's all-in is take 1.75% + logistics 2.00% + collection 1.00% = **4.75%**. The hotel advantage is ~10.25% — **but only if the platform actually performs the distributor's stock, delivery and credit functions.** Where it does not, the comparison is against the supplier's own list price and the advantage disappears.

---

## 3. Supplier gains and willingness to pay

### 3.1 The value pools, quantified

| Pool | Formula | Value (% of order) | Class |
|---|---|---|---|
| Settlement acceleration, 48h vs day 75, supplier cost of funds 25% | (75−2)/365 × 25% | **5.00%** | E |
| Same, at 20% cost of funds | (75−2)/365 × 20% | 4.00% | E |
| Dispute/return admin avoided | 4% dispute incidence × 27% resolved | 1.08% | E |
| Distributor margin reachable (12–18% × 15–30% captured) | | 3.30% | E |
| Gross margin available to share (16% GM × 15–25%) | | 3.20% | E |

### 3.2 WTP floor and ceiling

- **Floor = 1.0% of order value.** Below this the platform is a free tool: it does not cover one field visit per account per quarter, and the supplier will not staff the catalogue maintenance.
- **Ceiling = 5.0% of order value.** That is ~31% of a 16% gross margin. Above it the supplier prefers the distributor route, which also carries their credit and delivery.

**Crucial qualifier — the settlement pool is not free money.** The supplier does not capture 5.00% of value and also pay nothing. If they take 48h settlement they pay the funder's discount:

```
funder price      = CBE 20% + 6% spread = 26% p.a.
discount on 73d   = 26% × 73/365        = 5.20% of order value
supplier net      = +5.00% (own funds saved) − 5.20% (discount) = −0.20%
```

**A supplier is marginally worse off buying 48h settlement than waiting 73 days at their own cost of funds.** Faster settlement sells liquidity *access*, not spread. It therefore cannot be the basis of the take rate — which is why the WTP that matters is the distributor margin and gross-margin share, i.e. **1.0–5.0%, centred at 1.75–2.0%**.

**The structural condition:** the take rate must be funded out of **disintermediated distributor margin**, not added to supplier list price. If suppliers simply add the fee to price, the hotel saving in §2.1 falls by the fee, and with 100% pass-through a 2.5% take destroys the entire price advantage.

---

## 4. Take-rate design

### 4.1 Revenue per order is payer-invariant; adoption is not

The same EGP 250/order reaches the platform whether the hotel or the supplier pays it. What differs is **conversion and retention**, because the two sides have different elasticities:

- **Suppliers** compare the fee against a 16% gross margin and a 12–18% distributor cost. A 2.5% fee is ~16% of gross margin — tolerable.
- **Hotels** compare against a WhatsApp-and-Excel status quo that costs them EGP 0 in visible cash. Any explicit hotel fee is a new line item in a budget that does not exist. Elasticity is far higher.

### 4.2 Tested structures with risk-adjusted revenue

```
risk_adjusted_revenue = GMV × take_rate × adoption(take_rate)
```

| Structure | Fee/order | Adoption lo / base / hi | Risk-adj. revenue/property/mo lo / base / hi | BE properties @base |
|---|---|---|---|---|
| 1.5% supplier-paid | 187.50 | 95 / 100 / 105% | 10,688 / **11,250** / 11,812 | 204.6 |
| 1.5% hotel-paid | 187.50 | 85 / 92 / 98% | 9,562 / 10,350 / 11,025 | 204.6 |
| **2.0% supplier-paid** | 250.00 | 78 / 85 / 92% | 11,700 / **12,750** / 13,800 | **104.3** |
| 2.0% hotel-paid | 250.00 | 62 / 72 / 82% | 9,300 / 10,800 / 12,300 | 104.3 |
| 2.5% supplier-paid | 312.50 | 50 / 60 / 72% | 9,375 / 11,250 / 13,500 | 70.0 |
| 2.5% hotel-paid | 312.50 | 35 / 45 / 58% | 6,562 / 8,438 / 10,875 | 70.0 |
| 2.0% split 50/50 | 250.00 | 72 / 80 / 88% | 10,800 / 12,000 / 13,200 | 104.3 |
| Supplier subscription 5,000/mo | 83.30 equiv. | 25 / 35 / 45% | 1,250 / **1,750** / 2,250 | n/a |

### 4.3 Why the subscription alternative fails on its own

| Flat supplier subscription | EGP/order equivalent | vs 2.0% fee (250/order) |
|---|---|---|
| 1,500/mo | 25.0 | 10.0% |
| 3,000/mo | 50.0 | 20.0% |
| 5,000/mo | 83.3 | 33.3% |
| 8,000/mo | 133.3 | 53.3% |

To replace 2.0% ad valorem at 150 properties you need **EGP 2,250,000/month**, i.e. **EGP 56,250 per supplier per month** across 40 suppliers. On a supplier doing 2,812,500 GMV/month that is **2.00% of their GMV** — the subscription is a take rate in disguise, with worse properties: it is flat in nominal EGP, so **3%/month inflation erodes it ~36% per year while an ad valorem rate auto-indexes.** A subscription can only be a *floor* for non-transacting properties (see recommendation), never the revenue engine.

### 4.4 The exact condition under which 2.5% beats 2.0%

```
2.5% × adoption(2.5%) > 2.0% × adoption(2.0%)   ⟺   adoption(2.5%)/adoption(2.0%) > 0.800
```

At 85% adoption on 2.0%, 2.5% must convert **more than 68%**. Below 68% conversion, 2.5% earns less than 2.0% despite charging 25% more. Conversely **1.5% can never beat 2.0%**: it would need adoption(1.5%) > 1.333 × adoption(2.0%), which is arithmetically impossible given a 100% cap. **1.5% is dominated; it is only defensible as a land-and-expand entry tier with a contractual step-up.**

### 4.5 Recommendation

**Supplier-paid 2.0% ad valorem, tiered down with volume; hotel pays no transaction fee; a small hotel SaaS floor for non-transacting properties.**

| Element | Value | Justification (numeric) |
|---|---|---|
| Supplier transaction fee | **2.0%**, stepping to 1.75% above EGP 500K/mo supplier GMV and 1.5% above EGP 1.5M/mo | Sits inside the 1.0–5.0% WTP band at its centre; 2.0% is the revenue-maximising point on the tested adoption curve (12,750/property/mo vs 11,250 at both 1.5% and 2.5%) |
| Hotel transaction fee | **0%** | Hotel-paid at 2.0% converts at 72% vs 85% supplier-paid. Removing the hotel fee is worth more in adoption than it costs in revenue |
| Hotel SaaS floor | **EGP 3,500/property/month**, waived above 400,000 GMV/month | Covers 46% of per-property fixed servicing at zero attach; under the FRA licence SaaS is explicitly permitted (`fra-license.ts:52`) |
| Logistics | carrier at **cost, 0% markup** | A 300 EGP/order delivery subsidy is 2.4% of AOV — it would consume the entire fee. Never subsidise |
| Guarantee | **none held by the platform** | A 1.0% reserve against guaranteed GMV consumes 98% of contribution (see §6.1) |
| Factoring | **referral only** | FRA licence forbids factoring fees (`fra-license.ts:53`); commission, if any, is a separate signed agreement |

**This recommendation requires an explicit owner reversal.** The marketplace commission was retired for new orders on 2026-11-21 (`order-commission.ts:4-5`). The model shows the current referral-only configuration has zero fee revenue and cannot break even at any property count.

---

## 5. CAC / LTV and payback

### 5.1 Hotel

```
CAC = field_sales_cost_per_close + onboarding_labour + ramp_support
    = 444,000/25 + 40h×170 + 5,000
    = 17,760 + 6,800 + 5,000
    = EGP 29,560        (range EGP 18,000 – 45,000)
```

| Component | Value |
|---|---|
| Field rep fully loaded (32,000×12 + 60,000 travel) | 444,000/yr |
| Closes per rep per year | 25 |
| Sales cost per close | 17,760 |
| Onboarding & setup (40 h × 170) | 6,800 |
| Training + shadow period | 5,000 |
| **Hotel CAC** | **EGP 29,560** |

Monthly contribution at 2.0%: `127.50 × 60 = EGP 7,650`.

| Mean life | LTV | LTV:CAC | Payback |
|---|---|---|---|
| 12.5 mo (8% monthly churn) | 95,625 | **3.23×** | 3.9 mo |
| **30 mo (2.8%/mo — base)** | **229,500** | **7.76×** | **3.9 mo** |
| 50 mo (2%/mo) | 382,500 | 12.94× | 3.9 mo |

Payback is **independent of churn** (3.9 months at 2.0%) and rises to 7.6 months at 1.5% and falls to 2.6 months at 2.5%. **CAC would have to reach EGP 91,800 (3.1× base) for payback to breach 12 months.**

| Take rate | Life 12.5mo | Life 30mo | Life 50mo | Payback |
|---|---|---|---|---|
| 1.50% | 1.65× | 3.96× | 6.60× | 7.6 mo |
| 1.75% | 2.44× | 5.86× | 9.77× | 5.1 mo |
| **2.00%** | **3.23×** | **7.76×** | 12.94× | 3.9 mo |
| 2.50% | 4.82× | 11.57× | 19.28× | 2.6 mo |

**The model tolerates 8% monthly hotel churn (3.23× LTV:CAC). It does not tolerate 8% churn combined with 1.5% take (1.65×).**

### 5.2 Supplier

Supplier CAC is not the nominal onboarding cost — most onboarded suppliers never transact. The honest figure is **effective CAC = nominal CAC ÷ activation rate**.

| Nominal CAC | Activation 50% | Activation 25% |
|---|---|---|
| 4,500 | 9,000 | 18,000 |
| **8,000** | **16,000** | 32,000 |
| 15,000 | 30,000 | 60,000 |

Supplier LTV at 2.0% with 40 suppliers across 150 properties (avg supplier GMV 2,812,500/mo → fee 56,250/mo):

| Supplier churn | Mean life | LTV | LTV:CAC vs effective 16,000 |
|---|---|---|---|
| 5%/mo | 20 mo | 1,125,000 | 70.3× |
| **20%/mo** | **5 mo** | **281,250** | **17.6×** |
| 30%/mo | 3.3 mo | 187,500 | 11.7× |

**Suppliers are not the LTV problem; hotels are.** Supplier LTV:CAC stays above 11× even at 30% monthly churn. The real supplier risk is not LTV but **catalogue coverage** — a churned supplier removes SKUs and therefore GMV, which shows up as the hotel-side GMV risk in §6, not as a supplier LTV problem. This corrects the Round-4 claim that "at 30% churn the model dies here" (D2-E16): supplier churn destroys the *supplier* LTV ratio, not the P&L. The P&L survives at +EGP 63,870 — a margin of 0.7%, i.e. indistinguishable from zero.

---

## 6. Break-even analysis

### 6.1 Fixed-cost base, built bottom-up

This is the input that was never documented (D2-E02, D2-E23 conceded the base; seven back-solved values spanned 31.95–32.04M). It is built here line by line so it can be attacked or corrected.

| Role / item | N | EGP/month | Total |
|---|---|---|---|
| Network / ops lead | 1 | 60,000 | 60,000 |
| Account managers / field (150 properties ÷ ~40 each) | 4 | 32,000 | 128,000 |
| Supplier success (onboarding + catalogue) | 2 | 28,000 | 56,000 |
| Support lead | 1 | 30,000 | 30,000 |
| ETA / compliance / finance | 1 | 50,000 | 50,000 |
| Platform engineer | 1 | 110,000 | 110,000 |
| Data / ops analyst | 1 | 45,000 | 45,000 |
| **Payroll subtotal** | **11** | | **479,000** |
| ×1.15 employer load | | | 550,850 |
| Cloud / DB / CDN / storage | | 20,000 | 20,000 |
| Third-party APIs (SMS/WA/email/OCR/monitoring) | | 18,000 | 18,000 |
| Security / backup / audit | | 5,000 | 5,000 |
| Office, legal, statutory audit | | 40,000 | 40,000 |
| Field travel, events, referral incentives | | 60,000 | 60,000 |
| **Monthly operating fixed** | | | **693,850** |
| **Annualised ×1.15 contingency** | | | **F_lean = EGP 9,575,130/yr** |

**Reconciliation with the rejected base:** `31,960,584 / 9,575,130 = 3.34×`. That single ratio explains the entire historic break-even disagreement — 204.6 properties becomes 682.9, and 70.0 becomes 233.6. **The break-even number was never a property-count question; it was an undocumented fixed-cost question.** Any break-even figure quoted without a line-item cost base is not a finding.

The 9.58M base assumes the engineering is owner-funded or equity-funded rather than expensed. If a market-rate dev team is expensed, add ~EGP 2.5–3.5M/yr and the base returns toward 13M, moving BE at 2.0% from 104 to ~140 properties.

### 6.2 Break-even formula and table

```
BE_properties = F / (GMV_per_property × 12 × (take_rate − variable_cost_rate))
              = F / (750,000 × 12 × (t − 0.0098))
```

| Take rate | Net rate (t − 0.98%) | Contribution/property/yr | BE @ F_lean | BE @ F_rejected 31.96M | BE @ GMV 400K (F_lean) |
|---|---|---|---|---|---|
| 1.50% | 0.520% | 46,800 | **204.6** | 682.9 | 383.6 |
| **1.75%** | **0.770%** | 69,300 | **138.2** | 461.2 | 259.1 |
| **2.00%** | **1.020%** | 91,800 | **104.3** | 348.2 | 195.6 |
| 2.50% | 1.520% | 136,800 | **70.0** | 233.6 | 131.2 |

**Required GMV per property per month at 150 properties:**

| Take rate | Required GMV/property/mo | vs 750,000 |
|---|---|---|
| 1.50% | 1,022,984 | +36% — **not reachable** (needs ~110% attach on archetype B) |
| 1.75% | 690,846 | −7.9% — reachable, thin |
| **2.00%** | **521,521** | **−30.5% headroom** |
| 2.50% | 349,968 | −53% headroom, but adoption collapses |

**The 2.0% base case needs 521,521 per property per month.** At 750,000 the model produces **EGP 4,194,870 net margin/yr (30.5% of gross revenue)**. The planning target of 150 × 750K is therefore not a break-even point at all — it is a **43% margin-of-safety point**. Break-even is 104 properties.

### 6.3 Reverse question: what take rate is required?

```
t* = F/(150 × 750,000 × 12) + 0.0098
```

| Fixed base | Required take rate | Verdict |
|---|---|---|
| F_lean 9,575,130 | 0.709% + 0.98% = **1.689%** | Inside the 2.5% ceiling |
| F_rejected 31,960,584 | 2.367% + 0.98% = **3.347%** | **Above the 2.5% ceiling → hard kill** |

This reproduces the Round-4 finding by the same mechanism (they reported 2.7008% with Lane B undefined; the difference is only the fixed base and variable cost assumptions). **The business is inside its own fee ceiling on a lean base and outside it on the base the project was actually planning against.** That single contradiction is the whole decision.

### 6.4 Working capital: the 48h promise

The funder pays the supplier at day 2; the hotel settles at day D. The gap is carried by someone.

```
exposure = portfolio_GMV_per_month × (D − 2)/30
carry    = exposure × 20% (CBE policy rate)
```

Portfolio GMV at 150 × 750,000 = **EGP 112,500,000/month**.

| Hotel settles | Gap | Outstanding exposure | Carry @20% p.a. | Carry as % of 2.0% fee revenue |
|---|---|---|---|---|
| Day 45 | 43 d | 161,250,000 | 32,250,000 | **119.4%** |
| Day 60 | 58 d | 217,500,000 | 43,500,000 | **161.1%** |
| **Day 75 (base)** | **73 d** | **273,750,000** | **54,750,000** | **202.8%** |
| Day 90 | 88 d | 330,000,000 | 66,000,000 | **244.4%** |

(This cross-checks the Round-4 figure of EGP 286,421,918 at an 88-day gap; the arithmetic is the same, the gap differs by the settlement assumption.)

**Who carries it:**

| Carrier | Mechanism | Consequence |
|---|---|---|
| **Funder (only viable)** | Charges the supplier 26% p.a. → **5.20% of order value on 73 days** | 2.60× the entire 2.0% take rate. Supplier nets −0.20% vs waiting. Funder must be provisioned; none is (D2-A06, `EXTERNAL_FUNDER_PULL_REQUIRED`) |
| **Platform** | Carries 273.75M at 20% | **EGP 54.75M/yr** against 27M/yr gross fee revenue — a 2.0× structural loss, and cash custody, which the FRA licence forbids (`fra-license.ts:48`) |
| **Hotel** | Pays an early-settlement discount | Same 5.20% charge, moved to the buyer. Hotels will not pay it to shorten their own DPO |
| **Nobody (today)** | Supplier waits 73–88 days | 48h breaks; 47 unqualified "48h" surfaces become false claims |

**Finding:** the platform cannot simultaneously promise 48h settlement and charge 2.0%. The 48h promise is a *funder* product priced at ~5.2% of order value, and the platform's role is referral under its FRA licence. Any surface that states "48h payment" without naming the funder discount is a misstatement of 2.6× the fee.

---

## 7. Sensitivity

### 7.1 Scenario results at 150 properties, 2.0% take, F_lean

Base: gross fee EGP 27,000,000/yr · contribution EGP 13,770,000 · **net +EGP 4,194,870**.

| Scenario | Contribution | Net | Survives? |
|---|---|---|---|
| **GMV at 50% (375K/property/mo)** | 6,885,000 | **−2,690,130** | **No** |
| GMV at 69.5% (the exact threshold) | 9,570,150 | −4,980 | No (at zero) |
| 2× CAC (EGP 59,120) | 13,770,000 | +4,194,870 | Yes — CAC is capex, payback 7.7 mo |
| 30% supplier churn (GMV −30%) | 9,639,000 | **+63,870** | Technically yes — 0.7% margin, economically no |
| **20% supplier churn (GMV −20%)** | 11,016,000 | +1,440,870 | Yes, thin |
| **8% hotel churn (avg 138 properties)** | 12,668,400 | +3,093,270 | Yes |
| ETA acceptance 60% (volume gate) | 8,262,000 | **−1,313,130** | **No** |
| ETA acceptance 85% | 11,704,500 | +2,129,370 | Yes |
| Funder not confirmed → WTP falls to 1.5% | 10,327,500 | +752,370 | Yes, thin |
| Funder not confirmed → 1.0% | 6,885,000 | **−2,690,130** | **No** |
| Inflation 3%/month, ad valorem fee | 13,770,000 | +4,194,870 | **Yes — real revenue flat** |
| EGP −20% devaluation (volume −15%, price +20%) | 14,045,400 | +4,470,270 | **Yes — naturally hedged** |
| Fixed base at rejected 31.96M | 13,770,000 | **−18,190,584** | **No** |
| Platform takes a 1.0% guarantee provision | 270,000 | **−9,305,130** | **No** |

### 7.2 Macro sensitivities in detail

**EGP devaluation.** An ad valorem fee is **naturally hedged**: a 20% devaluation lifts EGP prices ~20%, so fee revenue rises nominally while the EGP-denominated cost base is unchanged. Exposure is limited to the USD-denominated share of infra, ~62% of 516,000/yr → **+EGP 62,000/yr on a 20% move (0.6% of the fixed base)**. The real risk is demand destruction on imported SKUs, modelled above at −15% volume, still positive. **Devaluation does not break this model.** It breaks a *subscription* model, whose nominal EGP price is fixed.

**3% inflation per month (36% annualised).** Against the sourced 14.3% y/y and 1.7% m/m, 3%/month is a stress case roughly 2× current run-rate. An ad valorem rate auto-indexes: real revenue is flat, and variable costs (support hours, dispute provisions as % of AOV) index with it. **The model is inflation-neutral by construction.** Two caveats: (i) hotel budgets are annual and set in nominal terms, so a 36% price re-set triggers renegotiation and churn — the 8%-churn case applies; (ii) any supplier or hotel subscription element loses ~36%/yr of real value, which is the decisive argument against a subscription-led model (§4.3).

**8% hotel churn.** LTV falls to EGP 95,625 (LTV:CAC 3.23×) but payback stays 3.9 months — churn costs you terminal value, not the acquisition. Survivors: at 8% annual churn the P&L is unaffected (churn is a rate of loss of future properties, not of this year's GMV).

**20% supplier churn.** Supplier LTV:CAC falls to 17.6× (still excellent) and the P&L lands at +1,440,870. But **replacing 20% of a 40-supplier base monthly requires ~8 activations/month with 2 FTE**, which is the same team that must rights-clear catalogue entries. Supplier churn is a *catalogue-coverage* constraint, not a financial one.

### 7.3 Which single variable breaks profitability first

Break thresholds at 150 properties and 2.0% take:

| Variable | Base | Break point | Headroom |
|---|---|---|---|
| **Effective GMV per property/month** | 750,000 | **521,521** | **−30.5%** |
| **ETA+order acceptance rate (volume gate)** | 95% | **69.5%** | **−26.8%** |
| Fixed cost base | 9,575,130 | 13,770,000 | +43.8% |
| Take rate | 2.0% | 1.689% | −15.5% |
| CAC (12-month payback rule) | 29,560 | 91,800 | 3.1× |
| Supplier churn | 5%/mo | ~30%/mo at zero margin | 6× |

**First breaker: effective transacted GMV per property.** It is the only variable whose break point (521,521) sits *inside the plausible error band of its own estimate* (archetype B at 20% attach = 534,006; archetype A at 50% = 459,360). Every other variable either has comfortable headroom or is a gate that is already known-closed. And because ETA acceptance is a volume gate (no ACCEPTED invoice → no dispatch, per the order state machine), **a 69.5% ETA acceptance rate is arithmetically identical to a 30.5% GMV shortfall.** The first breaker is therefore best stated as: **effective GMV per property, whatever the cause — attach rate, ETA rejection, or funder absence.**

**Second breaker: the payment guarantee.** A 1.0% reserve against guaranteed GMV takes contribution from 13,770,000 to 270,000. This is the most dangerous line in the model because it looks like a rounding error on GMV and is in fact 98% of profit. The platform must never hold guarantee risk.

---

## 8. Kill criteria

Numeric and unambiguous. Each is a stop condition, not a flag.

1. **Chargeable revenue is still EGP 0 at month 18.** (Today's binding state: `chargeable: false`, `FeeApplicationBlockedError`, `PLATFORM_FEE_RATE_NOT_SET`. Break-even is infinite.)
2. **Effective GMV per property falls below EGP 521,521/month** at 150 properties for two consecutive quarters, at 2.0% take.
3. **Required take rate exceeds 2.5%** — i.e. if the fixed-cost base must be above EGP 13,770,000/yr at 150 properties, the model requires >2.5% and is dead on its own ceiling.
4. **Measured hotel saving is below 3.0% of routed GMV** in a controlled 3-property × 8-week trial. Below 3.0% the fee cannot be passed through (§2.1) and "cheaper offline" wins.
5. **Measured supplier WTP is below 1.5% of order value** when actually asked to sign. Floor is 1.0%; below 1.5% there is no contribution after servicing.
6. **ETA acceptance rate below 85%** after two quarters. 69.5% is the break point; 85% is the safe floor.
7. **No signed funder facility by month 12.** Without it, 48h is unpayable and supplier WTP falls to the 1.0% floor, which is below break-even.
8. **The platform takes any payment-guarantee provision above 0.5% of GMV.** At 1.0% it destroys 98% of contribution, and it is outside the FRA licence.
9. **Hotel churn above 8% per month for one quarter** — LTV:CAC falls to 3.23× at 2.0% and 1.65× at 1.5%.
10. **Portfolio cannot reach ≥40% archetype-B-or-larger properties.** A base of small independents requires 81.6% attach to hit 750,000, which is not achievable.
11. **Logistics subsidy above 1.0% of GMV.** At 2.4% of AOV it consumes the complete fee.
12. **LTV:CAC below 3.0× at 2.0% take by month 12.**

---

## 9. Reconciliation with the rejected Round-4 model

Every material difference, so nothing is inherited by accident:

| Item | Round-4 | This model | Why it changed |
|---|---|---|---|
| Fixed-cost base | 31,960,584 (Lane A) / 36,460,584 (dual), **conceded as back-solved** | **9,575,130**, line-item | D2-E02/D2-E23 required a documented base; the 3.34× ratio reproduces every historic BE figure |
| GMV per property | 750,000 **P**, 200–400K, 887,794 back-solved — conflict, never averaged | 0.92M/2.67M/7.87M addressable × attach → GMV as an **output** | Removes the back-solve entirely (D2-E04, D2-E22) |
| Transaction fee in code | 1.5/2.0/2.5% at `fee-math.ts:64-66` | **1.00% flat at `fee-math.ts:61-66`** | The code changed; D2-E05 is stale on this point |
| Fee chargeable | `chargeable:false` | `chargeable:false` — **unchanged and still fatal** | D2-E19 confirmed |
| Take rate recommendation | Four rates surfaced, owner gate (D2-E18) | **2.0% supplier-paid, tiered** | Adoption-weighted revenue maximisation (§4.2) and the exact 0.800 condition |
| Hotel CAC | 42,000 (conflict with 8,000/4,500 supplier) | 29,560 hotel / 8,000 supplier nominal, 16,000 effective | D2-E16/E21 conflicts resolved by showing both, never averaging |
| LTV:CAC | 20.04× (on negative contribution — rejected, D2-E15) | 7.76× at 2.0%/30mo; **3.23× at 8% churn** | Recomputed on positive, chargeable contribution |
| Supplier churn 30% | "the model dies here" (1.67×) | Supplier LTV:CAC 11.7×, **P&L +63,870 (0.7% margin)** | Supplier churn destroys the ratio, not the P&L — the two were conflated |
| Working-capital gap | 88 days, EGP 286.4M (D2-E17) | 73 days base, **EGP 273.75M**; cross-checks | Same arithmetic, 90-day term is unestablished (D2-M24) |
| Break-even at 2.0% | 165.3 properties | **104.3 properties** | Solely the fixed-cost base |
| Required take at 150 | 2.7008% (Lane B undefined) | **1.689% lean / 3.347% on rejected base** | Same mechanism, opposite conclusion depending on the base |

**What survives unchanged from Round 4:** revenue is EGP 0 today; the fixed-cost base decides everything; the 48h promise has no lawful carrier; no funder, no ETA rail, no legal opinion, no rights-cleared catalogue. **This model adds no new optimism — it only removes the circular inputs and shows where the real sensitivity lies.**

---

## 10. Assumptions register

Everything not sourced or verified. Each is a place this model can be wrong.

| # | Assumption | Value | Sensitivity | What would verify it |
|---|---|---|---|---|
| 1 | Rooms revenue share of total hotel revenue | 60% | ±10pp moves addressable ±17% | One hotel P&L (USALI format) |
| 2 | F&B share of total revenue | 30% | ±10pp moves addressable ±30% | Hotel P&L |
| 3 | F&B COGS ratio | 30% | ±5pp | Supplier invoices |
| 4 | Housekeeping / amenities / engineering spend ratios | 6% / 3% / 3% | Scaled, so ±30% on addressable | Hotel P&L |
| 5 | Property archetype sizes and occupancies | 60–200 keys | **First-order driver of GMV** | MOTA registry, PMS data |
| 6 | AOV | 12,500 | Determines orders/mo and every per-order cost | First 200 real orders |
| 7 | Attach rate | 20–35% | **Break point is 30.5% below plan** | Pilot cohort |
| 8 | Hotel settlement day | 75 (45–90 band) | Sets WC exposure 43→88 days | Hotel AP ageing |
| 9 | Supplier cost of funds | 25% (20–28%) | Set the 5.00% settlement value | Supplier interviews |
| 10 | Funder spread over CBE | 6pp | Sets 5.20% discount | Signed term sheet |
| 11 | Loaded hourly labour cost | EGP 170/h | Scales labour savings and support cost | Payroll |
| 12 | Support time per order | 0.25 h | ±0.15h moves variable cost ±0.15pp of GMV | Ticket data |
| 13 | Dispute provision | 0.50% of GMV | At 1.5% eats 98% of contribution | GRN/dispute logs |
| 14 | Price advantage over current supply | 3.0% (1.5–5.0%) | **If 0, total hotel saving falls to 4.2%** | Price A/B against distributor invoices |
| 15 | Spoilage / shrinkage avoided | 2.0% of stockable | | Waste logs |
| 16 | Emergency-purchase share and premium | 4% at 20% | | Purchase history |
| 17 | Stock cover before/after | 25 d → 8 d | | Stock counts |
| 18 | Admin time saved per order | 0.75 h | | Time-and-motion (none exists — G20) |
| 19 | Adoption elasticity by headline rate | 100/85/60% at 1.5/2.0/2.5% | **Determines which rate wins**; the 0.800 condition is the only hard claim | Cascading price tests |
| 20 | Sales closures per rep per year | 25 | Scales CAC | CRM |
| 21 | Supplier activation rate | 50% (25% stress) | Effective CAC doubles at 25% | First 100 onboarded |
| 22 | Hotel churn | 2.8%/mo base, 8% stress | LTV only | Cohort retention |
| 23 | Supplier churn | 5%/mo base, 20–30% stress | Catalogue coverage | Cohort retention |
| 24 | Fixed-cost base | 9,575,130/yr | **3.34× ratio to the rejected base** | Actual payroll |
| 25 | Distributor all-in premium | 15% (12–18%) | Sets the ceiling of the addressable saving | Distributor invoices |
| 26 | ETA acceptance rate | 95% modelled | Break at 69.5% | ETA submission logs |
| 27 | No payment-processing cost | 0% | Valid only while the platform never takes card payment | Architecture holds |

**Severity ranking of assumptions:** #7 attach rate and #5 property archetype dominate everything (they set GMV, the first breaker). #19 adoption elasticity decides the recommendation. #14 price advantage decides whether the product can be sold at all. #24 fixed base decides whether the business is inside its own 2.5% ceiling. Everything else is second-order.

---

## 11. What this model says to do next

1. **Do not quote a break-even property count again without the fixed-cost line items attached.** The historic 137–208 property range is entirely produced by a 3.34× spread in an undocumented cost base.
2. **Test assumption #19 and #14 together, first, on three properties.** The entire recommendation rests on 3.0% price advantage surviving pass-through, and on 2.5% converting below 68% of 2.0%. An 8-week, 3-property trial with real distributor invoices settles both for the price of one field rep month.
3. **Restate the 48h claim.** It is a funder product priced at 5.20% of order value (2.60× the fee), not a platform feature. Every surface stating 48h without the funder discount is off by that factor.
4. **Do not adopt a supplier subscription as the revenue engine.** It is dominated by an ad valorem rate in every stress case, and it is the one structure that 3%/month inflation destroys.
5. **Never take payment-guarantee risk.** A 1.0% provision removes 98% of contribution and sits outside the FRA licence.
