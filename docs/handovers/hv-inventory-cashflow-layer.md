# HV Inventory & Cashflow Optimization Layer — Optimized Engineering Spec

- **Document:** `docs/handovers/hv-inventory-cashflow-layer.md`
- **Status:** SPEC (shadow-mode planning doc; no production writes authorized)
- **Date:** 2026-11-21
- **Basis:** verified against `prisma/schema.prisma` and `lib/` at `389f1d3d` (today, verified at session start). Facts are marked **V** (verified) or **S** (spec-owned).
- **Guardrails:** AGENTS.md G1–G11, G14 (fintech/risk layer), G15 (AI assistant). ADR-0002 ("Solver (`planning:propose`) — recommend-only").
- **Optimization thesis (user):** cost reduction on inventory management + cashflow — class-weighted allocation, DOH/stockout targets, smart-fix autonomy + factoring.

---

## 0. Scope (in/out, verified)

**In scope (V):** the AI Inventory & Cashflow Optimization Layer —
(A) Grid Auction Symmetric Optimization (hotel department → supplier/product decision engine), and
(B) Payment-Guarantee / Factoring / Smart-Fix Cashflow Layer (gates, money-moved discipline, autonomous fixes).

**Out of scope (V):** production code changes; scraping of stock (G5); HV as a money initiator — `lib/fintech/external-only.ts` (HV records operational facts; independent institutions own credit decisions; `rejectNativeFunding()`); booking of fees (owner-authorization gated, `lib/fintech/fee-calculator.ts`).

**Inventory data rule (V, AGENTS.md "Inventory = Supplier Stock — static supplier inventory"):**
- Supplier stock enters the system **only** via static ERP/PMS inventory data. Sync is REST + Webhooks only (G5) — `lib/inventory/sync.ts` (V, lines 37–89): `processInventorySync()` updates `Product.stockQuantity`, `Product.unitPrice`, `Product.updatedAt` from `InventorySyncPayload` (source: Opera, SAP, generic REST); it **does not** auto-create products (V, lines 53–60).
- Static supplier stock lives in `SupplierStock` (`quantity`, `status = VERIFIED`, `capturedAt`).
- Today `lib/inventory/` contains only `physical-counts.ts`, `seasonality.ts`, `stock-guard.ts`, `sync.ts` (V) — no auction/class-allocator modules exist yet; the auction modules below are spec-owned (S).

