# Solver Layer Batch 2 — Research Decision Dossier

**Role:** Researcher (read-only). **Date:** 2026-11-21. **Branch:** `staging/5-code-stack-onboarding-coverage-operating-category`, HEAD `389f1d3d`, dirty tree preserved (no reset/clean/stash/checkout).

**Authority order used:** Home `AGENTS.md` guardrails G1–G11 expressly "override any conflicting instructions" (`/Users/Moatazi/AGENTS.md:409`); repo-root `AGENTS.md:21-24` disclosure ban; approved DNA (`docs/handovers/hv-dna-layer.md`); spec of record (`docs/handovers/hv-solver-layer.md`); ADR-0002 is **Proposed only** (`docs/adr/0002-procurement-decision-plane.md:3`).

**Confidence legend:** VERIFIED = direct repo evidence. ASSUMED = defensible synthesis, not stated in repo. UNRESOLVED = no repo evidence; owner/Integration Lead input required.

---

## 1. Category mapping (6 DNA → 5 `ProductCategory`)

**Finding.** The authoritative six-category list exists only in `company/overview.md:39`: "F&B, Housekeeping, Engineering, Stewarding, Front Office (Cards & Lockers), FF&E / OS&E". The DNA spec does **not** contain this list (zero matches for Housekeeping / Stewarding / Front Office / OS&E in `docs/handovers/hv-dna-layer.md`); the solver spec cites `company/overview.md:39` for it at `docs/handovers/hv-solver-layer.md:27`. The data-model enum has exactly 5 values at `prisma/schema.prisma:3195-3201` (`F_AND_B`, `CONSUMABLES`, `GUEST_SUPPLIES`, `FFE`, `SERVICES`). The only in-repo mapping from operating categories to the enum is `docs/dry-run-catalog-import-20261107.md:67-97` (source → 8 approved hotel categories → 5 enum values) and the scraper label mapper at `lib/catalog/firecrawl-import.ts:28-36`. Note a live conflict: ADR-0002 uses the 5 enum values as its L1 categories (`docs/adr/0002-procurement-decision-plane.md:35`), while the solver spec keys the matrix/dimension store on 6 DNA categories (`docs/handovers/hv-solver-layer.md:27,132`).

**Defensible many-to-one mapping:**

| DNA category | Target enum | Evidence | Confidence |
|---|---|---|---|
| F&B | `F_AND_B` | `docs/dry-run-catalog-import-20261107.md:69-81`; `prisma/schema.prisma:3196` | VERIFIED |
| Housekeeping | `CONSUMABLES` (cleaning, paper, packaging) | `docs/dry-run-catalog-import-20261107.md:91-94` | PARTIAL — linens/amenities map to `GUEST_SUPPLIES` at :82-83; ceramics/glassware/carpets to `CONSUMABLES` at :84-87 |
| Engineering | `SERVICES` | `docs/dry-run-catalog-import-20261107.md:88-90` (building_materials, logistics, electronics) | ASSUMED — proxy categories, not an explicit "Engineering → SERVICES" statement |
| Stewarding | — | no repo mapping | UNRESOLVED — must NOT be asserted |
| Front Office (Cards & Lockers) | — | no repo mapping | UNRESOLVED — must NOT be asserted |
| FF&E / OS&E | `FFE` for FF&E only; OS&E unresolved | `docs/dry-run-catalog-import-20261107.md:95-96` | PARTIAL — OS&E has no mapping |

**Recommendation.** Keep the 6 DNA categories as the matrix/dimension key (`docs/handovers/hv-solver-layer.md:27,132`). Store a separate `productCategory` value in the matrix only for the VERIFIED mapping (F&B) and explicitly mark the rest `UNMAPPED` until R1/R2. Do not invent Stewarding, Front Office or OS&E enum assignments. Escalate the ADR-0002 `:35` (5-enum L1) vs solver `:27` (6-DNA key) conflict to the owner.

---

## 2. `"cloud=R.java"`

