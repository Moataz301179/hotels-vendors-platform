# Marketplace Catalogue — Design Plan (Part A)

**Status:** design plan (Part A). Part B slice 1 has since been implemented **locally only** — see §12. **No crawler, no manifest import into production, no deploy, no new dependency.** This plan is written against the current code verified in `architecture-review.md`; nothing here asserts current production behaviour.

**Revision:** `marketplace/catalog` @ `ac0d66d5`. **Seeded from:** `docs/marketplace/inputs/category-tree.json` (`version 2026-11-29`, approved). **Original-brief items superseded by later inputs:** "14-level tree"→13 departments; "~4,000 products"/"1,438 manifest"→**1,706**; tree "not in worktree / placeholder seed"→**approved file present**; Part B "Using existing data" still holds; no crawler/manifest import in this run.

---

## 0. Inputs applied (Part A + Part B)

1. **Tree loader targets `docs/marketplace/inputs/category-tree.json`.** Do not invent taxonomy; do not reorder. 13 departments `display_order 1..13`. (§1)
2. **Ingestion contract = exactly** manifest `{supplier, supplier_site, registry_category, name, source_url, image_url, quality_score}` + registry `{name, registry_category, website}`; known faults recorded. (§5)
3. **Nothing else changes.** Existing RFQ/approval/order/replenishment/audit contracts preserved. No crawler, no import, no deploy, no new dep.

---

## 1. Category tree contract + tree loader

A **pure, server-side loader** (no DB required for the tree itself). Keep it **pluggable** and **additive**; do not replace `lib/marketplace/*`, `lib/directory/operating-category.ts`, `lib/registry/*`, or `ProductCategory`.

### 1.1 Contract (mirrors the approved file; nothing invented)

```ts
// CategoryTree (loaded from docs/marketplace/inputs/category-tree.json)
type CategoryTree = {
  version: string;                 // "2026-11-29"
  approved: string;                // provenance string, inherited verbatim
  display_rules: string[];         // verbatim; not reinterpreted
  categories: Department[];        // EXACTLY as in file order; loader does NOT re-sort
  held_back_until_filled: string[];// ["Maintenance & engineering","Fire safety & first aid","Office & front desk"]
  quality_score: {
    scale: string;                 // "0-3 per product"
    points: string[];              // verbatim scoring rules
    rotation_rule: string;         // verbatim; loader enforces §3, does not rewrite
  };
};
type Department = {
  key: string;                     // stable machine key, e.g. "food-dry-goods"
  en: string;                      // display name, e.g. "Food & dry goods"
  display_order: number;           // 1..13; **authoritative order; never renumbered**
  sub: string[];                   // sub-branches, verbatim order
  maps_from_registry: string[];    // registry-category labels → this department; may be [] (e.g. electronics-appliances)
  note?: string;                   // inherited verbatim (e.g. alcohol exclusion, table linen, ICO Trade)
};
```

### 1.2 Loader rules

- **Source of truth = the file.** `loadCategoryTree(path = docs/marketplace/inputs/category-tree.json)`. Read-only; cache by `version`. No network.
- **Order = `display_order`.** Sort ascending **numerically once**; assert it equals `1..13` contiguous; **never reorder, never invent, never drop**; preserve `sub` order; preserve `key`. If assertion fails → **fail closed** (no rendering), not silent reorder. (`display_rules[1]`, `display_rules[3]`.)
- **Fixed order output** = the 13 departments in `display_order`. Existing `OPERATING_GROUPS`/`HOTEL_CATEGORIES`/`REGISTRY_CATEGORIES` are **not** the tree; they feed §1.3 mapping only. The repo's current 9/10/14 ad-hoc groupings are **not** used for ordering when the tree is active.
- **`held_back_until_filled`.** These three names are **not** departments; **never rendered**; **not added to order**; recorded so a later tree version can promote them. (Rule: every category must be filled, no empty shown.)
- **`maps_from_registry`.** Normalize `registry_category` (trim, collapse whitespace, case-fold, `&`/`and`/punctuation normalize) and match against `maps_from_registry`. **Many→one** allowed (`paper-disposables` ← `PAPER & DISPOSABLES`+`FOOD PACKAGING`; `room-supplies-amenities` ← `GUEST AMENITIES`+`IN-ROOM`; `housekeeping-cleaning` ← `CLEANING CHEMICALS`; etc.). `electronics-appliances` has `maps_from_registry: []` (note: filled from ICO Trade and similar; new branch) → **no registry source maps in**; it fills only from already-placed products; **never shown empty**.
- **Sub-branch classification.** Products land in a **department**; `sub` assignment is a finer label (keyword/reviewed mapping), **optional**; a product with no sub still counts for department fill; **no mixing unrelated items in one row** (`display_rules[1]`) — rows are per-department (and per-sub where rendered); `edibleRank`-style food ordering is superseded by explicit `display_order` + stable name tie-break.
- **Unmapped registry / unknown `registry_category`.** **Quarantine**, never silently bucketed; not shown; counted; not forced into a department. (Today `operatingCategory` dumps unknowns into "Other operating needs"; **not** reused when tree active.)
- **`registry_category` ≠ `ProductCategory`.** Mapping table registry→tree; tree→`ProductCategory` for DB storage stays the existing 5-value enum (note in §2; nothing changes to Prisma here).

