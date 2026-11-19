# History of Decisions

> Every locked decision, with date + why. Only the owner (or documented evidence from the repo) adds to this file. No unverified facts.

## 2026-11-19 — Founder OS cleaned; discovery-only scope locked

**Why:** The user rejected unverified facts (hotel names, Shark-Breaker, specific hotel chains, invented credit limits) being saved as company facts. Company files now contain only the verified HV model. Real business names must be discovered separately with source URLs and saved to company/discovery-*.md only.

**Decision:**
- `company/overview.md`, `company/customers.md`, `company/offerings.md`, `company/brand-voice.md` — rewritten to remove all unverified content.
- No hotel/supplier/carrier/funder names saved until source-verified.
- Discovery files: `company/discovery-hotels.md`, `company/discovery-suppliers.md`, `company/discovery-carriers.md`, `company/discovery-funders.md`.
- Only GPS + Temp / Cold Run is in build scope this cycle. Cards & Lockers, Scheduled Orders, Diagnostic Wizard deferred.

## 2026-11-18 — Dual-price engine + factoring gate shipped

**Why:** The 48h supplier-payment automation needs a single backend source of truth for the Credit / Cash / Buffer spread, and every factoring release must be gated on ETA + facility + non-duplicate.

**Decision:**
- `lib/fintech/dual-price-engine.ts`: pure resolver, integer-bps arithmetic (12% default buffer, 8% factoring minimum). Automation negotiates on **Cash Price only**.
- `lib/fintech/factoring-gate.ts`: composite release gate. Blocks when price is not viable, ETA UUID is absent / not ACCEPTED, the facility is not ACTIVE, or the invoice is already factorized. Writes hash-chained `FACTORING_RELEASED` / `FACTORING_BLOCKED` audit entries, each carrying the mandatory disclaimer.
- Schema: `creditPrice/cashPrice/bufferRateBps/supplierConfirmedConversion` on price-bearing rows; `resolvedCashEquivalent/resolvedBufferBps/convertedToCash/bufferAmount/supplierConfirmedAt` on `FactoringRequest`.
- Verification at the time: `tsc --noEmit` clean; dual-price 17/17; funding-referral 8/8.

## Core locked rules (standing)

- **Dual-price:** Credit + Cash + Buffer stored per product. Negotiate on Cash only. If only credit given, Cash = Credit × 0.88 and the supplier must confirm. Block if PO cash ≠ catalog cash. Block if buffer < 8%.
- **ETA:** One ETA UUID = one factoring. Block if already factorized. Block if no UUID or not ACCEPTED. Egypt ETA only. No ZATCA.
- **No scraping.** Catalog only with permission. First version: manual Excel import weekly.
- **Never show cash price to hotel.** Never show funder fee to hotel. Never show a 3-month vs 6-month price table as interest.
- **Tenant isolation.** Hotel A never sees Hotel B prices, suppliers or volumes. Supplier sees only POs to them.
- **HV never touches money.** HV is the proof / data layer. The funder / bank is the money layer.
- **AI agents never act alone.** Ask first, suggest, wait for human approval. Auto-approve OFF by default.
- **Temperature:** 2–4 °C GREEN. 4.1–6.0 °C YELLOW warning (accept + photo + notify). 6.0 °C = WARNING, 6.1 °C = REJECT. > 6.0 °C RED reject, auto claim, photo, audit. Temp log required at pickup AND arrival; one missing → block receiving.
- **PMS:** stub only. HV event → pending in Opera queue → "Pending approval in Opera". Do not call real Opera/Cloudbeds.