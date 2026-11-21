# RFC — Marketplace design boundary, dashboard direction and anti-slop cleanup

- **Date:** 2026-11-21
- **Status:** AUTHORIZED BY DELEGATED EXECUTIVE PANEL — effective unless the owner overrides it
- **Source revision:** `d4c30ef1` on `staging/5-code-stack-onboarding-coverage-operating-category`
- **Decision source:** `hv-executive-panel` (session `ses_e040a612cffeaXOoD8hwYPqNgf`), challenged by `hv-design-critic` (session `ses_e04145471ffe8AexrL0zXcD8SD`)
- **Scope:** design boundary and documentation only. No implementation, push or deploy is authorized by this RFC.

## 1. Decisions recorded

### D1 — Public `/marketplace` boundary: VALIDATED, held
The public surface is a **reviewed, supplier-neutral specification directory**, not a commercial storefront.

| Context | Permitted | Forbidden |
|---|---|---|
| Public `/marketplace` (anonymous) | Generic specification name, category/subcategory, unit of measure, purchase unit, sanitised description, first-party navigation artwork | Credit/cash price, stock or on-hand quantity, supplier name/legal identity/tax ID, source URL, binding offer, seller-specific lead time, buyer identity |
| Authenticated hotel/supplier workspace | Commercial fields only for the assigned counterparty, after RFQ assignment, Authority-Matrix approval and the payment-guarantee gate | Cross-tenant data, competitor terms, funder identity/credentials, ETA tokens, unauthorised price/stock disclosure |

This is not a "hide everything" ruling. The authorized-stage disclosure path already exists in source: `components/v2/supplier-console.tsx:25–29` and `components/v2/supplier-stock-client.tsx:199–213`. Because the Authority Matrix contains an unresolved allow-all stub, the path is a **capability boundary, not a production claim**. CRO sign-off remains required.

Rejected: public prices/stock/vendor attribution (unmeasured conversion upside cannot outweigh an absolute disclosure veto; `AGENTS.md:21–24`, `app/(marketing)/marketplace/page.tsx:21–33`, `components/marketing/marketplace-directory.tsx:122`, `lib/directory/public-directory-profile.ts:87–139`).

### D2 — Dashboard visual direction: CONDITIONAL
Selected direction: **Version C synthesis** — charcoal/ink workbench shell, **opaque porcelain data planes**, restrained ice-blue signal (`docs/designs/role-dashboard-design-brief.md:56–69`). It preserves G7's institutional dark frame while rejecting stacked translucency that the visual-design skill warns against.

Rejected: strict G7 glassmorphism as literally written; full light editorial system; the near-white CommerceOS console as a template.

**Hard gates before any dashboard implementation:**
1. Owner + CRO sign a G7 amendment/waiver of the literal `backdrop-blur` / `bg-white/5` clause. The panel cannot waive a guardrail.
2. Architecture/data VETO resolved (schema–migration source of truth).
3. Security VETO resolved (tenant scope, Authority Matrix, audit immutability, ETA keys).
4. Fintech VETO remediated and re-reviewed (session `ses_e0432ac57ffdHQSNg54mwofeUR`, 38/100, Not Ready).
5. CEO click-through proof that each named role screen completes its primary task at 1440×900, 1024×768, 768×1024 and 390×844, with honest empty states.

### D3 — Cleanup RFC: AUTHORIZED, scoped
See §2. The panel rejected both "hold everything" and a broad marketplace rewrite.

### D4 — Design references: CONDITIONAL, layout grammar only
No assets, copy, palette-as-prescription or code from any Dribbble image. Provenance, author and licence are unverified for all three references.

- **Inventory reference:** dense SKU/barcode/batch/expiry/credit/cash/stock table, narrow counts rail, quick search + category filter and bulk-edit affordance — **authenticated supplier workspace only**. Reject `Productivity Score: 88`, `Views Today/This Week`, `AUTOMATICALLY SAVED` and near-white 72% palette as rules; the last is a behavioural claim the runtime does not prove.
- **Supplier/CommerceOS reference:** status-tabs-with-counts and a "needs attention" band — **authenticated hotel/admin workbench only**. Hard-reject customer names/emails, `$` totals, consumer-commerce sidebar taxonomy and the 89%-white palette.

## 2. Cleanup work authorized by this RFC

### P0 — semantic blockers, before further design work
1. Replace `"available records"` at `components/marketing/marketplace-directory.tsx:124` with `"reviewed specifications"`; "available" implies stock and erodes the neutrality boundary.
2. Mark `components/marketing/storefront-client.tsx` and `components/marketing/category-albums.tsx` as **DO-NOT-WIRE** latent disclosure risks. Quarantine/document, do not delete — deletion needs separate owner approval.

### P1 — non-blocking anti-slop
3. Remove dead retail-card CSS at `components/marketing/marketplace-directory.module.css:114–213` and unused decorative gradient residue at `:172–194`.
4. Stop the 4.5 s auto-carousel (`components/marketing/marketplace-carousel.tsx:23–28`); make selection user-initiated. Reduced-motion path already exists.
5. Replace product-like `listingImage()` regex artwork (`lib/directory/listing-visual.ts:34–83`) with category-level or first-party approved imagery, or visibly label it illustrative.
6. Consolidate hard-coded near-duplicate colours (`#5B92FE`, `#3f78e0`, `#1d2730`) into existing semantic tokens.

Owner of cleanup: design lead. CRO review required for P0 items 1–2. Any visual change requires browser re-verification at the four widths in D2 gate 5.

## 3. Correction and unresolved evidence

- The panel repeated the `112 of 184` schema/migration divergence figure from `HANDOVER.md:10,20`. A previous direct review reported **96 of 184**. A mechanical count on this revision found 184 models and 153 `CREATE TABLE` statements, but that is not a like-for-like model-to-table match. **The divergence count is disputed and must be re-verified by the architecture reviewer** before D2 gate 2 is treated as closed.
- Fintech review returned a VETO (38/100, Not Ready). P0 blockers: evidence-free payment guarantee (`app/api/v2/orders/guarantee/route.ts:24-40`), importable unconditional authority functions (`lib/auth/authority-matrix.ts:673-675`, `lib/stubs-export.ts:17`), likely inverted ETA tax-ID validation (`lib/eta/validator.ts:113-126`), schema/migration drift, and unwired fee/settlement with `moneyMoved:false` (`app/api/v2/funding/route.ts`, `lib/fintech/fee-calculator.ts`). Closed pilot and production launch are vetoed; internal demo is allowed only with seeded/demo data and referral-only labelling. Architecture/data and security VETOs also still stand. None are resolved by this RFC.
- No browser render evidence exists at 1440/1024/768/390 for the public directory or any role screen.

## 4. Explicit non-goals
- No public commercial-data spec change.
- No dashboard implementation or G7 amendment without the named signatures.
- No push, deploy, migration application, or production write.
- No funder identity, ETA credentials, client-side role state, or new API routes.

## 5. Sign-off ledger

| Gate | Owner | Status |
|---|---|---|
| D1 boundary | Owner + CRO | Delegated decision recorded; owner may override |
| G7 reconciliation | Owner + CRO | OPEN |
| Architecture/data VETO | CRO + architecture reviewer | OPEN |
| Security VETO | CRO | OPEN |
| Fintech audit | CFO | VETO — remediation + re-review required |
| Render verification | CEO click-through | OPEN |
| P0 cleanup | Design lead + CRO | AUTHORIZED, not started |
