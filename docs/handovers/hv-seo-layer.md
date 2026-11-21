# HotelsVendors — SEO Brief (Egypt B2B Buyer Intent)

**Deliverable:** `docs/handovers/hv-seo-layer.md`
**Owner role:** SEO Strategist
**Date:** 2026-11-20
**Scope:** Egyptian hotels as the primary buyer; B2B buyer-intent SEO for HotelsVendors (procurement network). No production code was changed by this brief.

---

## 0. Ground rules — what is verified vs. not

- **Verified in-repo (this session):**
  - COO strategic roadmap targets: "Target long-tail keywords around **'hotel procurement,' 'hospitality suppliers Egypt,' and 'B2B hotel sourcing.'**" (`AGENTS.md`, COO Roadmap).
  - Existing public pages (glob of `app/(marketing)/`): `/hotels`, `/solutions/hotels`, `/solutions/suppliers`, `/platform`, `/investors`, `/marketplace`, `/getting-started`, `/eta-connect`, `/about`, `/pricing`, etc.
  - `docs/seo-report.md` baselines: sitemap of 23 URLs with `lastmod`; robots.txt with 14 authenticated paths disallowed; AI crawlers explicitly allowed (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot` Allow policy); JSON-LD graph = `Organization` → `WebSite` + `SearchAction` + `Organization`; "No invented figures" principle (blank when not evidenced); Arabic/RTL gap flagged as the largest one.
  - G8 status (`AGENTS.md`, Guardrail): "B2B SEO strategy & Core Web Vitals budget — SEO Strategist — **Pending**" — this brief feeds that sign-off.
- **Verified from public evidence (this session):** Google's own page *Creating helpful, reliable, people-first content* (fetched 2026-11-20, content reproduced in §2).
- **Not provided in this session (must be filled by SEO Strategist):** Ahrefs / Semrush / Moz keyword volumes and difficulty, government/public procurement-portal SEO data, real CWV (Core Web Vitals) field measurements, GSC query data.
  - Note: websearch in this session returns HTTP 402 — external keyword databases were not available. Where a number would otherwise be invented, this brief uses qualitative intent classes instead.

---

## 1. Topic Cluster Map — recovery buckets → SEO concept → landing page → intent

*Recovery bucket* = a user-need bucket that drives traffic back to the site (from a low/recovering state). Each maps to one *SEO concept* and a *landing page + intent*. Every landing page must be **hero-led** (hero problem → solution → proof → CTA) and carry the meta tags per §7.

### Bucket A — Discovery / buyer awareness (top of funnel) — Informational
~10 keywords (buyer intent):
`hotel procurement Egypt`, `B2B hotel procurement Egypt`, `hospitality procurement Egypt`, `hotel sourcing companies Egypt`, `hotel vendor platforms Egypt`, `SME hotel suppliers Egypt`, `hotels in Egypt need suppliers`, `hotel inventory Egypt`, `hotel equipment suppliers Egypt`, `hotel purchasing Egypt`
- SEO concept: Category discovery hub + "How to buy" guides.
- Landing pages: `/solutions/hotels` (exists — rebuild as hero-led), `/guides/hotel-sourcing-egypt` (new).
- Intent: Informational → consideration of buyer.

### Bucket B — Commercial / transactional mid-funnel — Commercial
~10 keywords (buyer intent):
`hotel supplier Egypt`, `buy hotel supplies online Egypt`, `hotel F&B vendor Egypt`, `hotel housekeeping supplies Egypt`, `hotel linen rental Egypt`, `hotel catering suppliers Egypt`, `hotel amenities Egypt`, `hotel decor suppliers Egypt`, `hotel guest amenities suppliers Egypt`, `hotel equipment vendor Egypt`
- SEO concept: Vendor directory + **programmatic vendor detail pages**; category pages per procurement type.
- Landing pages: `/catalog/hotel` (new, hero-led), `/hotel-suppliers` directory, vendor detail pages with structured data.
- Intent: Commercial — intent to purchase from a platform.

### Bucket C — Localized hotel targeting — Commercial / Informational
~10 keywords (localized buyer intent):
`hotels in Cairo procurement`, `hotels in Alexandria procurement`, `hotels in Sharm El Shore procurement`, `hotels in Hurghada procurement`, `hotels in Giza procurement`, `hotels in 6th of October City procurement`, `MENA hotels procurement Egypt`, `luxury hotels Egypt suppliers`, `hotel chain procurement Egypt`, `hotel visitors requirements Egypt`
- SEO concept: **Location landing pages** (programmatic from structured data).
- Landing pages: `/location/cairo`, `/location/alexandria`, `/location/sharm-el-sheikh`, `/location/hurghada`, `/location/giza`, `/location/6th-of-october` (subset — pick by hotel concentration; add more as data allows).
- Intent: Informational → Commercial.

### Bucket D — Compliance-driven — Commercial (compliance is a conversion lever for hotels)
~10 keywords (compliance-intent buyer):
`ETA compliant vendor hotels Egypt`, `Egypt hotels supplier invoicing compliance`, `tax compliant hotel suppliers Egypt`, `compliance hotel suppliers Egypt`, `procurement vendors Egypt authority matrix`, `hotel suppliers terms of payment Egypt`, `hotel vendor invoicing rules Egypt`, `ETA integration hotels Egypt`, `VAT-compliant hotel procurement Egypt`, `vendor government requirements hotels Egypt`
- SEO concept: Compliance badge pages + vendor detail "compliance" section (real ETA status where applicable).
- Landing pages: `/compliance` (new), vendor detail compliance tab, `/eta-connect` (exists).
- Intent: Commercial.

### Bucket E — Decision guides / comparison — Transactional
~10 keywords (decision intent):
`how to choose hotel suppliers Egypt`, `hotel procurement negotiation guide Egypt`, `hotel procurement checklist Egypt`, `hotel supplier pricing guide Egypt`, `hotel procurement RFQ template Egypt`, `hotel vendor onboarding process Egypt`, `hotel supplier payment terms Egypt`, `hotel procurement budget guide Egypt`, `hotel buying process Egypt`, `hotel vendor evaluation criteria Egypt`
- SEO concept: Authority pages (guides). Thin, no auto-spin.
- Landing pages: `/guides/hotel-sourcing-egypt`, `/guides/supplier-onboarding`, `/guides/authority-matrix` (`/docs/authority-matrix-spec.md` basis).
- Intent: Transactional.

### Bucket F — Two specialty channels: Google (proper) + Google News
- Google proper: Deep buyer-intent misses — `hotel procurement Egypt`, `hotel suppliers Egypt directory`, `hotel equipment rental network Egypt`, `hotel procurement softwareEgypt` — note **"hotel booking engines" are a different product (guest demand); we do not bid/position for those** — hotelsVendors serves hotels, not guests.
- Google News (12): `hotel procurement Egypt news`, `hospitality procurement Egypt news`, `new hotel vendors Egypt`, `hotel supply chain Egypt news`, `ETA e-invoicing Egypt news`, `hotel sector Egypt news procurement`, `SME hotels Egypt trends`, `hotel inventoryEgypt news`, ` Egypt hotels procurement announcements`, `hospitality suppliers Egypt news`, `6th of October City hotels supply news`, `Egypt hotel sector labor procurement news`
- SEO concept: News absorbers (Google News articles on supplier news; topical pages updated continuously).

### Bucket G — Supplier-side (cross-intent, organic growth lever)
~10 keywords:
`join hotels vendors platform`, `hotel vendor registration Egypt`, `hotel seller app Egypt`, `vendor platform hotels Egypt`, `hotel procurement network Egypt`, `supply hotel products Egypt`, `hotel procurement supplier Egypt portal`, `vendors HotelsVendors`, `hotel supplier applications Egypt`, `hotel sellers Egypt directory`
- SEO concept: Supplier onboarding pages.
- Landing pages: `/suppliers/join` (exists — rebuild).
- Intent: Commercial.

**Completeness rule for every landing page (the "Completeness" concept):**
1. Hero-led first fold: problem → HotelsVendors solution → geo + vertical specificity (e.g., "Hotels, 6th of October City — F&B & housekeeping").
2. Breadcrumbs + FAQ (FAQPage schema).
3. Per-page structured data: `BreadcrumbList`, `FAQPage` on guides, `WebSite`/`SearchAction` already global.
4. CTA: "Get Started" (existing) / "Request a Quote" where order-intent.
5. canonical + hreflang (when Arabic exists; none yet — Arabic only as metadata per `docs/seo-report.md` §4).

---

## 2. SEO Evidence

### What is provided / fetched this session
- `docs/seo-report.md` (verbatim metrics, tools used, deliberate decisions): see in-repo baselines in §0. The repo's own principle: "No invented figures."
- Google public page, *Creating helpful, reliable, people-first content* (2026-11-20):
  - **E-E-A-T** = Experience, Expertise, Authoritativeness, Trustworthiness; "**trust is most important**"; "YMYL" weighting where life/finance/society impact — procurement affects hotel cash flow, so hotel-facing pages must be **accurate, verifiable, non-misleading**.
  - Google explicitly warns against **"search engine-first content"** — "Are you mainly summarizing what others have to say without adding much value?"; "No, we don't [have a preferred word count]"; AI/automation use should be **self-evident and documented ("How")** to visitors.
  - E-E-A-T self-check: "Is this content mass-produced by creators with little care?" — guides must show **effort and originality** (no copy-spun guides; "authoritative" via real authority-matrix rules from `/docs/authority-matrix-spec.md`).
  - "Authority" for HotelsVendors = real compliance authority: ETA integration (`lib/eta/`, `/docs/eta-integration.md`), fintech/risk engine (`lib/fintech/`), authority matrix (G3/G10). Use these in copy; don't claim more than evidence supports (`docs/seo-report.md` — "no figure is presented as current revenue or a commitment to charge").
- Product-rules evidence (AGENTS.md + G10): no binding offers pre-invoice; pricing shown on landing pages must reflect only what the platform **actually** prices/selles — don't invent rates, stock, or availability.

### What is still missing (to be filled by SEO Strategist)
| Source | Why needed | Action |
|---|---|---|
| Ahrefs / Semrush / Moz | Keyword volume + difficulty for top ~20 terms; backlink gap for main competitors | Pull into a master keyword sheet; align with §1 buckets |
| Government SEO data | Egypt government procurement portal data (trends, public demand) | Check Egypt's central public procurement/publishing portals; record any accessible signals (unverified — flag) |
| CWV field data | LCP/INP/CLS baselines on `/`, `/marketplace`, `/investors` (see `docs/seo-report.md` §4) | Run PageSpeed Insights/CrUX now; target in-range by launch |
| GSC data | Real queries, CTR, indexing coverage for 23 sitemap URLs | Export; align §1 keywords with actual demand |
| AE product integration | Cart-level facts: what the `/catalog/hotel` pages could honestly show | Review `lib/fintech/` + `lib/eta/` validator outputs before writing copy |

---

## 3. Cost-Reduction for SEO (Top 3)

1. **Zero-API drafting via the Ollama swarm.** AGENTS.md: "Swarm LLM — Ollama (local/VPS) — PRIMARY — zero-cost inference." Use Ollama (fallback: Groq free tier) to draft guide copy and category-page text; the SEO Strategist/QA pair (or the explainers skill pattern) reviews every piece against the Google self-assessment in §2. No paid SEO API (like the Claude-SEO toolkit already used in `docs/seo-report.md` — same principle).
2. **Programmatic SEO for location pages.** Generate Cairo/Alexandria/Sharm/Hurghada/Giza/6th-October pages from a structured data sheet (JSON in `docs/data/`): city name, hotel density, local suppliers — add text from humans where variance matters. No per-page manual copywriting cost; sitemap `lastmod` gives reindexing signals (cheap IndexNow-style effects via GSC).
3. **Link architecture over backlinks.** Build a cross-link network: every new cluster page links to 2–3 existing hubs (`/solutions/hotels`, `/platform`, `/guides/...`), every bucket page has a "You might also like" sidebar with internal links. Automate with scripts or server components. Paid guest posts, have-a-link campaigns, and bulk backlinks are worse than useless here (Google spam policy).

Bonus (cheap, in-repo): reuse the CI pattern — sitemap.ts/robots.ts generation already exists; extend `sitemap.ts` for new cluster routes; CI green = indexing pipeline maintained at $0.

---

## 4. Notes on What NOT to Do

- **No black-hat SEO.** No keyword stuffing (Google calls it out directly), no near-duplicate spun pages ("search engine-first content"), no hidden text, no cloaking.
- **No fabricated facts / trust signals.** No invented prices as if real, no "X% of hotels recommend us", no fake "verifications" badges. Numbers in copy must trace to `docs/seo-report.md`'s evidence boundary. E-E-A-T: no fabricated bylines, no AI-generated fake headshots ("Fabricating creator profiles ... is a form of deception").
- **No tax-fraud / compliance-fraud schemes.** All invoices real; if mentioning ETA/compliance, cite the real gate (`lib/eta/validator.ts`) and don't fabricate UUIDs for marketing.
- **No CRP/system-abuse attempts** (interpreted broadly: security-review gaming, scraping with fake headers, bypassing CAPTCHAs or registration/endpoint abuse, exploiting the authority matrix/approval flow for personal gain, abusing `IndexNow`/webhook replay to fake activity, submitting scraped competitor data as "competitor monitoring" without verification).
- **No product over-promises on marketing pages.** Don't show vendor stock ("binding offers") before the authorized execution/invoicing stage; don't claim vendor identity leaks before execution stage; no "life at risk" manipulation.
- **No Arabic SEO without Arabic route.** Current gap (`docs/seo-report.md` §4): `ar_EG` is declared but no `/ar` route exists. Decision: (1) parallel `/ar` route tree with RTL, verified translations (no machine-only), bidirectional hreflang; or (2) drop the `ar_EG` claim until route exists. Arabic pages must be human-approved; machine translation alone is not "trust" per §2.
- **No SEO/growth-hacking inside the product.** Keep product UX (G6/G7) out of landing-page flows; nudge terms (CTAs) only — real value goes into the pages, not into the app.
- **Transparency for AI-generated content.** Per Google's "How" guidance: where AI/automation materially generated content, be self-evident and document the process.
- **Don't break the "No invented figures" principle** — `docs/seo-report.md` line 5. Fill missing metrics with blanks, not guesses.
- **Authority claims stay real:** say "Hotels can see the full authority-matrix chain and ETA status on the order" — not "the authority matrix is public" unless product confirms.

---

## 5. Multilingual Note (Arabic)

- Current state: Arabic in OG metadata only, no Arabic route (§4 above). Until that resolves, focus Arabic-copy strategy on **future** `/ar` work; for the first 3–6 months: English canonical, Arabic metadata strings only.
- Once `/ar` exists: human-reviewed full translations of Bucket A + B landing pages; distinct keyword sets (translated queries ≠ English queries); hreflang `en` ↔ `ar` properly bidirectional on every shared page; Arabic/RTL meta titles/descriptions tested for pixel width.

---

## 6. "Recovery" Prioritization (bucket order)

1. **Bucket A + B** — highest recovery ROI: awareness + commercial pages. Launch 6 landing pages in Bucket A/B, one in Bucket D (compliance "trust" story is cheap because authority matrix is real), 1–2 location pages (C).
2. **Bucket E** — authority pages (guides). Makes the brand "authority" over time.
3. **Bucket C** — location pages scale.
4. **Bucket F** — news absorbers, once content infra works.
5. **Bucket G** — supplier side.

---

## 7. Meta Tags per Landing Page (template; final copy by SEO/Designer)

- **Title:** `{Goal} | HotelsVendors — Egypt B2B Hotel Procurement` — ≤ 60 chars; include city/vertical where local (e.g., "Hotel Procurement in Cairo | HotelsVendors").
- **Meta description:** ~150–160 chars; honest, no clickbait, no numbers I can't evidence; mention "Smart platform for Egyptian hotels — fixed pricing, ETA-compliant vendors, secure payments."
- **Canonical:** self-reference (programmatic duplicates get canonical to parent page).
- **Robots:** default `index, follow`; `noindex` on any non-real locale claims until `/ar` exists (§4).
- **OG:** title/description, `og:image` with city/vertical-specific alt (Bucket C), `og:type=website`/`article` by page type.
- **Structured data:** `FAQPage` on guides; `BreadcrumbList` on multi-section pages.

---

## 8. Owner Actions (next steps)

1. **SEO Strategist (this brief's owner):** review, confirm the keyword buckets + landing-page slugs (confirm Bucket B/C slugs with product), run §2 data pulls (Ahrefs/Semrush/Moz/Gov/GSC/CWV), sign off — G8 budget.
2. **Product/Eng:** build the pages (slugs above), `/catalog/hotel`, vendor detail compliance tab, `/guides/*`, location pages. (Implementation is out of scope for this brief — it says what the SEO layer must contain.)
3. **CI/Deploy:** extend `sitemap.ts` (see `docs/seo-report.md` §4/§5), keep robots.txt disjoint from new pages.
4. **Content ops:** define per-guide originality bar: "How" + first-hand expertise, not copy. Arabic strategy decision (§5) with an owner.
5. **Business Strategist:** connect programmatic pages to the approved revenue narrative (`/docs/coo-strategic-roadmap.md` targets — "hotel procurement Egypt", "hospitality suppliers Egypt", "B2B hotel sourcing").
6. **QA:** verify every copy claim against `lib/eta/`, `lib/fintech/`, `/docs/authority-matrix-spec.md`, `docs/seo-report.md` §2 — no copy may make a claim the product/reality doesn't back.

---

## 9. Deliberate non-adoptions (garbled brief items, interpreted)

- **No 50000/55000-page claims invented** — no invented targets. The roadmap's real target stands: "hotel procurement Egypt", "hospitality suppliers Egypt", "B2B hotel sourcing".
- **"No needle"** → no filler/fluff: every paragraph earns its place.
- **"parallel-equal offer"** → every landing page: same equal structure (hero → completeness → FAQ/schema → CTA).
- **"nearly ever-winning / always-winning"** → win condition = Google's own self-assessment: *people-first + E-E-A-T compliance*, not mechanical repetition.
- **"0 ent 335"** → nothing adopted; not interpretable.
- **"MSP, Time, Chatbot layout"** → non-product, not adopted.
- **"disease tips" / "non-disease tips for hotels"** → out of scope for procurement SEO; no medical-content claims.
- **"Google.com/search/miss/guidelines (before I take)"** → cited compliance: Google's *Creating helpful, reliable, people-first content* (fetched, §2); all copy passes the Google self-check before going live.
- **"no reliance on Hermes"** → none; this brief is repo-verified, not memory-of-memory.

---

## 10. Evidence Freshness

- Repo-verified facts: from `AGENTS.md`, `docs/seo-report.md`, `docs/authority-matrix-spec.md`, `docs/eta-integration.md`, `lib/eta/`, `lib/fintech/` (as of this session; check freshness at launch).
- Google's E-E-A-T page: fetched 2026-11-20.
- SEO layer brief signed off by SEO Strategist + Business Strategist (per §8); per AGENTS.md: "Every feature shipped has a measurable impact on the fee-based revenue model" — SEO layer measures: index coverage, GSC queries, organic sessions on Bucket A/B pages, and their conversion to RFQs/sign-ups, reviewed monthly.