**Money rule (V):** `lib/fintech/factoring-gate.ts:19-20` — "No gate result is a payment itself — it only authorises or refuses a payment instruction." HV never holds cash (product-capability #17, business-model-refinement §2).

---

## 1. Verified ground truth (spec inputs; V = verified, S = spec-owned)

| Fact | Source |
|---|---|
| `Product`: `sku` (unique), `name`, `category ProductCategory` (V), `supplierId String` (required, V), `tenantId String` (V), `currency String @default("EGP")` (V), `stockQuantity Int @default(0)` (V), `minOrderQty Int @default(1)` (V), `leadTimeDays Int @default(1)` (V), `reorderPoint Int @default(10)` (V), `reorderQty Int @default(50)` (V), `avgDailyUsage Float` (V), `shelfLifeDays?` (V), `temperatureReq?` (V), `unitPrice Decimal(12,2)?` (V), `basePrice Decimal(12,2)?` (V), `pricingMode PricingMode @default(FIXED)` (V), `status ProductStatus @default(ACTIVE)` (V), `supplierId` FK Cascade (V) | `prisma/schema.prisma:561-628` |
| `Department`: `(tenantId, code, name)`, `isActive` (V) — order-level assignment via `Order.departmentId` (Restrict FK, V); `User.departmentId` (V, schema 272) | `prisma/schema.prisma:363-380`; `Order.departmentId String?`, FK Restrict (V, schema 765, 786) |
| `Order`: `paymentGuaranteed Boolean @default(false)` (V); `status OrderStatus` (V, 743-757); `Order.departmentId String?` (V, 765); `Order.hotelId String` (V, 750); `Order.total`? — typed as `total Decimal` on `Order` (V, cited from v0; payment guarantee field `paymentGuaranteed` is the money-movement blocker) | `prisma/schema.prisma:743-786` |
| `OrderItem`: `unitPrice, creditPrice, cashPrice, bufferRateBps, supplierConfirmedConversion, total` (V) | `prisma/schema.prisma:963` |
| `Hotel`: `tier HotelTier (CORE/PREMIER/COASTAL)` (V), `riskTier RiskTier (LOW/MEDIUM/HIGH/CRITICAL)` (V), `riskScore` (V), `creditLimit/creditUsed` (V) | `prisma/schema.prisma:177-221, 3307` |
| `RfqRequest`: `buyerId, productId, supplierId?, itemName, requestedQty, targetPrice, responseDeadline`, `status QUEUED` (V) | `prisma/schema.prisma:4128-4178` |
| `SavingsLedger`: `type SavingsType {NEGOTIATED, REALIZED, VERIFIED}` (V, 902-906); `status SavingsStatus {POTENTIAL, EXPECTED, NEGOTIATED, REALIZED, VERIFIED, DISPUTED, REVERSED}` default POTENTIAL (V, 908-916); `baseline, potentialSaving, expectedSaving, negotiatedAmount, realizedAmount, verifiedAmount, evidence Json?, productId, supplierId, category, verifiedAt, verifiedById, disputeReason` (V) | `prisma/schema.prisma:918-959` |
| `InventorySnapshot`: `productId, stockLevel, projectedDays, occupancyRate, consumptionRate, aiSuggestion` (V) | `prisma/schema.prisma:1697-1713` |
| `PhysicalInventoryCount`: `observedQuantity, status PENDING_REVIEW` — "A physical observation, not an inventory adjustment" (V, 1715-1741) | `prisma/schema.prisma:1715-1741` |
| `ReconciliationLineItem`: `receivedQuantity, consumedQuantity, wasteQuantity, varianceQuantity, varianceReason, unitCost, totalValue` (V) | `prisma/schema.prisma:4080-4126` |
| `ToleranceRule`: `category, weightTolBps, countTolBps, priceTolBps, minExpiryDays?` — per-tenant, per-category (V, 5352-5366) | `prisma/schema.prisma:5352` |
| `FactoringRequest`: `status (PENDING→UNDER_REVIEW→APPROVED→REJECTED|DISBURSED→SETTLED|DEFAULTED)`, `disbursedAmount, disbursedAt, convertedToCash, bufferAmount, resolvedCashEquivalent, hotelPaidAt` (V, cited from v0 1300/3297) | `prisma/schema.prisma:1300, 3297` |
| `FunderReadinessCheck`: `verdict {READY_TO_APPLY/NOT_YET/NEEDS_REVIEW}` (V, 2574), `status {CHECKLIST_STARTED→CONSENTED→HANDED_OFF→MEMBER_CONFIRMED_APP→RESULT_RECORDED→CLOSED}` (V, 2583-2585), `resultStatus/resultNote/resultRecordedAt/resultRecordedBy/memberReference/memberConfirmedAt/handedOffAt/verifiedOnboardingAt` (V, 2587-2598) — "never an API-sourced decision" (V, 2591); `route {PURCHASE_FINANCING, SALES_FINANCING}` (V, 2557-2558); `platformRole`, `checklistVersion`, `verdictReasons` (V) | `prisma/schema.prisma:2551-2612`; live read: `app/api/v2/funding/readiness/route.ts:83-113, 133-150, 161-174` (V) |
| ETA Factoring Gate (`lib/eta/validator.ts`, V): `UUID_REQUIRED, UUID_FORMAT, VALID_STATUSES = [ACCEPTED, VALIDATED], SIGNATURE_REQUIRED, AMOUNT_TOLERANCE = 0.01` — "no factoring without passing" | verified |
| Factoring gate (`lib/fintech/factoring-gate.ts`, V): R1–R4 (price viable + ETA UUID bound/ACCEPTED + ACTIVE facility + not already factorized); credit-only → 12% default buffer with supplier confirmation; resolved buffer < 8% blocks; cash-only never factors; ETA UUID + ACTIVE facility required; "No gate result is a payment itself" (lines 19-20); every outcome hash-chain audited | verified |
| Dual-price money model (`lib/fintech/dual-price-engine.ts`, V): CREDIT PRICE (90d @0%) / CASH PRICE (48h from funder) / BUFFER (spread); "The platform negotiates on the CASH price only for the 48h automation, records the spread, and routes the instruction to the licensed funder. HV never lends and never holds cash." | verified |
| DLQ pattern (`lib/queues/dead-letter.ts` + `lib/eta/queue.ts`, V): BullMQ `<source>-dlq`, `moveToDeadLetter(...)`, `SwarmJob` persistence, `jobType: "dlq:<jobName>"`, `removeOnFail: false` | verified |
| SmartFix interfaces (V): `lib/fintech/risk-engine.ts:25-43` — `SmartFixType {DEPOSIT_20, HIGH_RISK_FACTORING, SPLIT_50_50, AUTO_LIMIT_EXTENSION, FACTORING_STANDARD}`, actions `HOLD_ORDER | ROUTE_PARTNER | SPLIT_PAYMENT | EXTEND_LIMIT | APPLY_FACTORING`; `lib/fintech/smart-fix.ts:2-8` — `SmartFix {type: "deposit" | "high_risk_factoring" | "split_payment" | "auto_limit_extension", amount?, newLimit?, terms?}`; both currently stubbed to `rejectNativeFunding()` (V) — "this spec is where the autonomy layer writes" | verified |
| Money-moved discipline (verified product, cited from v0 §5.1): `FactoringRequest.status == DISBURSED && disbursedAt != null` → money moved at `disbursedAt`; `SETTLED && hotelPaidAt != null` → paid to hotel; `MoneyMovedRow` (spec-owned, required) written only at these events, `evidenceRefs` REQUIRED non-empty (`[FunderReadinessRow.id, ETA_UUID, Invoice.id]`) | verified |

**Absent today (verified — greps/reads this session):**
- `FunderReadinessRow` — **0 matches in the repo** (`grep -r FunderReadinessRow` → none outside this spec; `hv-solver-layer.md` R-B1: "verified absent"). Part B defines it as the spec-owned row type (V of the spec).
- `lib/fintech/payment-guarantee-gate.ts` — not present today. The R1–R5 money-decision gate is spec-owned (S); today the same constraints hold via `Order.paymentGuaranteed` (G10 absolute, V) + `lib/fintech/factoring-gate.ts` + the money-moved discipline.
- `lib/fintech/autonomous-fix.ts` — not present today (S; spec-owned).
- `lib/funding/readiness-row-dlq.ts` — not present today (S; spec-owned).
- `lib/inventory/auction-optimizer.ts`, `lib/inventory/class-allocator.ts`, `lib/inventory/rfq-queue.ts`, `lib/inventory/auction-validator.ts`, `lib/fintech/money-moved-recorder.ts` — not present today (S; spec-owned; `lib/inventory/` today has only `physical-counts.ts, seasonality.ts, stock-guard.ts, sync.ts` — V).
- "productSuppliers By InventoryCompany-Machine PK" (user naming) — no `ProductSupplier` model today (0 matches — V); the join row is spec-owned as `InventoryCompanyProductRow` with PK `(tenantId, supplierId, productId)` (S), mirroring the v0 spec §4.1.

---

## 2. Part A — Grid Auction Symmetric Optimization

**Optimization thesis (user):** reduce inventory cost via a symmetric auction that allocates the hotel→supplier product matrix by unit value, with per-cost-class allocation (§2.4), and feed supplier-job-queue (§2.5) — 3 well-chosen RFQs + grid-auction round choice.

### 2.1 The matrix (hotel department × supplier-product row)

```
row = (tenantId, supplierId, productId)                    // "InventoryCompany-Machine PK"
fields (per row, mirrored at auction time):
  productId           → Product.sku / name / currency (EGP) / category (cost class)   (V, 561-628)
  supplierId          → Supplier (the inventory company)                                 (V)
  stockQuantity       → Product.stockQuantity (mirror at auction time)                  (V, 570)
  reorderPoint        → Product.reorderPoint                                             (V, 573)
```

Spec-owned join — `InventoryCompanyProductRow` (composite PK, per user's naming):

```prisma
model InventoryCompanyProductRow {            // S — join row, spec-owned today
  id                  String   @id @default(cuid())
  tenantId            String
  supplierId          String   // "InventoryCompany"
  productId           String   // "Machine"
  @@unique([tenantId, supplierId, productId])
  stockQuantity       Int                   // mirrored Product.stockQuantity at auction time
  reorderPoint        Int                   // mirrored Product.reorderPoint
  /// Quantity reserved by the current grid-auction round (admin can open it for fill).
  capacityCommitment  Int      @default(0)
  auctionRoundNo      Int?
  createdAt/updatedAt DateTime
}
```

`Product.supplierId` is checked on write: the join row must agree with `Product.supplierId`; mismatch → audit error, no mutation (S, §4.1).

### 2.2 Round 1 — grid auction (user's form, formally specified)

Per **hotel/department i** (dimension: `Order.departmentId` + `Department.code/name` — V; demand from `ConsumptionForecast(hotelId, product)` × occupancy normalization × `Hotel.riskTier` — tuning table `GridAuctionDemandWeight`), choose supplier `s*` that maximizes the tuple:

```
score(i, s) = ( c_s + q_s·h_i − p_{s,i} ,  k_s )          // lexicographic max: primary, then tie-break k_s
```

Symbol definitions:

- `c_s` = supplier unit cost = `Product.unitPrice ?? Product.basePrice` (EGP) (V, 590-591). Rows in non-EGP currency or `pricingMode ≠ FIXED` are excluded from round 1 (owner flag: to extend — V, 592).
- `q_s` = `Product.stockQuantity` (V, 570). Eligibility: `q_s ≥ max(Product.minOrderQty, 1)` (V, 571).
- `h_i` = hotel/department urgency weight — default `U(c) = {F_AND_B: 4.0, CONSUMABLES: 2.0, GUEST_SUPPLIES: 1.5, FFE: 1.0, SERVICES: 0.5}` (S, owner-tunable), multiplied by `Hotel.riskTier` factor `{LOW: 0.8, MEDIUM: 1.0, HIGH: 1.5, CRITICAL: 2.0}` (S) and by occupancy normalization (S).
- `p_{s,i}` = expected unit price penalty for hotel i: `max(0, c_s − targetPrice_i)` where `targetPrice_i` = tenant historical average unit price for the same category (owner-set; 0 if unset → `p = 0`).
- `k_s` = tie-break tuple (determinism): `supplierReliability_s` (0–100, from procurement history — default 0 for new suppliers), `−supplierLeadTimeDays_s` (V, 572), `−overdueRate_s` (S), `supplierId` asc (deterministic).

**"Symmetric" reading:** the round optimizes the joint allocation — the demand side picks the supplier per hotel cell, the supply side is constrained by `capacity_s`; the same round-1 decision vector is the auction outcome for both directions (hotel rows choose; supplier rows serve).

Determinism: same inputs → same auction result (audit-logged; round run ID + all inputs recorded — AuctionRoundLog, §5.6).

### 2.3 Capacity + the admin round

```
capacity_s = Product.stockQuantity − Σ capacityCommitment(tenantId, supplierId, productId) + Product.minOrderQty     // S (per-tenant commitment snapshot)
q*(i, s)   = min(q_s, capacity_s)            // fillable quantity
```

**Admin round (user):** any chosen cell where `q_s > capacity_s`, or where `q*(i, s) < Product.reorderPoint` (shortfall — needs fill), is written to the admin queue as `InventoryCompanyProductRow` cells with `capacityCommitment` snapshots. Admin reviews the card (supplier, product, stock, commitment, projected shortfall, RFQ suggestion), edits commitments in the envelope `[Product.reorderPoint − Product.reorderQty, Product.stockQuantity]`, and converts proposals into `RfqRequest`s (§2.5).

### 2.4 Optimization idea — maximize per-cost-class (cost × quantity), not total (user's add)

Round 1 picks the winner per cell by score; a second pass, `classAllocator`, produces per-cell quantities by weighted marginal value:

```
maximize  Σ_c  W_c · Σ_{rows ∈ c}  allocated(row) · unitPrice_row
s.t.      Σ_cells allocated(row) ≤ capacity_s
          Σ_rows  allocated(row) ≤ demand_i            // demand_i = h_i · avgDailyUsage · horizonDays
          0 ≤ allocated(row) ≤ q*(i, s)
```

- `W_c` = class value weight (owner-tunable; default `{F_AND_B: 1.0, CONSUMABLES: 0.9, GUEST_SUPPLIES: 0.8, FFE: 0.7, SERVICES: 0.5}` — S).
- Greedy by marginal unit value: `marginal(row) = W_c · unitPrice_row · utilizationGain`; capacity goes to the highest-value classes first. Net effect: total quantity is constant-ish, but distribution across classes optimizes margin-relevant volume — expensive-class volume is never traded for cheap-class volume (S, optimizer semantics).
- Output: per-cell `allocatedQty` + per-class Σ value → `SavingsLedger`-compatible line items (§2.6).

### 2.5 Supplier-job-queue: 3 well-chosen RFQs; grid-auction round choice (user's add)

```
supplierJobQueue(tenantId, roundNo, limit = 3):
  score_rfq(r) = demandWeight(hotel_i, category_c) · (targetPrice_i − c_s)    // expected uplift
               + stalenessBonus · 0.1           // older RFQs get priority (avoid dead air)
               + categoryUrgency(c) · 0.1        // F&B / Convenience-class leads first
  → create RfqRequest(buyerId, productId, supplierId = auction winner, targetPrice, responseDeadline)
```

- **Well-chosen:** top-3 by `score_rfq`, unique per `(supplierId, productId)` (no duplicate asks per round).
- **Grid-auction round choice:** the round where `W_c · (unitPrice_s − targetPrice_i)` is largest — the per-unit uplift gap between auction score and tenant target price — is the round that matters; each cycle: `roundNo++` → run round 1 → `classAllocator` → `supplierJobQueue`. On `responseDeadline` close, read `ProcurementQuote[]`; replace the supplier if the new quote is better (re-auction, next round); on match → emit `Order` via the cart/order path (G3 — Authority Matrix governs all order mutations — V, AGENTS.md; `Order.departmentId` Restrict FK — V, schema 765/786).
- Tunables (S): `RFQS_PER_ROUND = 3`, `ROUND_CADENCE_DAYS = 7`, `STALENESS_WEIGHT = 0.1`, `CATEGORY_URGENCY = {F_AND_B: 2.0, CONSUMABLES: 1.5, GUEST_SUPPLIES: 1.0, FFE: 0.5, SERVICES: 0.25}`.

### 2.6 Shadow evidence (Part F)

Every auction round: `AuctionRoundLog` JSON (inputs incl. all rows, chosen cells, allocation, per-class values; `inputsDigest = sha256(row set)`; `verifiedAt`) → `SavingsLedger` entries + `AuditLog` hash chain. Outputs labelled `INFERENCE` (ADR G15) until verification.

---

## 3. Part B — Payment-Guarantee Gate / Factoring Gate / FunderReadinessRow

### 3.1 Money-moved discipline (verified product)

- **Money-moved (verified, V):** `FactoringRequest.status == DISBURSED && disbursedAt != null` → `disbursedAmount` moved at `disbursedAt`; `SETTLED && hotelPaidAt != null` → paid to hotel. `convertedToCash` / `resolvedCashEquivalent` mark converted amounts.
- **MoneyMovedRow (spec — required for the "evidence for money" rule):**

```prisma
model MoneyMovedRow {                // S — spec-owned
  id                        String  @id
  tenantId                  String               // G1: tenant-scoped
  factoringRequestId        String  @unique
  factoringRequestStatus    String               // snapshot: DISBURSED|SETTLED
  movedAt                   DateTime
  amountEgp                 Decimal
  method                    String               // CASH | DEPOSIT | SPLIT
  evidenceRefs              Json                 // [FunderReadinessRow.id, ETA_UUID, Invoice.id] — REQUIRED non-empty
  auditHashLink             String?
  createdAt/updatedAt
}
```

Rule: **`MoneyMovedRow` never created without `evidenceRefs` populated and a preceding Payment-Guarantee Gate + Factoring Gate pass** (§3.2). **Never move money on claims without evidence** (user): the chain is FunderReadinessCheck → FunderReadinessRow (§3.4) → MoneyMovedRow → FactoringRequest + `released` decision (audited — `lib/fintech/factoring-gate.ts`).

### 3.2 Payment-Guarantee Gate (R1–R5, the money-decision gate)

Before any money decision touches an order:

```
R1: Order.paymentGuaranteed == true            // ABSOLUTE (verified G10: no CONFIRMED without it) — V, 757
R2: ETA Factoring Gate passes                  // lib/eta/validator.ts (V): ETA_UUID_REQUIRED, format,
                                               //   VALID_STATUSES=[ACCEPTED, VALIDATED], SIGNATURE_REQUIRED,
                                               //   AMOUNT_TOLERANCE = 0.01 EGP
R3: FunderReadinessRow: verdict == READY_TO_APPLY
R4: FunderReadinessRow.status ∈ {HANDED_OFF, MEMBER_CONFIRMED_APP, RESULT_RECORDED, CLOSED}
R5: FactoringGate (lib/fintech/factoring-gate.ts, V): R1 (buffer ≥ 8% when both prices given),
                                               //   R2 (credit-only → supplierConfirmedConversion required),
                                               //   R4 (ACTIVE facility)
```

Money-moved gate = R1 ∧ R2 ∧ R3 ∧ R4 ∧ R5. Every check result is audit-chained (`AuditLog`); every `FactoringRequest` write is dual-checked. **"No gate result is a payment itself — it only authorises or refuses a payment instruction"** (`lib/fintech/factoring-gate.ts:19-20`).

### 3.3 Live readiness read (user: "read live status")

- **Verified route:** `GET /api/v2/funding/readiness` (`app/api/v2/funding/readiness/route.ts:129-175`, V) returns per-member `checks[]` — `status` (CHECKLIST_STARTED→…→CLOSED), `verdict`, `handedOffAt`, `memberConfirmedAt`, `resultStatus`, `resultNote`, `verifiedOnboardingAt`, `evidenceClass: "MEMBER_REPORTED"` — plus `credential`, `contact`, `funderNamed: false`, `decisionBoundary`. The optimizer reads this **live** before any money decision (owner note in spec: replaceable by direct `FunderReadinessCheck` query when wired — S; today the route is the verified read path).
- **Verified queries:** `prisma.funderReadinessCheck` (V, schema 2551-2612) — tenant-scoped (G1), own-record reads (`app/api/v2/funding/readiness/route.ts:68-81`), verified-onboarding counts (116-125).

### 3.4 FunderReadinessRow — "write what it needs today; dead-letter deadline for the future" (user)

**Verified today (absence):** `FunderReadinessRow` is **not present** in the codebase (grep: 0 matches — V; `hv-solver-layer.md` R-B1: "verified absent"). Gates today consume `FunderReadinessCheck` (verified route + schema). The row below is spec-owned (S) — the planning-era bridge type.

**Written "today"** (spec — from `FunderReadinessCheck`, 1:1 with `checkId`):

```prisma
model FunderReadinessRow {                    // S — spec-owned until migration
  id                        String   @id @default(cuid())
  tenantId                  String                    // G1
  checkId                   String   @unique          // FK FunderReadinessCheck
  userId                    String
  platformRole              PlatformRole
  route                     String                    // PURCHASE_FINANCING | SALES_FINANCING
  verdict                   String                    // READY_TO_APPLY|NOT_YET|NEEDS_REVIEW
  status                    String                    // CHECKLIST_STARTED..CLOSED (V statuses)
  evidenceClass             String                    // MEMBER_REPORTED | STAFF_RECORDED | FACTORING_RELEASED | HOST_RELEASED
  evidenceRefs              Json                      // [checkId, invoiceId?, factoringRequestId?…] — required on money events (§3.1)
  errorCode                 String?                   // e.g. ETA_UUID_MISSING, GATE_BLOCKED
  manualResolutionDeadlineAt DateTime?                // = now + ROW_MANUAL_WINDOW_DAYS (default 7)
  deadLetterAt              DateTime?
  dlqFlag                   Boolean  @default(false)  // admin resets on manual re-open
  createdAt/updatedAt
}
```

**Dead-letter semantics ("dead-letter deadline for the future") — spec (S):**
- DLQ eligibility evaluated on read, per tenant:
  `deadlinePassed(row) && !row.dlqFlag && row.status ∉ {HANDED_OFF, MEMBER_CONFIRMED_APP, RESULT_RECORDED, CLOSED} && row.evidenceClass == "MEMBER_REPORTED"` — i.e. **a row sitting at `NOT_YET`/`NEEDS_REVIEW`/`CHECKLIST_STARTED` with no funder-side resolution for the full window** moves:

```
FunderReadinessRow   --(moveToDeadLetter-style)--> FunderReadinessRowDlq
                     { tenantId, checkId, verdict, status, failedReason, failedAt, dlqAt }
                     + SwarmJob { jobType: "dlq:funder_readiness_row", status: FAILED }
```

  (mirrors `lib/queues/dead-letter.ts`, V).
- Set `deadLetterAt`; new `FunderReadinessRow` with the same `checkId` and `dlqFlag = false` created on manual re-open; admin audit-logged (S).
- **Future hardening (spec, S):** if `evidenceClass == "FACTORING_RELEASED"` (from `lib/fintech/factoring-gate.ts`) past deadline with no live `MoneyMovedRow` — escalate instead of DLQ (manual resolution: review money-moved rows).

---

## 4. Part C — Smart Fix Autonomy (user's 4 triggers, verified shapes)

**Spec-owned runner:** `SmartFixRun` (per v0 §6): `id, tenantId, orderId (FK), fixType, triggerRef, hotelRiskTier, gateResults Json, action, approvalRequired, status (PROPOSED|APPLIED|BLOCKED|ESCALATED|REJECTED), payload Json, auditLogIds Json` — mirrors verified `SmartFix` interface (`lib/fintech/risk-engine.ts:25-43`; `lib/fintech/smart-fix.ts:2-8`; currently stubbed to `rejectNativeFunding()` — "this spec is where the autonomy layer writes", V).

| Trigger (user) | Condition | Fix | Action | Guards |
|---|---|---|---|---|
| **Deposit** | `Order.total ≥ DEPOSIT_MIN_EGP` (default 5,000) AND (`Order.paymentGuaranteed == false`) | `DEPOSIT_20` | `HOLD_ORDER` — `DepositFixPayload{depositAmount = 0.2·total, depositPercentage: 0.2, gateway: existing-verified, releaseCondition: "DEPOSIT_RECEIVED", paymobOrderId?, paymentLink?}` | Applied before `CONFIRMED` (Part B R1 feeds "proceed"); rate-limit 1/order; idempotency (SmartFixRun unique `(orderId, fixType)`); `AppliedAt` on `Order`; `AuditLog`. |
| **High-Risk Factoring** | Factoring gate **blocks** on `orderValue ≥ HIGH_RISK_MIN_EGP` (default 50,000) — no supplier cash price, or buffer < 8% | `HIGH_RISK_FACTORING` | `ROUTE_PARTNER` — `HighRiskFactoringPayload{partnerTier: HIGH_RISK, eligiblePartners[], adjustedDiscountRate, advanceRate, explanation}` (verified payload shape) | HV does **not** factor itself (external-only, V); routes to high-tier pool; repeat block (≥2) → `ESCALATED` alert + `SmartFixRun.status = ESCALATED`. |
| **Split Payment** | Factoring viable but `riskTier ∈ {HIGH, CRITICAL}` and `orderValue ≥ SPLIT_MIN_EGP` (default 10,000) | `SPLIT_50_50` (verified `SPLIT_PAYMENT`) | Split order: `deliveryAmount/creditAmount`, `creditTermsDays ≤ 90`, `factoringEligibleForCreditPortion` recorded on `OrderItem` | HV records eligibility only; credit leg lands on `OrderItem.creditPrice`; audit-logged. |
| **Auto Limit Extension** | `Hotel.riskTier == CRITICAL` AND `Order.total > CreditLine.limit − CreditLine.used` AND >30d overdue `CreditTransaction` | `AUTO_LIMIT_EXTENSION` (verified) | `EXTEND_LIMIT` — `AutoLimitExtensionPayload{currentLimit, extensionAmount (default 50% of deficit), newLimit, reason, requiresApproval: true}` | **External route** (HV cannot extend, V); on AUTO trigger → `Alert(ESCALATED)` + hold order until human approval; after approval, limit update recorded (`CreditLine.validFrom/validTo`) + audit. |

Guards on every autonomous action (verified patterns): (1) tenant-scoped permission checks — `requirePermission(ctx, …)` on every write (G2); (2) `appendAuditEntry(...)` for every mutation (V — `lib/audit/tamper-proof`, hash-chained); (3) money-related actions (deposits, limit extensions) must pass Part B (R1–R5) before any money logic touches the order; payments go through `lib/payments/` as the verified gateway path; (4) idempotency — `SmartFixRun` unique `(orderId, fixType)`; re-runs idempotent (S).

**Errors cost-reduction bugs create opportunity (user):** every fix writes a `SavingsLedger`-compatible entry (S): type `REALIZED`/`VERIFIED` with `evidence` JSON `{fixType, orderId, baseline, savingsPct}` — errors in fix logic become visible as ledger entries, not silent losses.

---

## 5. Part D — Solver Integration Spec (user's API, per-request form)

Solver-layer contract (per user spec; verified against ADR-0002 — "Solver (`planning:propose`) — recommend-only").

### 5.1 Tool registration (user's signature, per-request form)

```ts
interface SolverToolRegistration {
  name: string;                     // Stable tool id — AddTool/ListReads/ListWrites/GetFunctionIsClosed/SetFunctionIsClosed
  toolType: "READ" | "WRITE";
  path: string;                     // Source path — must be inside lib/ (G8); importable without side effects on load
  executionContext: { tenantId: string; horizonDays?: number; [key: string]: unknown };
  integrationCallback?: () => Promise<void> | void;  // Post-write host hook (syncOrderDrafts after auction commit) — runs under host permissions
  outputParser: (raw: unknown) => ParsedOutput;      // Shape of the tool output — must parse; never `any`
  inputSchema: ZodType<Record<string, unknown>>;     // Declared input schema — must be host-callable (5.4)
}
```

### 5.2 Set introspection (user's naming)

- `Solver.AddTool(...registration): SolverTool`
- `SolverTool.ListReads(): { tool: string; read: string[] }[]` — the **read-set**: every table+key the tool may read (declared at registration; solver in shadow mode must not read outside; auditor compares actual vs declared — ADR G15).
- `Solver.ListWrites(): { tool: string; write: { table; keyFields; kind: "PROPOSED" | "RECORDED" | "COMMITTED"; idempotencyKey? }[] }[]` — the **write-set**: every write, effect type, and idempotency key (all writes keyed/idempotent; `EvidenceRef` chain into `AuditLog` hash).

### 5.3 WIP boundaries — `GetFunctionIsClosed()` / `SetFunctionIsClosed()` (user's naming)

- **Meaning:** when `true`, the tool is *closed* — solver/autonomous execution prohibited (all tools start `closed = true`; "nothing is authorized until owner approval", ADR-0002).
- **Execution:** solver calls are *proposed only* (recommend-only); execution requires the gate path (Part C triggers + friction when `closed`; ADR G15 + user: "never executes money movement").
- **When to set `false`:** only via an approved gate — the functional equivalent is `FunctionIsClosed` per tool, set false when the tool's shadow-mode verifications are green on the layer for its scope (ADR G15 + user).
- Audit: every `SetFunctionIsClosed` transition recorded with actor + reason + gate results (S).

### 5.4 `toolInputSchemaValidator` — emits error on non-host-callability (user)

Contract (spec-owned): at `AddTool` time the validator runs `parse(schema)` on synthetic inputs; it **emits `ToolInputSchemaError`** (class `Error`) when a schema is **not host-callable**:

Non-host-callable definitions (spec — conservative union):
- `ZodEffects` with a `transform`/`preprocess` referencing anything outside the tool's `path` module graph.
- Schema that can parse from `context.run`/external calls (any `refine`/`superRefine` invoking tools).
- Schema with unvalidated passthrough: `z.custom`, dynamic `any` → error unless explicitly allow-listed with a comment.
- Input not a `ZodType` at all (TS interface, plain function) — error (`InputSchemaRequired`).

Plus hard errors (spec): `AddTool` rejects duplicates (`ToolAlreadyRegistered`); rejects writes without `idempotencyKey` on `SmartFixRun`/`AuditLog`-linked writes (`IdempotencyKeyRequired`).

### 5.5 This layer's tool inventory (spec — per-request tool inventory; verified/spec-owned per row)

| # | Tool | Type | Path | ReadSet (selected) | WriteSet (selected) | Closed today |
|---|---|---|---|---|---|---|
| 1 | `gridAuctionRound1` | WRITE | `lib/inventory/auction-optimizer.ts` (S — absent today) | `Product`(tenant,supplier,product), `InventoryCompanyProductRow`(capacityCommitment), `ConsumptionForecast`, `InventorySnapshot.projectedDays`, `Hotel`, `Department` | `InventoryCompanyProductRow.capacityCommitment`, `SavingsLedger` (auction shadow), `AuctionRoundLog` (§5.6) | true |
| 2 | `classAllocator` | WRITE | `lib/inventory/class-allocator.ts` (S) | (1), `SavingsLedger` | `InventoryCompanyProductRow.capacityCommitment` (delta) | true |
| 3 | `supplierJobQueueTop3` | READ | `lib/inventory/rfq-queue.ts` (S) | `RfqRequest`, `Product`, `SavingsLedger` | — | true |
| 4 | `evaluatePaymentGuaranteeGate` | READ | `lib/fintech/payment-guarantee-gate.ts` (S — absent today; today's equivalent: `Order.paymentGuaranteed` G10 + `lib/fintech/factoring-gate.ts`) | `Order`, `OrderItem`, `Invoice`, `FunderReadinessCheck/Row`, `EtaStatus`, `CreditLine`, `Hotel` | — | true |
| 5 | `evaluateFactoringGate` | WRITE | `lib/fintech/factoring-gate.ts` (V) | `OrderItem`, `Product`, `FactoringCompany`, `FactoringRequest`, `EtaStatus`, `Invoice`, `SavingsLedger` | `FactoringRequest.status=PENDING`, `SmartFixRun` (gate record) | true |
| 6 | `autonomousFixEngine` | WRITE | `lib/fintech/autonomous-fix.ts` (S — absent today) | (4) | `SmartFixRun`, `Deposit`, `CreditLine.usable` snapshot | true |
| 7 | `moneyMovedRecorder` | WRITE | `lib/fintech/money-moved-recorder.ts` (S) | `FactoringRequest`, `FunderReadinessRow` | `MoneyMovedRow`, `AuditLog` | true |
| 8 | `readinessRowDLQMover` | WRITE | `lib/funding/readiness-row-dlq.ts` (S) | `FunderReadinessRow`, `FunderReadinessCheck` | `FunderReadinessRowDlq`, `SwarmJob` | true |
| 9 | `auctionValidator` | WRITE | `lib/inventory/auction-validator.ts` (S) | `InventoryCompanyProductRow` | `AuditLog` (MISMATCH error) | true |

`AuctionRoundLog` (spec — every auction round writes an audit row: `roundNo, cycleStartedAt, chosenCells[], perClassValue{c: value}, inputsDigest(sha256 of row set), verifiedAt`).

---

## 6. Part E — Cost-Reduction Goals (user: per-order, per-stock, per-cashflow)

Optimization thesis: reduce cost on **inventory management** (§6.2) and **cashflow** (§6.3). All targets: SHADOW-mode capture first (ADR G15 — label `INFERENCE` until verified; baselines reviewed 30 days — owner note, S).

### 6.1 Per-order targets (measure with `OrderItem`/`ReconciliationLineItem`/`SavingsLedger`)

| Metric | Target | Source of truth |
|---|---|---|
| **Class-weighted auction allocation vs grand-total** — share of pooled auction uplift (`Σ W_c·Σ allocated·unitPrice_row`) on the top-2 classes (F_AND_B, CONSUMABLES) vs naive grand-total allocation | ≥ 25% of pooled uplift on top-2 classes (S; tunable per class — §2.4) | `AuctionRoundLog`, `SavingsLedger` |
| Supplier price variance (`|unitPrice − targetPrice_i|/targetPrice_i`) | ≤ 5% (target; `ToleranceRule.priceTolBps` default 0 — V) | `Product.unitPrice`, `AuctionRoundLog` |
| Net margin on F_AND_B/CONSUSABLES (`unitPrice − c_s − overhead`) | ≥ 2% / 1% per class (S target; compare vs baseline) | Auction `c_s` (`Product`), `SavingsLedger` |
| Pool conversion from supplier-job-queue (quotes read → matched supplier) | ≥ 80% of queue | `RfqRequest`, `ProcurementQuote` |
| Auction "dead surplus" (committed − filled) | 0 | `InventoryCompanyProductRow.capacityCommitment` vs `Product.stockQuantity` |

### 6.2 Per-stock targets (measure with `InventorySnapshot`/`PhysicalInventoryCount`/`ReconciliationLineItem`)

| Metric | Target | Source |
|---|---|---|
| Days of inventory on hand — `projectedDays ≤ reorderQty/avgDailyUsage + leadTimeDays` | ≤ envelope | `InventorySnapshot.projectedDays` (V, 1697), `Product` (V, 574-572) |
| Stockout events (stock ≤ 0 at order time) | ≤ 0 (floor: 0.2%) | `Order.deliveryDate` (V, 748), `OrderItem` |
| Write-off rate (variance < 0 after review) | ≤ 1% of counted rows | `PhysicalInventoryCount` (V, 1715), `ReconciliationLineItem.wasteQuantity` |
| Last-countedAt (all ACTIVE products) | ≤ 45 days | `Product.lastCountedAt` (V, 576) |
| Forecast accuracy | ≥ 80% | `ConsumptionForecast.forecastAccuracy` (V, 4505) |

### 6.3 Per-cashflow targets (measure with `FactoringRequest`/`MoneyMovedRow`/`SavingsLedger`)

| Metric | Target | Source |
|---|---|---|
| Factoring buffer floor (`buffer ≥ 8%` hard per gate; target ≥ 10%) | ≥ 8% enforced (10% target) | `FactoringRequest` (V), FactoringGate (V) |
| Time-to-first-cash (`disbursedAt − orderConfirmDate ≤ 48h` cash path) | 99% on cash-eligible | `FactoringRequest.disbursedAt` (V, 1301) |
| Factoring fee vs independent-funder baseline (annualized) | ≥ 0.3% of invoice value saved (directional, owner-set) | `FactoringRequest.factoringFee` (S), `SavingsLedger` |
| Money-moved audit gap (`MoneyMovedRow` missing/alerted) | 0 | `MoneyMovedRow` (S), `Alert` |
| Unauthorized money-moved events | 0 | `MoneyMovedRow.evidenceRefs` gate (§3.1) |
| Smart-fix effectiveness: order-level declines vs baseline, +5% automation rate | −2% decline rate with +5% automation rate | `SmartFixRun`, `OrderStatus` |

---

## 7. Part F — Shadow-mode evidence & audit (ADR G15)

- All Part A outputs are `INFERENCE`-labelled with `evidenceRefs` (`AuctionRoundLog` digest + source rows). Auditor verdicts: `VERIFIED | FLAGGED | REJECTED` — recorded as `AuditLog` entries (hash-chained, tamper-proof — verified `lib/audit/tamper-proof` pattern — V).
- Zero unauthorized mutations: every write passes `requirePermission` + tenant scope + `appendAuditEntry` (verified conventions — AGENTS.md G1/G2, `lib/audit/tamper-proof` V).
- Errors → `SavingsLedger` (Part C — fixes become visible data, not silent losses).

## 8. Part G — Risks, rollback, next owner actions

**Verified risks (today):** none introduced — spec stays in shadow mode; money path untouched.
**Owner-resolved risks (S):**
1. Complete `InventoryCompanyProductRow` write-path + capacity logic (target: implement against `Product.supplierId` PK — G8 check: `Product.supplierId` is required and unique-indexed on `Product.sku`/`InventoryCompanyProductRow` join, V, 584/622).
2. Decide `p_{s,i}` target-price source (history average vs contract baseline) — owner note, S.
3. Fill `AuctionRoundLog` + shadow capture on real data (30-day review window; if pre-verification displacement is large, `SetFunctionIsClosed` stays `true` and automation proceeds in audit-only mode).
4. Owner-set constants: class weights W_c, demand weights U(c), tunables (§2), smart-fix minimums (§4).
5. Approve the tool registration list (Part 5.5) and flip `SetFunctionIsClosed(false)` per tool after verifications.

**Expected uplift priority (top-down):** per-order margin ≥ 2% (Part 6.1 — class-weighted allocation) → per-order auction dead surplus → 0 (Part 6.1, §2.3) → per-stock write-offs ≤ 1% (Part 6.2) → per-cashflow buffer floor 10% + time-to-first-cash ≤ 48h + factoring fee baseline saving.

---

*This spec is **not** production code and does not change any runtime behavior. It is a specification document for the HotelsVendors AI Inventory & Cashflow Optimization Layer, intended to be implemented, shadow-verified, and audited (ADR G15) before any autonomous money movement (Smart Fix Autonomy).*
