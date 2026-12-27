# Egypt hospitality demand and procurement — evidence brief

**Date:** 2026-12-27
**Prepared for:** HotelsVendors (repo `hotels-vendors-new`)
**Status:** Evidence only. No recommendations, no feature design, no pricing.
**Method:** desk research via public web (search → primary/industry pages → fetch).
Every row below is labelled **FACT** (sourced), **INFERENCE** (arithmetic or reasoning
on top of facts) or **UNKNOWN** (could not be sourced in this pass).

**Reading rule:** a FACT here is "a named publisher said this on this date". It is not
independently audited. Where two publishers disagree, both are shown.

---

## 0. Source-quality notes (read before using any number)

1. **No published Egyptian source measures hotel purchasing behaviour directly.** There is no
   survey, no procurement benchmark and no ministry dataset covering "how Egyptian hotels buy
   F&B, linen, amenities or engineering supplies". Every statement in §1 below is therefore
   either a vendor claim, an academic fragment, or UNKNOWN. This is the single biggest hole in
   the evidence base, and it is the hole the repo's own pilot plan already admits
   (`docs/commercial/EGYPT-PAID-PILOT-PLAN.md` §2, "hypotheses to validate").
2. **Occupancy and ADR for Egypt are not officially published.** The Ministry of Tourism and
   Antiquities (MOTA) does not release consolidated occupancy/ADR/RevPAR. The only consistent
   series is commercial (CoStar/STR), reachable in this pass through a secondary compiler
   (thehotelblueprint.com, citing *CoStar North Africa Hospitality Review, February 2026*) and
   through EGX-listed operator disclosures (Orascom Development Egypt). Treat CoStar-derived
   figures as **Medium** confidence; treat EGX-filed operator figures as **High**.
3. **Room counts are contested by a few percent**, depending on whether "floating" (Nile cruise)
   rooms are included and on the reference quarter. Two independent figures are shown in §4.
4. **The repo's existing market claims were checked and two of them fail** (§9). That is the
   most consequential output of this brief.

---

## 1. How Egyptian hotels buy supplies today (F&B, housekeeping, linen, amenities, engineering)

### 1.1 What is documented

**FACT.** No Egypt-specific study of hotel purchasing workflow was located. The closest
published claim is a general hospitality-industry statement from a procurement-software vendor:
hospitality procurement "still runs on WhatsApp groups, PDF brochures, email threads, phone
calls, Excel spreadsheets and manually created proposals", with the requirement shared over
WhatsApp or email, vendors replying with PDF price sheets, and teams comparing packages in
spreadsheets. — grouple.pro blog, 2026-05-10.
Source: https://blog.grouple.pro/hospitality-procurement-whatsapp-pdfs-spreadsheets
Confidence: **Low** for Egypt specifically (vendor content marketing, no sample, no geography).

**FACT.** Egypt's F&B distribution into hotels/restaurants is described as a fragmented
supply chain with "unreliable deliveries, and a lack of transparency", which a Cairo
procurement startup set out to digitise; the same investor note puts Egypt's HORECA supply
chain at **"$10B+"**. — Wamda, on Suplyd's $2M pre-Series A, August 2025.
Source: https://www.wamda.com/2025/08/suplyd-raises-2-million-pre-series-a-build-gen-restaurant-infrastructure
Confidence: **Medium** for the fragmentation claim; **Low** for the $10B figure (investor framing,
no methodology, and it covers restaurants as well as hotels).

**FACT.** Egypt's e-invoicing mandate is already universal for B2B, which means the *invoice*
half of hotel purchasing is already digital-by-law even where the *ordering* half is not
(see §2.5 for dates and mechanics).

### 1.2 Who decides, what tools, what cycle

**UNKNOWN.** No source establishes:
- whether the decision sits with a central procurement director, a property GM, an F&B manager,
  a housekeeping manager or a finance controller in Egyptian properties;
- the split between corporate/group contracts and property-level ad-hoc buying;
- the ordering cycle (daily/weekly/monthly), approval thresholds, or requisition-to-PO lead times;
- whether hotels run a purchasing module of an ERP/PMS (Oracle Opera, SAP, Microsoft Dynamics,
  Infor, Sage, Odoo) or nothing.