**Finding.** The literal string appears **only** in the solver spec, in three places that all declare it unresolved: `docs/handovers/hv-solver-layer.md:178` ("clarify 'cloud=R.java' with Integration Lead (template identifier assumption)"), `:208` (risk R-B10, "unresolved template identifier", status `A (unverified)`), `:282` (R2 decision point). No definition exists in docs, debates, handovers, migrations, scripts, code or config. The separate "R-class" term (`docs/handovers/hv-optimization-cost-reduction-3-stages.md:26,32,48,55,65`; `docs/handovers/hv-solver-layer.md:70-72`) refers to cloud compute cells (`STACK_CELLS=12`), **not** to `R.java`; do not conflate them.

**Confidence:** UNRESOLVED (absence is VERIFIED; meaning is UNRESOLVED).

**Recommendation.** Log verbatim, without interpretation: `R-B10 / R2 — "cloud=R.java": UNRESOLVED — no repo definition (only hv-solver-layer.md:178,208,282). Do not infer or encode a value; Integration Lead to supply canonical meaning before B2 matrix schema is frozen.` Keep the literal untranslated in the risk register with status `A (unverified)` per `:208`. No code/config constant, no guessed mapping.

---

## 3. Spec conflict — matrix fields vs supplier-neutral DNA

**Finding (conflict).** `docs/handovers/hv-solver-layer.md:17-23` (§0) requires every solver artifact (explicitly including publisher matrix sheets) to contain **no** `Supplier.name / legalName / taxId` (`:19`), to reference suppliers only by stable anonymous `(tenantId, supplierId)` keys (`:20`), to contain no hotel identity (`:21`), and never to emit vendor-bound fields like `Invoice.etaUuid` (`:22`). Batch 2 step 2 contradicts this: it asks for `Supplier.legalName / name + verified Supplier.taxId` (`:119`) and an `ETA-tax-id` column pairing `Invoice.etaUuid + Supplier.taxId` (`:123`).

**Governing rule.** §0 governs; Batch 2 step 2 is non-compliant draft text. Evidence: guardrails override conflicting instructions (`/Users/Moatazi/AGENTS.md:409`); G1 tenant-from-session (`/Users/Moatazi/AGENTS.md:425`); G4 ETA bridge invisible and Integration-Lead-owned (`/Users/Moatazi/AGENTS.md:443-449`); buyer-facing flows must not disclose vendor identity, private commercial data, source URLs, stock or binding offers (`/Users/Moatazi/hotels-vendors-new/AGENTS.md:21-24`); HV is not a lender/funder and never shows supplier cash price (`company/overview.md:7,32,34-35`); zero supplier-identity exposure before the disclosure gate (`docs/handovers/hv-dna-layer.md:15`); factoring needs only ETA **status** `ACCEPTED`/`VALIDATED` and the solver never initiates settlement (`docs/adr/0002-procurement-decision-plane.md:77-79`); executable code enforces the ban (`lib/procurement/supplier-neutral-invariant.ts:12-23,50-55`). ADR-0002 is Proposed, but its constraints agree with §0.

**Exact compliant matrix column set (ASSUMED synthesis of the above; internally generated only):**

`tenantId` · `supplierKey` (anonymous supplier cuid, never `name`/`legalName`/`taxId`) · `productId` · `productSku` · `dnaCategory` (6-value taxonomy) · `productCategory` (5-value enum or `UNMAPPED`) · `capacity` (internal-only) · `cost` (internal-only) · `rowHash` (SHA-256) · `offerSerial` (new, unique per `(tenantId, category, product)`). If a factoring signal is needed: `etaCleared` boolean/status only, sourced from the invisible ETA gate — **never** `etaUuid` or a tax id.

**Prohibited columns:** `supplierName`, `supplierLegalName`, `supplierTaxId`, `etaUuid`, `etaTaxId`, `sourceUrl`, `hotelName`, `hotelTaxId`. Every emitted row must pass `assertSupplierNeutral` (`lib/procurement/supplier-neutral-invariant.ts:50-55`); no capacity/cost/identity may reach a buyer-facing surface before the disclosure gate.

**Confidence:** conflict and governing rules VERIFIED; exact column set ASSUMED; whether capacity/cost may appear in any emitted sheet is product-rule territory (treat as internal-only).