### 1.3 Repo-taxonomy coexistence

Keep `lib/marketplace/categories.ts`, `category-mapper.ts`, `operating-category.ts`, `lib/registry/*`, `firecrawl-import.mapCategory`, `app/api/v2/catalog/coverage` **unchanged**. The tree loader **wraps** them: tree `key` → existing `operatingCategory` code / `ProductCategory` for storage; approved `display_order` **overrides** any local ordering **only** when rendering the approved tree. **No reordering of the 13.** No `AGENTS.md` conflict introduced.

---

## 2. Fixed display order

`display_order` is authoritative. Render order (exactly as in the approved file; **do not reorder**):

| # | key | Department | maps_from_registry |
|---|---|---|---|
| 1 | food-dry-goods | Food & dry goods | DRY GOODS & STAPLES |
| 2 | fresh-chilled-frozen | Fresh, chilled & frozen | CHILLED & FROZEN |
| 3 | beverages | Beverages | BEVERAGES (alcoholic excluded per Mozi 2026-11-29) |
| 4 | kitchen-equipment | Kitchen equipment & tools | COMMERCIAL KITCHENS |
| 5 | restaurant-bar-service | Restaurant & bar service | TABLEWARE & BUFFET (table linen here) |
| 6 | furniture-fixtures | Furniture & fixtures | FURNITURE |
| 7 | paper-disposables | Paper & disposables | PAPER & DISPOSABLES, FOOD PACKAGING |
| 8 | housekeeping-cleaning | Housekeeping & cleaning | CLEANING CHEMICALS |
| 9 | linen-textiles | Linen & textiles | LINEN & TEXTILES |
| 10 | room-supplies-amenities | Room supplies & guest amenities | GUEST AMENITIES, IN-ROOM |
| 11 | electronics-appliances | Electronics & appliances | (none; filled from ICO Trade & similar) |
| 12 | uniforms-workwear | Uniforms & workwear | STAFF UNIFORMS |
| 13 | outdoor-leisure | Outdoor & leisure | OUTDOOR & POOL |

`display_rules` honored: **every category filled, no empty shown**; grouped by department in `display_order`; **never mix unrelated items in one row**; **never show full catalogue**, rotating curated selection per category; order note "Food and beverage and related first, then kitchen, then furniture, then the rest." **Held back (not shown until filled):** Maintenance & engineering; Fire safety & first aid; Office & front desk. (Sub-branch lists are inherited verbatim from the file; not reproduced here.)

---

## 3. Rotation rule

Per category, deterministic rotation of a **curated** selection; **never show everything at once**; **never show empty categories**.

- **Candidate set** per department = products **eligible for display** (§4 filters: reviewed, `RESOLVED` evidence, verified ACTIVE non-synthetic supplier, **approved real supplier photo**, cleaned name, mapped to department, not quarantined) with **`quality_score` re-scored server-side** (§4.3).
- **Preference order** (exactly the file `rotation_rule`): **score 3 first**, **fill with score 2**, **score <2 only if the branch has nothing better**; stable tie-break (e.g. `id`, then name) for reproducibility.
- **Deterministic seed.** Rotation = pure function `(categoryKey, seed, scoredSortedProducts)`. **`seed`** = stable input (e.g. ISO week / day bucket + `categoryKey`, or a server-issued rotation token); same inputs → same selection; no `Math.random`, no client decision. Rotation **window** per category + **pagination** + **see-all** (`/…/[department]`, `?page=`); "see-all" lists the full *filtered* set, still not unbounded rendering.
- **Re-score after any name-cleaning pass.** Scoring happens after cleaning; cleaned name can change `quality_score`; persist re-scored value; rotation reads re-scored value only. (`rotation_rule`.)
- **Filled + non-mixed.** If a department can't reach its per-category minimum from score-3/2, fall back to score<2 **within the same department/sub**; **never borrow from another department to pad**; **never render a department with 0**; never put unrelated items in one row. If still empty → **hold the department** (not rendered) rather than show empty. (Part B detail; **not built**.)
- **Search / filters / sidebar / pagination / see-all** (from brief) operate **on top of** the rotated base; filtering doesn't reorder departments; empty filter result shows honest empty, not invented items.

---

## 4. Product card contract

Every rendered product must satisfy server-verified conditions; **a product with no approved photo is not displayed (no empty cards; no generic/AI/family art substituted for a product photo).**

### 4.1 Required recorded provenance (always stored; not necessarily displayed)

```
productId, uuid?, sku, name, nameCleaned?, nameLang?,           // name faults (§5)
departmentKey, subBranch?, registryCategory, treeKey,           // mapping (§1)
supplierName, supplierWebsite, supplierVerified, supplierActive, supplierSynthetic:false,
sourceUrl, sourceKind,                                          // PRODUCT_PAGE | RANGE_PAGE | OTHER; sourceKind!=PRODUCT_PAGE blocks publication (§5)
imageUrl, imageSourceUrl, imageOwnedBySupplier, imageRightsStatus, imageKind,  // real supplier-hosted http(s); rights
qualityScore (0-3, server-rescored), qualityBasis, scoreRecomputedAfterCleaning:true,
priceBasis,                                                     // FIXED | RFQ | HYBRID | UNKNOWN; repo PricingMode
currency?, unitOfMeasure, packDescription?, minOrderQty?,       // not in manifest; not invented
evidence: { status:RESOLVED, sourceUrl===sourceUrl===product.sourceKey, rawEvidenceHash, provenanceClass, reviewedBy, reviewedAt },
reviewStatus, publicationStatus, auditRef
```