**INFERENCE (weak, explicitly flagged).** Three facts make it *likely* that large Egyptian
groups run some group-level purchasing function, and that smaller independents do not:
(a) Travco operates 68+ hotels and 18,859 rooms with 24,000 Egyptian staff — a portfolio that
cannot be bought property-by-property without obvious cost leakage
(https://travcogroup.com/group/facts-figures, accessed 2026-12-27);
(b) Pickalbatros operates 35 hotels / 16,000+ rooms, i.e. another very large single decision
surface (https://www.pickalbatros.com/about-us/, accessed 2026-12-27);
(c) branded/chain supply is a minority of total keys (§4), so most properties are outside any
group purchasing function at all.
This is reasoning, not evidence. **It must not be quoted as fact.**

---

## 2. The real pain — what can and cannot be quantified

### 2.1 Stockouts, overstock and cash tied in storage

**UNKNOWN.** No Egyptian source quantifies stockout rates, overstock, dead stock, inventory days,
or the cost of on-property storage for hotels. The repo's "Storage-to-Revenue" model
(60% of storage freed; ~$780K/year for a 15-property chain — `AGENTS.md`, COO roadmap) is
**unverified** and should be treated as a hypothesis, not a market fact.

**What can be said with a source:** Egyptian hotels operate under severe input-cost inflation
and administered price shocks, which makes excess inventory *expensive to hold* rather than
cheap. Fuel prices were administratively raised 14.0% (gasoline, diesel, kerosene, LPG) in
April 2025, feeding directly into power generation, logistics and catering costs.
— thehotelblueprint.com, 2026-06-11, citing CBE April 2025 inflation release.
Source: https://thehotelblueprint.com/hotel-market-intel/hotel-performance/egypt-full-year-2025/
Confidence: **Medium** (secondary compilation of a CBE release).

### 2.2 Payment terms and working capital

**FACT.** Factoring is a large and rapidly growing instrument in Egypt: the value of factored
paper rose **77.8% in 2025 to EGP 132.2bn**, from EGP 74.5bn in 2024 (FRA data). The FRA has
launched a digital factoring system, built with e-finance, that lets factors query invoices
against Ministry of Finance and Egyptian Tax Authority records to confirm an invoice has not
already been financed, and to reserve invoices in the factor's favour until disbursement.
— Zawya / Daily News Egypt, 2026-02-09.
Source: https://www.zawya.com/en/business/fintech/egypts-fra-launches-digital-factoring-portal-to-curb-financing-risks-365137
Confidence: **High** (regulator data, reported).

**FACT.** Egypt's largest B2B-commerce player now makes more money from lending to its merchants
than from moving goods: MaxAB–Wasoko's Egyptian fintech arm generates **over $180M annual
turnover** and has disbursed **more than $20M in working-capital loans** at a claimed
**>99% repayment rate**. The group has "essentially abandoned traditional e-commerce" in Morocco
to focus exclusively on fintech. — Launch Base Africa, 2026-02-23.
Source: https://launchbaseafrica.com/2026/02/23/maxab-wasoko-swaps-founders-for-operators-in-hunt-for-profitability/
Confidence: **Medium** (trade press, company-sourced claims).

**UNKNOWN.** Standard supplier payment terms for Egyptian hotels (net 30/60/90, consignment,
post-dated cheques), average days-payable-outstanding, and the share of hotel purchases settled
in cash on delivery. No source found. The commonly asserted "hotels pay late" is **unverified**
for Egypt.

### 2.3 FX exposure

See §7. The material point for procurement: imported-content SKUs (food, amenities, linen,
spares) reprice with the pound, and the pound has moved by more than 2.5x against the dollar
since 2022 average. Any pricing, budgeting or contract-term model that assumes EGP stability
is contradicted by the data.

### 2.4 Seasonality and occupancy volatility

**FACT.** Egyptian hotel performance is highly sub-market dependent, not national:
- FY2025 national branded occupancy 69.9% (vs 64.4% in FY2024); national ADR EGP 6,471
  (+31.6% y/y); national RevPAR EGP 4,523 (+43.0% y/y).
  — thehotelblueprint.com, 2026-06-11, citing CoStar North Africa Hospitality Review (Feb 2026).
- Greater Cairo occupancy 71.1% at Q4 2025 (JLL, cited same source).
- Orascom Development Egypt's Red Sea resorts (El Gouna/Hurghada) ran 75.0% occupancy in 2025
  vs 71.0% in 2024, with ~83% foreign room nights.
- **Taba Heights ran 20% occupancy in 1H2025 with only 1 of 6 hotels operational** — a direct
  measure of how fast a sub-market can collapse.
Sources: https://thehotelblueprint.com/hotel-market-intel/hotel-performance/egypt-full-year-2025/ ;
https://www.zawya.com/en/press-release/companies-news/orascom-development-egypt-has-released-its-consolidated-results-for-the-first-half-of-2025-505378
Confidence: **High** for the EGX-filed Orascom figures; **Medium** for CoStar-derived figures.

**INFERENCE.** A procurement engine that assumes one demand curve per country is contradicted by
a 20% vs 76% occupancy spread between two Egyptian sub-markets in the same half-year.

### 2.5 ETA e-invoicing compliance

**FACT — the mandate is already universal and already enforced.**
- B2B e-invoices are mandatory for **all ETA-registered companies since 15 December 2022**
  (Law 206/2020 Art. 37; MoF Decisions 188/2020, 230/2022, 38/2024).
- B2C e-receipts are mandatory only for taxpayers named in ETA Head decisions; the ministerial
  wave schedule ran to **31 December 2025**, and the newest published wave decision is
  **Decision 361/2025** (phase 9, wave 1), effective **15 November 2025**.
- Format: national JSON/XML, signed with **CAdES-BES** over a SHA-256 hash of the canonicalised
  document, using an approved e-seal or natural-person certificate. An invoice submitted through
  an intermediary carries a **second signature**.
- Submission: `POST /api/v1.0/documentsubmissions/`; accepted documents receive a **UUID** and a
  "long ID", with full validation continuing asynchronously. Current e-invoice type version 1.0.
- Buyers' national ID must be captured on e-invoices at or above **EGP 25,000** since
  1 August 2024 (lowered from EGP 50,000).
- **Fine for breach: EGP 20,000 to EGP 100,000** (Law 206/2020 Art. 71). ETA's head stated on
  12 October 2025 that dealings not documented by an electronic invoice or receipt are **not
  recognised** (i.e. no cost deduction).
- Enterprises with turnover under EGP 20M using the simplified regime of Law 6/2025 must join
  both systems; non-compliance removes them from the regime (ETA, 7 March 2026).
— LookupTax Egypt country page, checked 2026-12-22 against ETA decision registers.
Source: https://www.lookuptax.com/docs/einvoicing/eta-einvoicing-ereceipt-egypt
Confidence: **High** (cites ETA SDK, ETA decisions, Law 206/2020 directly).

**FACT.** ETA publishes **no** published submission deadline for B2B e-invoices (unlike e-receipts,
where the SDK states 24 hours) and **no** official list of e-signature certificate providers
(lookup checked 2026-12-22). **UNKNOWN:** the real-world latency Egyptian hotels and their
suppliers achieve between delivery and validated e-invoice.

**FACT.** The tax authority's invoice-level verification is now wired into the financing system
(§2.2 FRA portal), which means an ETA UUID is becoming the de facto collateral identifier for
Egyptian receivables. Confidence: **High** (FRA, reported 2026-02-09).

---

## 3. Multi-property groups: how chains centralise, and what breaks at 5 / 10 / 50

### 3.1 Documented group scale (the addresses the "first 50 properties" question)

| Group | Hotels / resorts | Rooms | Notes | Source (date) |
|---|---|---|---|---|
| Travco Group (incl. Jaz, Steigenberger managed) | 68+ across Egypt, UAE, Zanzibar, Tunisia, Greece, Morocco, Maldives | **18,859** | 28 Nile cruise ships (largest fleet on the Nile); 24,000 employees in Egypt; 700 vehicles | travcogroup.com facts page, accessed 2026-12-27 |
| Pickalbatros Hotels & Resorts | **35** (planning 36 by 2026) | **16,000+** | 14,000+ employees; Egypt + Morocco; Red Sea heavy | pickalbatros.com, accessed 2026-12-27 |
| Orascom Development Egypt (ODE) | **24** | **>4,900** | Egypt only (El Gouna, Makadi, Taba Heights, Byoum); EGX-listed; 1H2025 hotel revenue EGP 2,694.2M; Adj. EBITDA margin 50% | Zawya/ODE 1H2025 release, Aug 2025 |

Sources: https://travcogroup.com/group/facts-figures ;
https://www.pickalbatros.com/about-us/ ;
https://www.zawya.com/en/press-release/companies-news/orascom-development-egypt-has-released-its-consolidated-results-for-the-first-half-of-2025-505378
Confidence: **High** for ODE (EGX disclosure); **Medium** for Travco and Pickalbatros (self-published).

**INFERENCE.** Any two of these three groups together exceed 50 properties and roughly
35,000–40,000 rooms. A "first 50 properties" cohort is therefore reachable through a *very small
number of organisations* — but each is a large, professionally-run counterparty with its own
finance function, not an SME.

### 3.2 What centralisation looks like and what breaks

**UNKNOWN.** No published description of an Egyptian hotel group's central procurement operating
model was found (category management, frame agreements, group price lists, property-level call-off,
shared service centres, tender calendars). This is a primary-research gap.

**INFERENCE (labelled as such).** The pressure points at 5 / 10 / 50 properties that the
*documented* evidence actually supports:
- **At any size:** ETA forces every invoice into a signed, UUID-bearing electronic record, so
  group consolidation of spend is technically possible from day one — the constraint is not
  data availability but identity (which legal entity bought, which property received).
- **At 10+:** FX and inflation (§7) make *price validity windows* the binding constraint on any
  group-wide price list; a negotiated price that is not re-quoted monthly is stale. This is
  supported by ADR/ARR movements of +30% to +39% y/y inside a single year (ODE 1H2025:
  ARR +38.7%; CoStar national ADR +31.6%).
- **At 50:** logistics and dock capacity per property become the constraint, because coastal
  clusters are geographically separated (El Gouna/Hurghada vs Sharm vs North Coast vs Cairo) and
  each cluster has different supplier bases and different seasonality.
The repo's claim that "hotel groups use WhatsApp + Excel" across these tiers is **unverified**.

---

## 4. Demand size and segments

### 4.1 Total inventory

**FACT.** MOTA (April 2024): total hotel rooms in Egypt, regular and floating, reached
**222,716** after 4,012 rooms were added in Q1 2024 (1,503 rooms at 11 new hotels, 1,264 new
rooms at existing hotels, 1,245 reopened rooms). Same article: GAFI put hospitality
establishments at **11,500**, worth **EGP 182bn**.
— Egypt Today, 2024-05-20.
Source: https://www.egypttoday.com/Article/3/132410/Egypt-has-11-5K-hospitality-establishments-worth-LE182B-GAFI
Confidence: **High** (ministerial statement, named date).

**FACT.** Early 2026: total hotel capacity "approximately **220,044 rooms**", described as the
fastest capacity increase in 15 years; the Tourism Minister has said Egypt needs
**200,000–300,000 additional rooms** to reach 30M tourists.
— Tourism Reporter, citing Minister Sherif Fathy (quoted at Arabian Travel Market, May 2025).
Source: https://www.tourismreporter.com/the-300000-room-mandate-inside-the-billion-dollar-physical-build-out-defining-egypts-road-to-30-million-tourists/
Confidence: **Medium** (trade publication; figure is consistent with MOTA 2024).

Two sources 20 months apart give 222,716 and 220,044 — the small decline is consistent with
reclassification/closures, not growth. **Treat "~220,000 rooms" as the working figure.**

### 4.2 Branded vs independent

**FACT.** Colliers forecasts Egypt's **branded** hotel supply at **92,800 keys by 2028**
(4.9% CAGR). Cairo's branded inventory rises from **20,400 keys (2025) to 26,900 (2028), +32%**,
and takes **72% of the ~9,000 new keys** to 2028. Cairo five-star goes from 17,600 → 20,900 keys
(78% of Cairo inventory); Cairo four-star more than doubles to 5,600 keys (18.5% CAGR 2023–28).
North Coast: 5,000 keys (2023) → 8,200 (2025) → 9,700 (2028). Hurghada added ~4,400 keys
2023–25 and adds only ~640 by 2028. Sharm adds ~400 keys by 2028 and stays 80% five-star
(18,400 keys). — Zawya reporting Colliers' whitepaper *Egypt's Branded Hotel Market: From coastal
expansion to urban-led growth*, 2026-12-21.
Source: https://www.zawya.com/en/economy/construction/egypts-branded-hotel-market-shifts-towards-urban-led-growth-says-colliers-3085201
Confidence: **High** (named consultancy, named whitepaper, dated).

**INFERENCE (arithmetic, not published).** Backing 92,800 keys at 4.9% CAGR to 2025 gives roughly
**~80,000 branded keys in 2025**, i.e. **~36% of ~220,000 total rooms**. The remaining **~64%,
roughly 140,000 rooms, are unbranded/independent.**
This directly contradicts the repo's "chain hotels = 51.2% share and climbing" claim (§9).

**FACT.** The pipeline is chain-dominated: 185 hotels / ~46,000 rooms under construction in 2026
(up from 143 / 33,900 in 2025; 51 hotels / 15,200 in 2019), equal to **37% of Africa's total
pipeline**; 53 new hotel deals signed in 2025; over 55% of pending rooms are luxury/upper-upscale
(W Hospitality Group, reported by Business Today Egypt 2026-09-22 and Lodging Econometrics
Q4 2025: 140 projects / 31,104 rooms, 51.4% already on site).
Sources: https://www.businesstodayegypt.com/Article/1/7922/Egypt%E2%80%99s-tourism-sector-expands-with-46-000-hotel-rooms ;
https://thehotelblueprint.com/hotel-market-intel/hotel-performance/egypt-full-year-2025/
Confidence: **High** (W Hospitality Group is the standard African pipeline source).

### 4.3 Coastal vs city

**FACT.** Greater Cairo carries 88 pipeline projects / 22,111 rooms — nearly half the national
pipeline, and the largest urban hotel pipeline of any city in Africa. Accor has 28 Cairo pipeline
projects, Marriott 20, Hilton 18, IHG 14 (16,400 rooms between those four).
— thehotelblueprint.com 2026-06-11 / Lodging Econometrics Q4 2025.
Confidence: **Medium**.

**FACT.** Coastal demand is foreign-dominated: 85% of El Gouna hotel occupancy in 1H2025 was
foreign visitors (ODE 1H2025). Confidence: **High**.

### 4.4 Where the first 50 properties can realistically come from

**INFERENCE (not a recommendation, a constraint statement).** Of ~220,000 rooms, ~80,000 are
branded and ~140,000 are not. The branded pool is concentrated in a handful of groups whose
aggregate portfolios are documented in §3.1 (Travco 68+ hotels, Pickalbatros 35, ODE 24). Fifty
properties are therefore **fewer than three organisations**, or **several dozen single-property
independents**. The evidence does not distinguish which route is easier — it only establishes that
the two routes are structurally different (one enterprise sale with a finance department, versus
many SME sales with no procurement function).

---

## 5. Competitive landscape

### 5.1 MaxAB–Wasoko (Egypt's largest B2B commerce player)

**FACT.** Merged MaxAB (Cairo) + Wasoko (Nairobi); acquired Cairo fintech-marketplace **Fatura**
in May 2025; now pivoting from goods to financial services. Egypt fintech arm **> $180M annual
turnover**, **> $20M working-capital loans disbursed**, claimed **>99% repayment**. Investor VNV
Global marked its Wasoko stake down 15% in 2025, implying a combined valuation of roughly
**$293M** — down sharply from the 2021–22 peak. Morocco: traditional e-commerce "essentially
abandoned" for fintech only.
— Launch Base Africa, 2026-02-23.
Source: https://launchbaseafrica.com/2026/02/23/maxab-wasoko-swaps-founders-for-operators-in-hunt-for-profitability/
Confidence: **Medium**.

**INFERENCE.** MaxAB is horizontal FMCG distribution to informal retail (kiosks, groceries), not
hospitality. Its strategic direction (logistics-as-a-service, credit, marketplace) is converging
on *payments and lending*, which is where it will collide with any procurement network that
monetises settlement. The repo's "MaxAB $251M revenue / 450K+ merchants" figures were **not
verified in this pass** (§9).

### 5.2 Suplyd (the closest local competitor — absent from the repo's competitive analysis)

**FACT.** Cairo-based **Suplyd** is a digital procurement platform explicitly for **HORECA —
hotels, restaurants and cafes**. It raised **$2M pre-Series A in August 2025** (4DX Ventures,
Camel Ventures, Plus VC, Seedstars), on a $1.6M pre-seed in 2022, claims ~20x growth and
**over 5,000 restaurant customers**, and frames the market as Egypt's **"$10B+ HORECA supply
chain"**.
— Wamda, 2025-08 (round announcement); TechCrunch, 2022-12-14 (pre-seed).
Sources: https://www.wamda.com/2025/08/suplyd-raises-2-million-pre-series-a-build-gen-restaurant-infrastructure ;
https://techcrunch.com/2022/12/14/egypts-suplyd-raises-1-6-to-digitize-restaurants-supply-chain/
Confidence: **High** that the company and round exist; **Medium** for the 5,000-customer claim
(company-sourced).

**INFERENCE.** Suplyd is restaurant-weighted by customer count, but it names hotels in scope and
owns the exact category vocabulary HotelsVendors uses. It is the only local player found that is
vertically aimed at HoReCa procurement. It is **not** described anywhere as ETA-invoice-native,
multi-property-governed, or funder-connected — but absence of evidence is not evidence of absence.

### 5.3 FutureLog

**FACT.** Swiss-headquartered hospitality e-procurement / P2P suite (Ordering, requisitions,
invoicing, supplier catalogue) with hospitality customers globally. Its published office list
(accessed 2026-12-27) is: Switzerland (Baar), Germany (Stuttgart), France (Paris), Poland
(Warsaw), **UAE (Dubai Media City)**, Thailand (Bangkok), Singapore, Japan (Tokyo). **No office
in Egypt and none in Africa.**
Source: https://www.futurelog.com/en/contact (accessed 2026-12-27); product scope:
https://www.futurelog.com/en/our-solutions/ordering
Confidence: **High** (company's own contact page).

**INFERENCE.** FutureLog's failure mode for Egypt is not product capability — it is the absence of
an Egyptian supplier network, no ETA e-invoicing integration, and no Arabic-first EGP-native
operating model. The repo's claim that FutureLog has "zero Egyptian presence" is **supported for
office presence** (High) but **unverified for customer presence** (they could serve Egyptian
properties remotely).

### 5.4 Local distributors and hotel ERP modules

**UNKNOWN.** No sourced mapping of Egypt's hotel-supply distributors (F&B wholesalers, linen and
laundry suppliers, amenities/amenity bottle fillers, engineering/spares traders, chemical
suppliers) was produced in this pass — no directory with counts, revenues or coverage. Likewise,
no source establishes which purchasing/ERP module Egyptian hotels actually run, or what share of
properties have any procurement system at all.

**FACT (partial).** Egypt's industrial supplier base is geographically concentrated in named
zones — 6th of October City has **four industrial zones** (https://en.wikipedia.org/wiki/6th_of_October_(city),
accessed 2026-12-27) and 10th of Ramadan City is a large named industrial zone
(https://madeinegyptgate.com/en/industrial-zones/ic-10th-of-ramadan/). **UNKNOWN:** the number of
factories in either zone from an official source. The repo's "1,853 factories in 6th of October"
and "3,000+ in 10th of Ramadan" figures were **not verified** (§9).

### 5.5 The informal status quo

**FACT.** WhatsApp/PDF/Excel is documented as the hospitality norm by a vendor blog (§1.1) —
Low confidence for Egypt. **UNKNOWN:** any measurement of its share of Egyptian hotel spend.

---

## 6. Supplier side

### 6.1 Who supplies hotels

**UNKNOWN (mapping).** No sourced inventory of Egyptian hotel suppliers by category, size,
revenue or margin. What exists is: Egypt has ~11,500 hospitality establishments worth EGP 182bn
(GAFI, 2024-05), a fragmented HoReCa supply chain (Wamda, 2025-08), and industrial supply
concentrated in the Cairo belt (6th of October, 10th of Ramadan) plus coastal clusters.

### 6.2 Margins

**UNKNOWN.** No Egyptian source for hotel-supply distributor gross margin, wholesaler margin, or
manufacturer-direct margin. Generic FMCG-distribution margin figures found online are not
Egypt-specific and are not used here.

### 6.3 What suppliers lose today

**FACT (indirect but strong).** Suppliers' working capital is being financed at scale:
EGP 132.2bn of receivables were factored in 2025 (+77.8% y/y), and the regulator has built an
invoice-verification rail with MoF/ETA specifically to stop double-financing.
— Zawya/DNE, 2026-02-09 (FRA data). Confidence: **High**.
**INFERENCE.** A 78% one-year increase in factoring volume is consistent with suppliers selling
receivables because buyers pay slowly — but no source measures hotel-specific payment delay, so
"hotels pay suppliers late" remains **UNKNOWN**, not fact.

**FACT.** MaxAB's merchant lending (99% claimed repayment, $20M disbursed) shows Egyptian
suppliers/merchants absorb working-capital cost and that repayment behaviour, when instrumented,
is measurable. Confidence: **Medium**.

### 6.4 How suppliers currently find hotels

**UNKNOWN.** No source. Trade shows (HORECA Egypt/MENA), distributor reps, and personal
relationships are the plausible channels; none is documented for Egypt in this pass.

---

## 7. FX and inflation reality

**FACT — exchange rate (period averages, official).**
World Bank, indicator PA.NUS.FCRF (last updated 2026-12-16), EGP per USD:

| Year | EGP/USD average |
|---|---|
| 2021 | 15.64 |
| 2022 | 19.16 |
| 2023 | 30.63 |
| 2024 | 45.30 |
| 2025 | 49.23 |

Source: https://api.worldbank.org/v2/country/EGY/indicator/PA.NUS.FCRF?format=json&date=2019:2025
Confidence: **High**.
**Spot:** USD/EGP **53.88** as of 2026-12-27 00:02 UTC (exchangerate-api via open.er-api.com).
Confidence: **Medium** (aggregator, not CBE).

**INFERENCE.** The pound lost roughly **72% of its dollar value** between the 2021 average
(15.64) and today's spot (53.88); from the 2022 average it is **-64%**. Any SKU with imported
content repriced by that order of magnitude within four years.

**FACT — inflation.**
World Bank CPI (annual %): 2022 **13.9**, 2023 **33.9**, 2024 **28.3**, 2025 **14.1**
(same API, `FP.CPI.TOTL.ZG`, updated 2026-12-16). Confidence: **High**.
CBE CPI release, 2026-12-10: urban headline **14.3% y/y in November 2026** (12.7% in October
2026); core **14.3% y/y**. Confidence: **High**.
Source: https://www.cbe.org.eg/en/news-publications/news/2026/12/10/13/38/cpi-press-release-november-2026

**FACT — how this shows up in hotel pricing.** Egyptian hotels reprice in pounds far faster than
costs: national branded ADR rose **31.6%** in FY2025 while occupancy rose 5.5pp; ODE's El Gouna
ARR rose **38.7%** in 1H2025. Hotel revenue is substantially dollar-linked (85% foreign occupancy
at El Gouna) while **cost of supply is substantially pound-linked and import-exposed**.
Confidence: **High** for the operator figures.

**INFERENCE (behavioural).** Three buying behaviours follow from the data, and are the only
FX-driven behaviours the evidence supports:
1. **Forward buying of import-exposed SKUs** to beat announced price increases (consistent with
   14% administered fuel-price jumps and double-digit non-food inflation).
2. **Substitution to local content** where specification allows, because local cost rises slower
   than the dollar.
3. **Shorter price-validity windows** in supplier quotes, because a quote held for a quarter loses
   money. **UNKNOWN:** whether Egyptian hotels actually behave this way — this is inference from
   prices, not observation of behaviour.

---

## 8. Consolidated fact table

| # | Claim | Value | Source | Date | Conf. |
|---|---|---|---|---|---|
| 1 | Total hotel rooms, Egypt (regular+floating) | 222,716 | egypttoday.com/Article/3/132410 | 2024-05-20 | High |
| 2 | Total hotel capacity, Egypt | ~220,044 rooms | tourismreporter.com (300k-room mandate) | early 2026 | Medium |
| 3 | Hospitality establishments in Egypt | 11,500, worth EGP 182bn | GAFI via egypttoday | 2024-05-20 | High |
| 4 | Branded supply 2028 | 92,800 keys, 4.9% CAGR | Colliers via zawya 3085201 | 2026-12-21 | High |
| 5 | Cairo branded inventory | 20,400 (2025) → 26,900 (2028) | Colliers via zawya | 2026-12-21 | High |
| 6 | Cairo share of new branded keys to 2028 | 72% of ~9,000 | Colliers via zawya | 2026-12-21 | High |
| 7 | Cairo five-star inventory | 17,600 (2025) → 20,900 (2028) | Colliers via zawya | 2026-12-21 | High |
| 8 | North Coast keys | 5,000 (2023) → 8,200 (2025) → 9,700 (2028) | Colliers via zawya | 2026-12-21 | High |
| 9 | Hurghada keys added | ~4,400 (2023–25); ~640 more by 2028 | Colliers via zawya | 2026-12-21 | High |
| 10 | Pipeline under construction | 185 hotels / ~46,000 rooms (2026); 143 / 33,900 (2025) | W Hospitality via businesstodayegypt 7922 | 2026-09-22 | High |
| 11 | Egypt share of Africa pipeline | 37% (rooms), 35.5% y/y growth, 53 deals 2025 | W Hospitality via thehotelblueprint / businesstodayegypt | 2026 | High |
| 12 | FY2025 national branded occupancy | 69.9% (FY2024: 64.4%) | CoStar via thehotelblueprint | 2026-06-11 | Medium |
| 13 | FY2025 national ADR / RevPAR | EGP 6,471 (+31.6%) / EGP 4,523 (+43.0%) | CoStar via thehotelblueprint | 2026-06-11 | Medium |
| 14 | Cairo occupancy Q4 2025 | 71.1% | JLL via thehotelblueprint | 2026-06-11 | Medium |
| 15 | El Gouna hotels occupancy / ARR | 74% / EGP 5,705 (1H2025, +38.7%) | ODE 1H2025 via zawya 505378 | Aug 2025 | High |
| 16 | El Gouna Q2 2025 occupancy / ARR | 76% / EGP 6,216 (+30.3%) | ODE 1H2025 via zawya | Aug 2025 | High |
| 17 | Foreign share of El Gouna occupancy | 85% | ODE 1H2025 | Aug 2025 | High |
| 18 | Taba Heights occupancy 1H2025 | 20%; 1 of 6 hotels open | ODE 1H2025 | Aug 2025 | High |
| 19 | Travco Group scale | 68+ hotels, 18,859 rooms, 28 Nile cruisers, 24,000 Egypt staff | travcogroup.com/group/facts-figures | accessed 2026-12-27 | Medium |
| 20 | Pickalbatros scale | 35 hotels, 16,000+ rooms, 14,000 staff | pickalbatros.com/about-us | accessed 2026-12-27 | Medium |
| 21 | Orascom Development Egypt hotels | 24 hotels, >4,900 rooms | ODE 1H2025 | Aug 2025 | High |
| 22 | Tourist arrivals Jan–Aug 2026 | 12.7M (12.2M Jan–Aug 2025) | businesstodayegypt | 2026-09-22 | High |
| 23 | Tourism revenue Jan–Aug 2026 | $12.0bn ($11.8bn) | businesstodayegypt | 2026-09-22 | High |
| 24 | IMF tourism revenue forecast | $19.9bn FY25/26 → $20.8bn FY26/27 → $29.8bn FY30/31 | businesstodayegypt (IMF) | 2026-09-22 | High |
| 25 | ETA B2B e-invoicing mandate | Mandatory, all ETA-registered companies, since 2022-12-15 | Law 206/2020 Art.37; MoF 188/2020, 230/2022, 38/2024 via lookuptax | checked 2026-12-22 | High |
| 26 | ETA invoice mechanics | JSON/XML, CAdES-BES signature, UUID + long ID, POST /api/v1.0/documentsubmissions/ | ETA SDK via lookuptax | checked 2026-12-22 | High |
| 27 | Buyer national-ID threshold | EGP 25,000 (from EGP 50,000), since 2024-08-01 | ETA via lookuptax | 2024-08 | High |
| 28 | ETA penalty | EGP 20,000–100,000 (Art. 71); no cost recognition without e-document | Law 206/2020; ETA head 2025-10-12 | checked 2026-12-22 | High |
| 29 | Small-enterprise ETA obligation | Turnover < EGP 20M under Law 6/2025 must join both systems | ETA via lookuptax | 2026-03-07 | High |
| 30 | Factored paper value, Egypt | EGP 132.2bn (2025) vs EGP 74.5bn (2024), +77.8% | FRA via zawya 365137 | 2026-02-09 | High |
| 31 | FRA factoring portal | Invoice verification against MoF/ETA; reserve-and-upload model | FRA via zawya | 2026-02-09 | High |
| 32 | MaxAB–Wasoko Egypt fintech | >$180M annual turnover; >$20M WC loans; >99% repayment | launchbaseafrica | 2026-02-23 | Medium |
| 33 | MaxAB–Wasoko valuation | ~$293M implied (VNV markdown) | launchbaseafrica | 2026-02-23 | Medium |
| 34 | Suplyd | HORECA digital procurement (hotels, restaurants, cafés); $2M pre-Series A; >5,000 restaurants | wamda 2025-08; techcrunch 2022-12-14 | Aug 2025 | High / Medium |
| 35 | Egypt HORECA supply chain size | "$10B+" (investor framing) | 4DX Ventures via wamda | Aug 2025 | Low |
| 36 | FutureLog footprint | Offices: CH, DE, FR, PL, UAE, TH, SG, JP — **no Egypt/Africa office** | futurelog.com/en/contact | accessed 2026-12-27 | High |
| 37 | EGP/USD period averages | 15.64 (2021), 19.16 (2022), 30.63 (2023), 45.30 (2024), 49.23 (2025) | World Bank PA.NUS.FCRF | updated 2026-12-16 | High |
| 38 | EGP/USD spot | 53.88 | open.er-api.com | 2026-12-27 | Medium |
| 39 | CPI inflation | 13.9% (2022), 33.9% (2023), 28.3% (2024), 14.1% (2025) | World Bank FP.CPI.TOTL.ZG | updated 2026-12-16 | High |
| 40 | Urban headline / core inflation | 14.3% / 14.3% y/y (Nov 2026) | CBE CPI release | 2026-12-10 | High |
| 41 | Fuel price adjustment | +14.0% gasoline, diesel, kerosene, LPG | CBE Apr 2025 via thehotelblueprint | 2025-04 | Medium |
| 42 | Hospitality runs on WhatsApp/PDF/Excel | qualitative claim, no sample, not Egypt-specific | grouple.pro blog | 2026-05-10 | Low |
| 43 | 6th of October City | four industrial zones | en.wikipedia.org 6th_of_October_(city) | accessed 2026-12-27 | Medium |

---

## 9. Corrections to claims already circulating inside the repo

These were checked because they are used as premises elsewhere. Each is either contradicted or
unsourced; they should not be repeated as fact.

| Repo claim | Where it appears | Finding |
|---|---|---|
| "Chain hotels = 51.2% share and climbing" | `AGENTS.md` (COO roadmap) | **Contradicted by arithmetic.** Colliers puts *branded* supply at 92,800 keys by 2028 (4.9% CAGR) against ~220,000 total rooms — implying **~36% branded share in 2025**, not 51.2%. (§4.2) |
| "Egyptian hospitality = $21.54B (2026), 7.12% CAGR" | `AGENTS.md` | **UNKNOWN.** No source found in this pass matching the figure, the year or the CAGR. Do not cite. |
| "MaxAB–Wasoko $251M revenue, 450K+ merchants" | `AGENTS.md` | **UNKNOWN.** Not verifiable in this pass. The verified figures are the fintech ones in row 32. |
| "6th of October = 1,853 factories; 10th of Ramadan = 3,000+" | `AGENTS.md` | **UNKNOWN.** No official count found. Only "four industrial zones" is confirmed for 6th of October. |
| "No ETA-native hospitality platform exists in Egypt" | `AGENTS.md` | **UNVERIFIED and partly risky.** A negative cannot be sourced; and Suplyd already serves hotels while naming HORECA explicitly (§5.2). Any "no one is doing this" claim needs a named, dated scan before it is used externally. |
| "FutureLog has zero Egyptian presence" | `AGENTS.md` | **Supported for offices** (no Egypt office on their contact page). **Unverified for customers.** (§5.3) |
| "60% of storage freed; ~$780K/yr for a 15-property chain" | `AGENTS.md` | **UNKNOWN.** No source for either the 60% or the figure. Hypothesis only. |
| "Hotel groups use WhatsApp + Excel" | `AGENTS.md` | **UNKNOWN.** Industry-wide vendor claim exists; no Egyptian evidence. (§1.1) |

---

## 10. Unknowns to resolve (primary research, in priority order)

1. **The buying process.** 5–8 interviews with procurement/finance leads at Egyptian groups
   (Travco, Pickalbatros, ODE, Amer, TMG Hospitality, Sunrise): who holds the budget, what system
   holds the PO, what the approval thresholds are, how often prices are renegotiated, and what the
   invoice-to-payment cycle actually is.
2. **Group purchasing structure at 5 / 10 / 50 properties.** Is there a frame agreement? Who signs?
   What is bought centrally vs locally? Where does the group *fail* today?
3. **Supplier economics.** Gross margin, MOQ, lead time, payment terms, and cost-to-serve for
   Egyptian hotel-supply distributors and SME manufacturers in 6th of October and 10th of Ramadan.
   Nothing in this brief substitutes for supplier interviews.
4. **The ETA reality on the ground.** Sandbox + 2 real hotels: what fraction of supplier invoices
   arrive with a valid UUID, how long validation takes, and who re-issues when a supplier cannot
   produce a compliant invoice. Also confirm whether any intermediary-signature path applies.
5. **Payment terms and factoring appetite.** Do Egyptian hotels accept assignment of receivables
   (notice of assignment) without losing the relationship? What does a factor require before
   advancing against an ETA-validated hotel invoice?
6. **Suplyd's actual hotel volume** (vs restaurants), whether they touch hotels' multi-property
   accounts, and whether they are ETA-integrated.
7. **Official factory counts** for 6th of October and 10th of Ramadan (IDA / GAFI / governorate
   registries), replacing the unverified figures in §9.
8. **CoStar primary data.** Buy or licence the *North Africa Hospitality Review* rather than citing
   a secondary compiler; the ADR/RevPAR series is load-bearing for any seasonality claim.

---

## 11. What the evidence permits and what it forbids

No recommendations. Only the boundary of what the sources support.

**Permitted by the evidence**
- Egypt is a large, growing, chain-dominated-at-the-margin hotel market (~220k rooms, 92.8k branded
  keys by 2028) with a heavily unbranded majority (~64%).
- A small number of Egyptian groups control 20–68 hotels each — a real, addressable multi-property
  decision surface.
- Input costs are volatile at a magnitude (FX −64% since 2022 average; CPI 33.9% in 2023) that
  makes price validity and re-quoting a first-class problem rather than a nice-to-have.
- E-invoicing is already mandatory and already the rail that financing runs on — receivable
  identity is an ETA UUID, not a paper invoice.
- Factoring is a fast-growing, regulated, digitising market (EGP 132.2bn in 2025, +77.8%) with a
  regulator-built invoice-verification rail.
- At least one local HoReCa procurement platform (Suplyd) exists with real customer volume.

**Forbidden by the evidence**
- Repeating "51.2% chain share", "$21.54B TAM", "1,853 factories", "MaxAB 450K merchants",
  "60% of storage freed" or "$780K found money" as facts.
- Asserting that Egyptian hotels buy via WhatsApp/Excel, that they pay late, or that they have no
  procurement system — none of these has a source.
- Asserting that no ETA-native hospitality platform exists.
- Assuming national demand curves: a 20% and a 76% occupancy sub-market exist simultaneously in the
  same half-year in the same country.
- Treating distributor margins, MOQs or lead times as known.