**Recommendation.** Amend Batch 2 step 2 in the build ticket (not by editing the spec here): delete `legalName/name/taxId` and the `ETA-tax-id` column; adopt the column set above; route any ETA information through `lib/eta/` as status only per G4.

---

## 4. API version and path

**Finding.** `app/api/v1/` **does not exist** (directory listing: only `app/api/health/` and `app/api/v2/`; independently confirmed at `HANDOVER.md:957` — "app/api/v1/ has 0 route files, app/api/v2/ has 105"). No source `middleware.ts` exists (only a `.next/server/middleware` build artifact), despite G2 expecting it (`/Users/Moatazi/AGENTS.md:433`). `next.config.ts:51-71` defines CORS headers for `/api/v1/:path*` but **no rewrite** from v1 to v2; `vercel.json:15-16` likewise only mentions v1. Auth is therefore route-local `getActor()` from Clerk (`lib/v2-auth.ts:7-8,25-38`), not edge middleware. ADR-0002 mandates `app/api/v1/planning/` with Zod/RBAC/tenant scoping (`docs/adr/0002-procurement-decision-plane.md:104-105`) but is Proposed (`:3`). The solver spec proposes `app/api/v2/inventory/publishers/[slug]/items` (`docs/handovers/hv-solver-layer.md:126,272`) and itself flags a G9 exemption need (`:126,205,207,250`); `HANDOVER.md:12` repeats the v2 next action. Reconstruction guidance says "no api/v2/ extension" (`docs/reconstruction-report-v2-dual-model.md:115`).

**Confidence:** existence/path facts VERIFIED; recommended path ASSUMED (judgment).

**Recommendation.** G9 is BLOCKING (`/Users/Moatazi/AGENTS.md:490-494`), so build `POST /api/v1/inventory/publishers/[slug]/items` at `app/api/v1/inventory/publishers/[slug]/items/route.ts`. If the owner classifies the endpoint as a planning artifact under ADR-0002, use `app/api/v1/planning/inventory/publishers/[slug]/items/route.ts` instead. **No G9 exemption is needed with a v1 path.** If the team insists on the spec's v2 path, an explicit owner-signed G9 exemption (R5 / R-B7) must be recorded **before** build. In either case: `getActor()`, tenant from `actor.tenantId` (G1), Zod, `requirePermission`, hash-chained audit.

---

## 5. Schema reality (what B2 actually needs)

**Finding.** Present in `prisma/schema.prisma`: `PublisherLogKey` at `:5990-6004` (unique `keyHash`/`rowHash`, advisory-lock helper in `lib/procurement/solver/log-keys.ts:75-90`) and `FunderReadinessRow` at `:6009-6032`, with back-refs at `:124-125`; migration `prisma/migrations/20261121000000_solver_b1/migration.sql:6-24,51`. **Absent (zero matches in `prisma/schema.prisma`):** `PublisherItem`, `OfferSerial`, `Product.offerSerial` (full field list `:563-630` has no offer-serial), `DimensionCategory`, `DimensionConfig`, `DumpLedger`. The only other mentions are stubs/comments: `lib/procurement/budgetary/version.ts:16-17` (name strings), `lib/procurement/solver/facts.ts:7` (DumpLedger comment), `lib/procurement/solver/publisher-log-key.ts:8-18` (TS constant, not schema).

**Confidence:** VERIFIED.

**Recommendation.** Batch 2 requires one migration adding `PublisherItem` (tenant FK, `rowHash` unique, anonymous supplier key, `offerSerial` unique per `(tenantId, category, productKey)`) or a `Product.offerSerial` unique column. `DimensionCategory`, `DimensionConfig`, `DumpLedger` are Batch 3 (`docs/handovers/hv-solver-layer.md:131-136,275`) — do not add them in B2.

---

## 6. RBAC + tenant conventions to copy