### 4.2 Displayed fields + **conflict with repo disclosure rule**

Brief/Mozi want a product card with **photo + source URL + supplier + price basis**; Part B adds **"real supplier photo with its source URL recorded"**. Repo `AGENTS.md` + code **forbid disclosing vendor identity, source URLs, price/stock, binding offers before authorized execution**; current app emits `toAnonymousCatalogProduct` (no price/supplier/source URL) + **first-party image proxy** + `requestForQuote`, public directory is supplier-neutral + price-less, scraped images off unless rights flag.

**Resolution (design; conflict surfaced, not silently resolved):**
- **Always record** provenance internally (§4.1) + audit; **already-required `imageSourceUrl`/`sourceKey`** + `EvidenceRecord`; **no invention**.
- **Show on card:** real **supplier photo** (served **first-party proxied** `/api/v2/catalog/products/{id}/images/{i}`, ownership + `RESOLVED` re-checked per request, https, `nosniff`, size cap, `sharp` resize); **price basis** field; **`name`** (+ Arabic where present).
- **`sourceUrl` "recorded"**, not necessarily shown; **supplier identity** shown only if repo policy + Mozi confirm; current repo policy says **withheld pre-execution**. **Price** shown only per `pricingMode` + repo policy + `requestForQuote`; current repo hides price pre-RFQ. **No stock on card.**
- **No empty card:** filter out anything failing §4 (esp. no approved photo), rather than render placeholder. (Current repo renders "Image pending review"/icon; stricter here.)
- **Decision needed from Mozi** (carried to Part C): source-URL display, supplier-name display, price-basis display, image-rights basis. Until decided, **repo-compliant = record-always / display-gated** reading.

### 4.3 Quality score (0–3, per product; re-score server-side)

From approved `quality_score`, applied to **manifest `name` after cleaning** + `image_url`:

- **+1** `image_url` is a **real supplier-hosted http(s) image** (and, for display, supplier-owned + rights + `RESOLVED` + not AI/generic; **Egypt Glass Hub range-page source doesn't earn the product-evidence part**).
- **+1** `name` contains letters (Latin or Arabic) and **≥4 chars**.
- **+1** `name` is **descriptive: ≥8 chars and multiword, or Arabic**.
- **Incoming `quality_score` is not trusted**; server re-scores; **re-score after name-cleaning**; `isSyntheticProductName`/`isSyntheticSupplierName`/`isGenuineSupplier`; **El Fath 41** flagged; score doesn't override review gate.

### 4.4 Name cleaning (without inventing)

`normalizeName`, `decodeEntities`, whitespace/RTL strip; **no marketing-noise fabrication**; **don't invent English from Arabic**; **Arabic shown as-is only if it passes scoring**; weak names → hold + human review; `hasSafePublicDirectoryFields`; `isSyntheticProductName`. (`firecrawl-pipeline.ts`, `public-directory-profile.ts`, `listing-arabic.ts`.) **41 El Fath** + **Egypt Glass Hub** cases flow here. **Re-score after cleaning** (§3).

### 4.5 Price basis

`pricingMode FIXED|RFQ|HYBRID` + `pricingMode RFQ` when no observed price; `requestForQuote`; **manifest has no price field** → `priceBasis UNKNOWN` unless separately confirmed; **no invented prices** (`publicMarketReference` null; `publish-internal-batch` blocks commercial words; `prohibitedCommercialTerms`). Display gated per §4.2.

---

## 5. Supplier ingestion pipeline + audit trail + review gate

**Designed contract; nothing imported in this run; no crawler.** Apply to the **1,706-product manifest** + **326-supplier registry** when supplied. Reuse existing `lib/catalog/*`, `lib/directory/ingest-batch.ts`, `app/api/v2/catalog`, `app/api/v2/admin/catalog-reviews`, `app/api/v2/supplier/stock`, `app/api/v2/supplier/onboarding`, `appendAuditEntry`, `EvidenceRecord`. Schema changes (if any, later) **additive + marked**; **none in Part A**.

### 5.1 Ingestion contract — **exactly** these fields

**Product manifest item** (1,706):
```
supplier: string            // supplier display name; resolved to supplier via registry/name+website; not vendor-disclosed pre-execution
supplier_site: string(url)  // supplier site; repo Supplier.website; ownership check base; not necessarily emitted to buyer
registry_category: string   // registry-category label → §1.3 tree mapping; unmapped→quarantine; NOT ProductCategory
name: string                // cleaned (§4.4); Arabic allowed if scoring passes; no invention
source_url: string(url)     // product source page; repo product.sourceKey + EvidenceRecord.sourceUrl; sourceKind checked (§5.3)
image_url: string(url)      // real supplier-hosted http(s) image; repo images[] + isSupplierOwnedProductMedia; rights gate; no empty
quality_score: integer 0-3  // incoming hint; server RE-SCORES after cleaning; not trusted for publication
```
**Supplier registry item** (326):
```
name: string
registry_category: string   // registry category; maps into tree §1.3; not ProductCategory
website: string(url)        // Supplier.website; match key with name; ownership; not public-vendor-disclosure pre-execution
```
**No extra fields invented.** Missing optional → not fabricated. `price`/`stock` not in contract; not added. **Not imported here.**

### 5.2 Pipeline stages (reuse existing; bounded; idempotent; human review before publication)

1. **Receive** (file drop / authorized API; **not** crawler in this run); zod-validate **exactly** §5.1; reject malformed; record raw snapshot + `rawEvidenceHash` (`catalogEvidenceHash`); `validateCatalogProvenance`.
2. **Resolve supplier.** Match registry `name`+`website` / manifest `supplier`+`supplier_site` → `Supplier`; **never auto-verify**; new supplier `status PENDING/isVerified=false`; **tax ID** required for real onboarding (repo); **no buyer-facing until verified ACTIVE**; synthetic-name rejection. (326 registry ≠ transacting suppliers; `SupplierResearchCandidate` research vs `Supplier`.)
3. **Map category.** `registry_category` → tree `key`/`sub` (§1.3); store registry label; **unmapped→quarantine**; `maps_from_registry`-empty department not registry-filled; `ProductCategory`(5) for DB only.
4. **Clean name + re-score.** §4.4 then §4.3; `quality_score` recomputed; **`quality_score` re-run after cleaning**; weak names flagged; **not shown if score<… per rotation; score<2 only if nothing better; nothing invented**.
5. **Validate source + image.** `sourceKind PRODUCT_PAGE` vs `RANGE_PAGE` (§5.3); `image_url` http(s) + supplier-owned + rights; `isSupplierOwnedProductMedia`; `SCRAPED_SUPPLIER_MEDIA_ENABLED`; **no empty card**; no AI/generic substitute.
6. **Idempotent upsert.** stable key `catalogDedupeKey(tenant,supplier,sku/sourceUrl)` / `sourceHash(sourceUrl,name)`; re-run **never duplicates**, **never auto-promotes**; update `RESOLVED`-safe fields; keep reviewed state; re-running never flips `ACTIVE`; (`firecrawl-import` pattern; `P2002`).
7. **Evidence.** `EvidenceRecord` `PENDING`, `entityName PRODUCT`, `sourceUrl===product.sourceKey`, `sourceReference`, `rawEvidenceHash`, `extractedFact`, `provenanceClass`; `status→RESOLVED|REJECTED` only by review (§5.4); `appendAuditEntry`.
8. **Review gate** (§5.4). 
9. **Publish** = `Product.status ACTIVE` + `EvidenceRecord RESOLVED` + verified ACTIVE supplier + genuine + approved photo + cleaned name + mapped tree → eligible; **`evaluateCatalogTransaction`** re-checked server-side at **display**, **RFQ**, **order**; recheck image per request.

### 5.3 Known data faults (recorded; from inputs; not fixed by inventing)

- **Egypt Glass Hub — `source_url` points at range pages, not single products.** `sourceKind=RANGE_PAGE`. **Not** valid per-product source evidence; product-level `source_url` required, or **hold**; quality/evidence for that product not auto-granted; `RESOLVED` `EvidenceRecord` (`sourceUrl===sourceKey`) can't be satisfied from a range page alone; flagged + audit; reviewer decision; not shown as single product. No crawler added to fetch product pages in this run.
- **El Fath — 41 `name`s are Arabic site titles too weak to show as-is.** `nameCleaned`/`nameLang=ar`; scoring points 2/3 re-evaluated; weak-name flag; human review; **not renamed by invention**; Arabic shown as-is only if scoring + `hasSafePublicDirectoryFields` + policy pass; **re-score after cleaning**; re-run rotation.
- **Incoming `quality_score` not trusted;** server re-score. **No import in this run.**

### 5.4 Review + audit trail (reuse; note repo gap)

- **Submission** = `PENDING` evidence + `INACTIVE` product + `appendAuditEntry`; **not buyer-visible**.
- **Admin review** `app/api/v2/admin/catalog-reviews` `APPROVE|REJECT`, note 10–1000, verified supplier, evidence match, image-owned; `RESOLVED|REJECTED`; **`appendAuditEntry('PRODUCT','STATUS_CHANGED', before/after + reviewDecision + reviewNote + evidenceId + sourceUrl)` in same `$transaction`**; supplier verification separate; `DirectoryCandidate.reviewStatus`/`DirectoryProfile.publicationStatus` analog for directory; `SupplierAudit`; `Document`. 
- **Audit = `appendAuditEntry`** append-only tamper-proof sha256 chain; `NetworkTransactionEvent`; no secrets/PII in handover; **not** claiming Part B built it.
- **Gap (from architecture review):** `app/api/v2/supplier/onboarding` creates `ACTIVE`+`isVerified`+`SUPPLIER_SYNC`+`ACTIVE` products **without** evidence/image/review; design says **route new ingestion through `app/api/v2/catalog` + `app/api/v2/admin/catalog-reviews`**; **no change in Part A**; flag for Part B/Mozi. `app/api/v2/catalog/import` crawler **not used**.

---

## 6. RFQ-versus-cart decision at click time

Reuse `evaluateCatalogTransaction`, `hasResolvedProductEvidence`, `isGenuineSupplier`, `isSyntheticProductName`, `app/api/v2/rfq`, `app/api/v2/quotes/*`, `app/api/v2/orders`, `app/api/v2/quotes/accept`, `lib/procurement/*-basket`, `request-list`, `app/(app)/workspace/marketplace/basket`. **No stub; server re-checks; anonymity.** Decision (click on a card):

```
click product
 ├─ productDisplayed? (§4 all checks) ──no→ not rendered
 ├─ choose quantity (int>0; default reorder suggestion if from replenishment §7; never auto-submit)
 ├─ ALWAYS available: ADD TO SOURCING LIST  (no eligibility needed; opaque id + qty only; never auto-orders; becomes controlled requirement; §4.2 disclosure)
 │     public directory item → list → hotel creates requirement; catalogReferenceId NOT auto-RFQ (CATALOG_TRANSACTION_BLOCKED today)
 │     eligible product → list → can later POST /api/v2/rfq
 └─ REQUEST QUOTES (RFQ)  ──only if evaluateCatalogTransaction(...).eligible server-side──
       not eligible → button withheld/`CATALOG_TRANSACTION_BLOCKED` + reasons; fall back to sourcing list; nothing invented
       eligible → POST /api/v2/rfq  (HOTEL, order:create, requireFinancialAccess, x-idempotency-key, productId+quantity, active hotel; SEALED_RFQ; RfqSupplierAccess; response window; appendAuditEntry+appendNetworkTransactionEvent; anonymous; matching; quotes; then app/api/v2/quotes/accept → order; NOT auto-ordered)
```

**Rule:** *"Add to sourcing list"* = reversible draft, never checkout; *"Request quotes (RFQ)"* = sealed multi-supplier request, **only** when server says eligible; **RFQ ≠ order**; order **only** from accepted verified quote; payment/approval gates unchanged (§7). `Cart/CartItem` not required. Pricing-mode `RFQ` items still go to RFQ (no price needed). Public supplier-neutral catalogue item ≠ binding RFQ. (Part A design; not built.)

---

## 7. Wiring into RFQ, approvals, orders, replenishment

- **Catalogue → RFQ:** stable `productId`; eligible product `POST /api/v2/rfq`; public `catalogReferenceId` → sourcing list → controlled requirement → later RFQ only after supplier-confirmed published product; `ContractRateBaseline`; `app/api/v2/rfq/match`; `app/api/v2/marketplace/compare` anonymous research (not RFQ); `app/(app)/workspace/marketplace` deep links `?product=`/`?catalogReference=`.
- **Catalogue → sourcing list/cart:** `lib/procurement/catalog-reference-basket` / `request-list` / `app/(app)/workspace/marketplace/basket`; minimal data; server re-reads; then RFQ; `Cart/CartItem` optional later, additive.
- **RFQ → quotes → order:** `app/api/v2/rfq`, `app/api/v2/quotes`, `app/api/v2/quotes/accept`, `app/api/v2/orders` (`POST` closed; `PATCH` actions), `app/api/v2/orders/[orderId]`; sealed; `costBreakdown`; `RESOLVED` re-check; `ProcurementApprovalPolicy`.
- **Approvals:** `OrderApproval`, `app/api/v2/admin/procurement-approval-policies`, `evaluateV2Authority`, `lib/auth/authority-matrix`, `app/api/v2/orders` `APPROVED`, `approvalPolicySnapshot`, dual-auth/admin override rules per `AGENTS.md` G3/G10; **no order status change without Authority Matrix**; audit `beforeState`+`afterState`.
- **Payment guarantee:** `AGENTS.md` G10 + `app/api/v2/orders/guarantee`; no `CONFIRMED/IN_TRANSIT/DELIVERED` without `paymentGuaranteed`; unchanged.
- **Orders:** `Order`/`OrderItem`, `app/(app)/orders`, `app/(app)/po-journey`, `app/api/v2/po-journey`, `app/api/v2/orders`, GRN; unchanged.
- **Replenishment / planning:** `lib/procurement/par-levels` `buildParLevelSuggestions`, `app/api/v2/procurement/par-levels`, `app/api/v2/mobile/reorder`; `Product.reorderPoint/reorderQty/avgDailyUsage`, `InventorySnapshot`, `ConsumptionForecast`, `ProductSeasonality`, `lib/inventory/stock-guard`, `lib/inventory/seasonality`, `lib/ai/pricing-advisor`; **`href=/workspace/marketplace?product=<id>`** → catalogue → **RFQ**/**sourcing list**; new tree keys make suggestions department-aware **without reordering**; `ScheduledOrder/Item` schema-only today; **`evaluateCatalogTransaction` should be re-applied** before turning a suggestion into RFQ (gap noted; not built). `Replenishment` not given new invented quantities.
- **Audit throughout:** every mutation `appendAuditEntry` + `appendNetworkTransactionEvent`; tenant/RBAC/financial-access; nothing in Part A changes this.

---

## 8. Conflicts & resolutions (no silent choices)

1. **Tree source:** original brief "14-level/not-in-worktree/placeholder" **superseded** by approved **13-department** `docs/marketplace/inputs/category-tree.json`. **Do not reorder.**
2. **Manifest size/source:** "~4,000"/"1,438" **superseded** by **1,706 + 326**; **not in worktree; not imported**; exact-field contract (§5.1).
3. **Card content vs disclosure:** brief "photo + source URL + supplier + price basis" vs repo no-disclosure + anonymous + first-party image + `requestForQuote`. **Design = record-always / display-gated**; **decision needed from Mozi**. Part B phrase supports "source URL **recorded**".
4. **Real photo vs no-image rule:** brief "no empty cards / no AI/generic" vs repo category/family art (`listingImage`, `AREA_TILES`, `publicMarketplace image=null`, `Image pending review`) + scraped-off. **Design = no empty product cards by filtering; no art substitute for product photo; rights gate**; **decision needed**. (Family art for *navigation* is a separate, existing thing; not a product photo.)
5. **Theme:** repo `AGENTS.md` dark-mode glass vs brief **no blue/no indigo, Light Atelier**; existing `lib/marketplace/categories.ts` has `indigo`. **Not changed in Part A**; Part B must honor brief for any new UI and not introduce indigo. (Not resolving existing app theme here.)
6. **Routing/ORM/`AGENTS.md` drift** (`app/(app)` vs `(dashboard)`, `api/v2` vs `api/v1`, two app routers, Prisma+Drizzle, missing named docs): **follow actual code + current repo `AGENTS.md` + Next 16 `node_modules/next/dist/docs/`**; no new routes in Part A.
7. **Two catalogue surfaces:** public supplier-neutral `DirectoryProfile` vs app `Product`. **Part B target surface is a decision**; design keeps both; not merged in Part A.
8. **Review-gate inconsistency:** `app/api/v2/supplier/onboarding` bypass; **not changed in Part A**; flag.
9. **Nothing else changes.** No crawler, no manifest import, no deploy, no new dependency, no schema applied, no Part B.

---

## 9. Implementation steps in order (each with risk) — **for Part B later; NOT started**

Part A only. Sequence preserves "Part B only after Part A written" + repo tests-first + additive marked schema + read `AGENTS.md` + Next 16 docs + `lib/auth/*` (named `docs/*` absent). **No deploy. No crawler. No import. No new dependency.**

1. **Confirm Part B scope + disclosure/image/rights decisions with Mozi** (surface; tree already approved; no taxonomy change). *Risk:* wrong surface; disclosure conflict; image rights; shipping Part B before decision. **(Currently gating.)**
2. **Tree loader (pure) + tests first.** `loadCategoryTree` on `docs/marketplace/inputs/category-tree.json`; assert `display_order 1..13`, no reorder, `held_back`, registry normalize/mapping, `maps_from_registry:[]`, fail-closed. *Risk:* taxonomy regression; registry label mismatch; `ProductCategory` collision. (No schema change.)
3. **Quality scoring + name-cleaning + tests.** server `scoreProduct`, cleaning, **re-score after cleaning**, synthetic guards, `isSupplierOwnedProductMedia`. *Risk:* trusting incoming score; renaming invention; Arabic; synthetic. **Egypt Glass Hub** + **El Fath 41** fixtures. (No import.)
4. **Display-eligibility + rotation + tests.** pure `selectRotation(categoryKey, seed, scored[])`, score-3→2→(<2 if nothing better), deterministic, filled non-mixed, no-empty, no-full-catalogue, pagination, see-all, filters, sidebar, search, department order. *Risk:* nondeterminism; empty dept; mixing; ordering changes. (No schema change.)
5. **Card contract + rendering (if surface chosen).** real photo, first-party proxy, no empty, price basis, provenance recorded, disclosure gating, no indigo, Light Atelier; honest empty. *Risk:* disclosure conflict; image rights; `listingImage` substitution; `ProductVisual` "Image pending review". (No route changes in Part A; Part B would.)
6. **Ingestion contract + review integration (no import).** zod exactly §5.1; resolve supplier; map tree; idempotent; evidence; `app/api/v2/catalog` + `app/api/v2/admin/catalog-reviews`; `appendAuditEntry`. *Risk:* `app/api/v2/supplier/onboarding` bypass; `category as any`; `sourceKey`; no trust score. **No manifest import.**
7. **RFQ-vs-cart at click + wiring.** precomputed `eligible`, sourcing list, `POST /api/v2/rfq`, accepted-quote→order, approvals, payment gate, replenishment link; unchanged security; tests. *Risk:* bypassing `evaluateCatalogTransaction`; disclosure; idempotency; order-from-quote-only; approval/payment; `app/api/v2/orders` POST must stay closed. **Not built.**
8. **Additive schema (marked) only if needed.** tree key/sub, registry_category, quality_score, name-cleaning, per-image provenance, `source_url`; migration; no destructive change; not applied in Part A. *Risk:* prod migration; colliding with 5-enum; `Drizzle` second schema; no deploy.
9. **Replenishment linkage.** tree-aware, re-apply eligibility, `ScheduledOrder` (schema-only) later, no invented quantities. *Risk:* unsafe auto-requisition; unevidenced products. 
10. **Part C (stop & report):** vitest + `tsc` + `next build` exact counts; small `mc:` commits; table; no crawler/manifest/deploy; decisions for Mozi. **Not started** (Part B not started; this Part-A-only run stops at Part A).

---

## 10. Decisions needed from Mozi (carried forward)

- **Part B target surface** (public supplier-neutral `DirectoryProfile` vs app `Product`; or both) and **Part B gate** (the scope note says Part B waits on a decision not made yet).
- **Card disclosure:** show **source URL**? show **supplier name**? show **price basis**/price? Current repo = record-always / display-gated + `requestForQuote`. (Part A records both readings.)
- **Image rights:** basis for using real supplier photos; `HV_SCRAPED_SUPPLIER_MEDIA`; first-party proxy; no empty; no AI/generic; what happens to crawled images without confirmed rights. (Tree note re `electronics-appliances` ICO Trade.)
- **Supplier ingestion rights:** who may submit; reviewed; verified; no crawler in this run; **1,706 manifest + 326 registry** rights; **Egypt Glass Hub range-page** handling; **41 El Fath** name cleaning + review. (Part C in original brief lists taxonomy/image-rights/supplier-ingestion-rights.)
- **Known-fault policy** for Egypt Glass Hub + El Fath; **`app/api/v2/supplier/onboarding` bypass**; **`app/api/v2/catalog/import` crawler** (not used); **`ScheduledOrder*`**; **theme** (repo dark-glass vs brief Light Atelier no-indigo); **which taxonomy** is authoritative (approved tree is; repo ad-hoc layers are not).
- **Taxonomy is decided:** approved 13-dept file; **no reorder**; held-back not shown until filled. (Listed for completeness; not an open question.)

---

## 11. Evidence index (Part A outputs + key code; verified-now unless noted)

- **This run outputs:** `docs/marketplace/architecture-review.md`, `docs/marketplace/design-plan.md`; input `docs/marketplace/inputs/category-tree.json`.
- **Catalogue:** `app/(marketing)/marketplace/page.tsx`, `app/(marketing)/marketplace/[id]/page.tsx`, `components/marketing/marketplace-directory.tsx`, `components/marketing/marketplace-selection-action.tsx`, `app/(app)/workspace/marketplace/page.tsx`, `components/v2/procurement-console.tsx`, `app/(app)/workspace/marketplace/basket/page.tsx`, `components/procurement/requirement-basket.tsx`, `app/api/v2/marketplace/route.ts`, `app/api/v2/marketplace/compare/route.ts`, `app/api/v2/catalog/*`, `app/api/v2/catalog/products/[productId]/images/[imageIndex]/route.ts`, `app/api/v2/directory/route.ts`, `app/api/v2/search/route.ts`.
- **Taxonomy:** `lib/marketplace/categories.ts`, `lib/marketplace/category-mapper.ts`, `lib/directory/operating-category.ts`, `lib/directory/listing-visual.ts`, `lib/directory/listing-arabic.ts`, `lib/directory/public-directory-profile.ts`, `lib/directory/public-marketplace.ts`, `lib/registry/supplier-registry.ts`, `lib/registry/registry-*`, `lib/catalog/firecrawl-import.ts`, `lib/catalog/real-supplier-catalog.ts`, `app/api/v2/catalog/coverage/route.ts`.
- **Product/supplier:** `prisma/schema.prisma` (`Product`, `ProductCategory`, `ProductStatus`, `ProductSource`, `PricingMode`, `Supplier`, `SupplierStock`, `DirectoryProfile`, `DirectoryCandidate`, `DirectorySource`, `SupplierResearchCandidate`, `Cart`, `CartItem`, `ScheduledOrder`, `ScheduledOrderItem`, `InventorySnapshot`, `ConsumptionForecast`, `ProductSeasonality`), `db/schema.ts`, `drizzle.config.json`.
- **RFQ→orders→approvals:** `app/api/v2/rfq/route.ts`, `app/api/v2/rfq/match/route.ts`, `app/api/v2/quotes/*`, `app/api/v2/quotes/accept/route.ts`, `app/api/v2/orders/*`, `lib/catalog/transaction-eligibility.ts`, `lib/catalog/resolved-product-evidence.ts`, `lib/catalog/synthetic-supplier.ts`, `lib/procurement/anonymous-commercial-disclosure.ts`, `lib/procurement/catalog-reference-basket.ts`, `lib/procurement/request-list.ts`, `lib/auth/rbac.ts`, `lib/auth/authority-matrix.ts`, `lib/auth/v2-authority.ts`, `lib/auth/financial-access.ts`, `lib/v2-auth.ts`, `app/api/v2/orders/guarantee`, `app/api/v2/admin/procurement-approval-policies`.
- **Onboarding/ingestion/review/audit:** `app/api/v2/onboarding/route.ts`, `app/api/v2/supplier/onboarding/route.ts`, `app/api/v2/supplier/stock/route.ts`, `app/api/v2/supplier/price-feed`, `app/(app)/onboarding`, `app/(app)/suppliers`, `app/(app)/suppliers/stock`, `app/api/v2/catalog/route.ts` POST, `app/api/v2/admin/catalog-reviews/route.ts`, `app/api/v2/admin/directory/*`, `app/api/v2/admin/supplier-register`, `lib/admin/override-tools`, `lib/onboarding`, `lib/catalog/firecrawl-pipeline.ts`, `lib/catalog/firecrawl-import.ts`, `lib/catalog/provenance.ts`, `lib/catalog/owned-product-media.ts`, `lib/catalog/buyer-safe-media.ts`, `lib/catalog/scraped-media-gate.ts`, `lib/catalog/public-product-images.ts`, `lib/directory/ingest-batch.ts`, `lib/directory/publish-internal-batch.ts`, `lib/directory/catalog-normalization.ts`, `app/api/v2/catalog/import/route.ts`, `app/api/v2/evidence`, `app/api/v2/audit`, `lib/audit/tamper-proof.ts`, `lib/procurement/network-transaction-ledger.ts`, `lib/verify-supplier.ts`, `lib/tax-id.ts`.
- **Replenishment:** `lib/procurement/par-levels.ts`, `app/api/v2/procurement/par-levels/route.ts`, `app/api/v2/mobile/reorder/route.ts`, `lib/inventory/*`, `lib/ai/pricing-advisor.ts`, `app/(app)/orders`, `app/(app)/po-journey`.
- **Inherited context (not re-proven):** `AGENTS.md` (G1–G11, guardrails, "14-level", original wording), task brief (Parts A/B/C, safety, inputs incl. 13-tree, 1,706/326, Egypt Glass Hub, El Fath 41), `CONTEXT.md`. *Unknowns listed in `architecture-review.md` §9.10.* **Nothing here reports Part B/C built; no crawler/import/deploy; no production claim.**

---

## 12. Part B slice 1 handover — local-only catalogue preview (implemented)

**Source revision:** `ac0d66d55ad8c2b9818b65144e64dc153bb60b18` on `marketplace/catalog`
(this worktree only). Nothing pushed, published or deployed.

**Changed scope (all local):**
- Pure modules: `lib/marketplace-local/category-tree.ts`, `seed.ts`, `rotation.ts`,
  `buyer-catalogue.ts`, `photo-data.ts` (server-only; no client import).
- Preview renderer: `components/marketplace-local/catalogue.tsx` +
  `catalogue.module.css` (Light Atelier: paper/ink/brass, no indigo or blue).
- Development-only route: `app/(marketing)/marketplace/local-preview/page.tsx`
  (`force-dynamic`, `robots: noindex`, `notFound()` when `NODE_ENV !== "development"`).
- Local seed builder: `scripts/build-marketplace-local-seed.ts`; generated data in
  `data/marketplace-local/` (seed, quarantine, 148 copied pending-rights JPEGs, README).
- Tests: `tests/marketplace-local/*.spec.ts(x)`, `vitest.marketplace-local.config.ts`.
- Removed indigo/sky/cyan styling from `lib/marketplace/categories.ts`; added the
  new local modules to the `tsconfig.json` include list.

**Verification evidence (this run):**
- `npx vitest run --config vitest.marketplace-local.config.ts` — **4 files / 20 tests passed**.
- `npx tsc --noEmit --pretty false` — clean.
- `npx eslint lib/marketplace-local components/marketplace-local
  'app/(marketing)/marketplace/local-preview/page.tsx'
  scripts/build-marketplace-local-seed.ts tests/marketplace-local` — clean.
- Dev smoke (`next dev -p 3102`, dummy local Clerk keys) on
  `/marketplace/local-preview?seed=smoke-1` — HTTP 200; 7 filled departments,
  21 cards, 21 embedded real local photos, 21 `Request for quote` labels; no error.
- Seed build — 200 named/supplied rows read; **148 listed**, **52 quarantined**
  (51 blank registry category, 1 missing local photo). Listed breakdown:
  beverages 21, food-dry-goods 15, housekeeping-cleaning 27, fresh-chilled-frozen 19,
  linen-textiles 36, paper-disposables 27, room-supplies-amenities 3. Only the 148
  listed images were copied (7.9 MB); no network fetch.

**Assumptions / unresolved risks (owner confirmation needed):**
1. **Mapping bridge:** the manifest carries registry codes (`FOOD_BEVERAGE_BEVERAGES`),
   while `category-mapping.json` carries human labels (`BEVERAGES`). The bridge used
   is `REGISTRY_CATEGORY_META[code].label` from `lib/registry/supplier-registry.ts`,
   then `maps_from_registry` in the supplied mapping file. No keyword guessing; an
   unknown/blank code is quarantined. If Mozi requires an explicit code→tree table,
   supply it and rerun the builder — do not hand-edit the generated seed.
2. **Photo rights:** all 148 images are `PENDING_RIGHTS`, stored outside `public/`
   and embedded only by the dev route. They must not be published until rights
   are cleared.
3. **Unfilled taxonomy:** `electronics-appliances` has `maps_from_registry: []`
   and stays hidden; the three `held_back_until_filled` departments remain hidden.
   No product/sub-branch was invented to fill them.
4. Commercial fields (price, supplier, source URL, stock) are deliberately absent
   from the local seed and buyer payload; existing marketplace surfaces were not
   changed or reused.

**Exact next action:** owner confirms (a) the registry-label mapping bridge and
(b) photo rights. Only then plan a publishable surface. Do not push this branch,
do not add the photos to `public/`, and do not deploy.