**Finding.** Canonical helpers: `requirePermission(ctx, code)` at `lib/auth/rbac.ts:80-88` (backed by `hasPermission` `:23-74`; `PermissionDeniedError` `:12-17`); `tenantWhereClause` at `lib/tenant/scope.ts:21-32` (always injects authenticated `tenantId`, `:28-31`); `requireTenant` `:37-44`; `enforceTenantOwnership` `:75-84`. Permission codes for product writes are seeded at `prisma/seed.ts:47-50` (`product:create`, `product:read`, `product:update`, `product:delete`). Real usage: `lib/catalog/firecrawl-import.ts:54-56` gates a product write with `"product:create"` before any query; `app/api/v2/catalog/coverage/route.ts:11` uses `"product:read"`; `app/api/v2/rfq/match/products/route.ts:8-16` shows the `getActor` → `requirePermission` → tenant-filtered query pattern. Advisory-lock + idempotency + audit pattern: `app/api/v2/inventory/counts/route.ts:38-49` (`pg_advisory_xact_lock` :39, `tenantId: actor.tenantId` :40,45, `appendAuditEntry` :48). **Counter-example not to copy:** the inventory count write/review routes use role allow-lists instead of `requirePermission` (`app/api/v2/inventory/counts/route.ts:7,12`; `app/api/v2/inventory/counts/[countId]/review/route.ts:6,15`) — a G2 gap. No client-side role state is permitted: `/Users/Moatazi/AGENTS.md:427-433,488`; `HANDOVER.md:957` and `docs/reconstruction-report-v2-dual-model.md:117,220` confirm the client `roleMap`/`Guard` are inert and must never be wired in; `components/app/role-context.tsx` is absent (only historical mentions in docs/skills).

**Confidence:** VERIFIED.

**Recommendation.** Copy exactly: `getActor()` → `requirePermission({userId, tenantId, platformRole}, "product:create")` → Zod parse → `$transaction` + `pg_advisory_xact_lock` → `tenantId: actor.tenantId` on every query → `appendAuditEntry`. Do not copy the role-list-only inventory routes and do not introduce any client role/tenant state.

---

## 7. Existing publisher / inventory routes — reuse vs new

**Finding.** `app/api/v2/inventory/**` contains only `counts/route.ts` (GET/POST) and `counts/[countId]/review/route.ts` (PATCH) — physical-count observation/review, explicitly "never alters stock" (`counts/[countId]/review/route.ts:8-11`). There is **no** publishers route anywhere in the repo (repo-wide grep: only the solver spec's proposed path). Reusable:
- `lib/procurement/solver/log-keys.ts:63-95` — real B1 idempotent publisher log key with advisory lock and P2002 backstop.
- `app/api/v2/inventory/counts/route.ts:38-49` — advisory lock + tenant scoping + hash-chained audit pattern.
- `scripts/publish-internal-directory-batch.mjs:11-38` — stable hashing, supplier-neutral public-record scrubber and hash-chained audit; it publishes `DirectoryProfile` records, **not** `PublisherItem`.
- `scripts/catalog/publish-production-catalog.ts:21-36`, `scripts/catalog/load-operating-catalog.ts:20-62`, `scripts/revert-catalog-import-batch.mjs:10` — internal catalog fixture publishers; not solver items.

Stale/non-code: `lib/procurement/solver/publisher-log-key.ts:8-18` (TS constant stub), `lib/procurement/solver/facts.ts:7` (comment).

Must be built new: `PublisherItem` model + unique `offerSerial`, the publisher-items route, matrix emitter/serializer, Zod schema, `requirePermission` + tenant scoping + audit, and anonymity regression assertions.

**Confidence:** VERIFIED.

---

## Owner decisions still required

1. **R1/R2 category set.** Confirm mappings for Stewarding, Front Office (Cards & Lockers), the OS&E portion of FF&E/OS&E, and the full-department Housekeeping/Engineering assignments; and resolve ADR-0002 `:35` (5-enum L1) vs solver spec `:27` (6-DNA key). No repo evidence supports these.
2. **R2 `"cloud=R.java"`.** Integration Lead to supply the canonical meaning; currently UNRESOLVED (§2).
3. **G9 path.** Owner to confirm the v1 route path (recommended) or sign an explicit exemption if the spec's v2 path is retained (R5/R-B7).
4. **ADR-0002 authority.** ADR is Proposed (`:3`); owner to decide whether its `planning:propose` / `planning:supervise` permission codes (`:49-52`) and `app/api/v1/planning/` prefix are authoritative for B2, or whether the existing seeded `product:create` code governs.
