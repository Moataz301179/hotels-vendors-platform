# HV AI Procurement + Budgetary Management Layer — Engineering Spec Handover

**Document:** `docs/handovers/hv-procurement-budgetary-layer.md`
**Status:** SPEC (V2 Product) — Initial Development Team Bootstrapping Build Plan
**Date:** 2026-11-21
**Source revision:** `389f1d3dc7885d2619bf24c03d03c294a5ff2977` (verified — `git rev-parse HEAD`)
**Layer position:** Builds on the approved DNA Layer — Reference: the approved DNA Layer at `docs/handovers/hv-dna-layer.md`; the ROADMAP DNA DNA — the DNA burn-rate statement at `hv-dna-layer.md:30`: *"extract cost-reduction points; build optimization at each layer against DNA DNA at the time"*. This layer extracts cost-reduction points per that statement (see §4).
**Basis:** Verified against `prisma/schema.prisma`, `AGENTS.md`, `docs/handovers/hv-dna-layer.md`, `docs/handovers/hv-inventory-cashflow-layer.md`, `docs/product-capability-integrity-matrix.md`, `docs/handovers/hv-solver-layer.md`, and AGENTS.md System Guardrails G1–G11, G10, G14.

---

## 1. Requirements

### 1.1 Feature List

Every row carries a **V2 Priority** for the V2 Product: `1` = Must, `2` = Should, `3` = Nice-to-have.

| # | Feature | Description | V2 Priority |
|---|---|---|---|
| F1 | **PO Journey State Machine** | `PoJourneyState` enum + transitions: `DRAFT → SUBMITTED → APPROVAL_PENDING → APPROVED → CONFIRMED → IN_TRANSIT → DELIVERED/SETTLED`, with `REJECTED`/`CANCELLED` exits. Every transition writes `PurchaseOrderHistory` (append-only). Model: `PurchaseOrder` (§1.6). | 1 |
| F2 | **PO Authority Matrix + Zee-Gate** | `ZeeGate` in the gate registry (`lib/procurement-budgetary/po/gate-registry.ts`): evaluates a PO approval against `AuthorityRule` rows (role, category, supplierTier, hotelTier, hotelRiskTier, requesterRole, minValue/maxValue — verified `prisma/schema.prisma:1113`). **Fail-closed**: no matching rule + no admin approver → blocked. Consumes `AuthorityRule` per G3. | 1 |
| F3 | **PO Approval Records (Zee-gate etc.)** | `PurchaseOrderApproval`: `gate` (e.g. `ZEE_GATE`, `RFQ_SEAL_GATE`, `FUNDING_GATE`, `SETTLEMENT_GATE`, `RECEIPT_GATE`), `roleApproverId`, `approverName`, `approverRole`, `status (PENDING/APPROVED/REJECTED)`, `text`, `quotedNumbers` (JSON). The gate registry (§2 M2) defines the "etc." gates. Model: `PurchaseOrderApproval` (§1.6). | 1 |
| F4 | **PO Approval UI — Text + Quoted Numbers + Approved-by-Name** | Approval entry UI: free-text approval + quoted numbers (unit, qty, total, gate thresholds) + approver name; admin can sign with dual authorization (G10). Routes under `app/api/v1/po/` + `app/api/v1/po/approvals/` (G9). | 1 |
| F5 | **PO History Tab** | `PurchaseOrderHistory`: append-only per-PO audit trail — `action` (`SUBMITTED/APPROVED/REJECTED/MODIFIED/NOTE_ADDED/CANCELLED`), `text`, `previousState`, `newState`, `approverName`, `quotedAmounts`. UI: per-PO History tab. Model: `PurchaseOrderHistory` (§1.6). | 2 |
| F6 | **SpendRecord Writes per Budget Helper** | `lib/procurement-budgetary/budget/budget-helper.ts` — `writeSpendRecords(po)`: idempotent upsert of `SpendRecord` (existing, `prisma/schema.prisma:1142`) per `(year, month, hotelId, category)` on PO transitions (`DRAFT→SUBMITTED`, `APPROVED`, `CONFIRMED`). Zero-change on re-run (§3 R6). | 1 |
| F7 | **Purchase Options UI — Purchasing / Financing-Sale / Direct** | `app/api/v1/po/:id/options/` + UI comparison table: `Purchasing`, `FinancingSale`, `Direct` per PO (see `PurchaseOptionType`, §1.6). Model: `PurchaseOption`. | 2 |
| F8 | **10% Cost-Reduction Identification** | When option created: if identified, `estimatedCostReductionBps = 1000` (10% of cash price) + `costReductionBasis` text. Applied at approval: `appliedCostReductionBps` + `appliedAt`. | 2 |
| F9 | **Solver-10 Day Waiting Period Between Approvals** | `SolverApprovalWaitPeriod`: after a solver approval on `(supplierId, hotelId)`, the solver may not approve another option on the same pair for `waitDays = 10` days (`status: ACTIVE/EXPIRED/BLOCKED`). Advisory for manual approvals. Model: `SolverApprovalWaitPeriod`. | 3 |
| F10 | **Department Budget Establishment Sheets** | `app/api/v1/department-budget/` + sheets: `DepartmentBudgetEstablishment` — `periodStart`, `periodEnd`, `status (DRAFT/APPROVED/ACTIVE/SUPERSEDED/DROPPED)`, `establishedById`, `version`. Model: `DepartmentBudgetEstablishment`. | 1 |
| F11 | **Department Budget Assignments with Editor** | On establishment approval: `DepartmentBudgetAssignment` rows with `role = "Editor"`, `editorId`, `editorName`, `status (PENDING/ASSIGNED/REVOKED)`, `assignedAt`. Model: `DepartmentBudgetAssignment`. | 2 |
| F12 | **Department Budget with DateTime SQL** | `DepartmentBudget`: `periodStart`/`periodEnd` as SQL `DATETIME` fields (Prisma `DateTime`), `amount Decimal(12,2)`, `currency`, `status`, `parentBudgetId` (inheritance link). Model: `DepartmentBudget`. | 2 |
| F13 | **Department Budget Inheritance (Drop-View Config)** | `DepartmentBudgetInheritance`: `departmentId` (child), `inheritsFromDepartmentId`, `dropViewPolicy (DROP_VIEW / FALLBACK)`, `status (ACTIVE/DROPPED/INACTIVE)`, `effectiveBudgetId` — the drop-view resolution model (§3 R5). Model: `DepartmentBudgetInheritance`. | 3 |
| F14 | **Dimension Store DB + Config** | `DimensionStore` + `DimensionStoreConfig` (§1.6): `topics`, `primaryLookbackHours = 24`, `primaryLookbackDays = 1` (24h + 1d), `fallbackWindowLabel = "< 3 days"`, `fallbackDays = 3`, `retentionDays = 180`. | 2 |
| F15 | **Dimension Categories per Topic** | `DimensionStoreTopicConfig`: per-topic category lists — e.g. `time_spent → [user, department, hotel, sku]`, `price_winner → [sku, category, publisher]`. Model: `DimensionStoreTopicConfig`. | 3 |
| F16 | **Latest-Price-Winner Heat** | `LatestPriceWinnerHeat`: `topic`, `category`, `key` (SKU), `latestPriceWinner`, `priceWinnerSource`, `price`, `heatScore (0–100)`, `measuredAt`, `windowType (PRIMARY_24H_1D / FALLBACK_LT_3D)`. Computed by job J1. Model: `LatestPriceWinnerHeat`. | 2 |
| F17 | **Time-Spent Records — 24h+1d Lookback, "< 3 Days" Otherwise** | `TimeSpentRecord`: `key`, `timeSpentMs`, `timeSpentHours`, `windowType (PRIMARY_24H_1D | FALLBACK_LT_3D)`, `windowStart`, `windowEnd`, `source`, `computedAt`, `validUntil`. PRIMARY = 24h + 1d window; FALLBACK_LT_3D = the "< 3 days" window used when PRIMARY yields no observations. Computed by job J2. Model: `TimeSpentRecord`. | 2 |
| F18 | **Dimension Store Jobs — each job** | J1–J6 (§2 M5): `compute-price-winner-heat` (15 min), `compute-time-spent` (hourly), `ingest-dimension` (5 min), `expire-dimension-records` (daily), `sync-dimension-heats` (6 h), `dimension-metrics-report` (daily). | 1 |
| F19 | **Dimension Store Cost-Reduction** | Retention prune, key dedupe, aggregation of raw observations, scale-to-zero on idle, egress filter — all measured (§4 G1–G3). | 3 |
| F20 | **AI Chat Session DP + Workspace** | `AiChatSession`: `workspaceId` (the workspace scope — Department/Hotel), `title`, `status`, `contextSeeded`. Session history reuses existing `Conversation` + `ChatMessage` (§2 M6). Model: `AiChatSession`. | 2 |

### 1.2 Maintenance Views

Every row carries a **V2 Priority** for the V2 Product.

| # | View | Purpose | Owner | V2 Priority |
|---|---|---|---|---|
| MV1 | **PO Dashboard** (PO List) | List/filter POs by status, department, supplier, hotel, date; per-PO totals (`PurchaseOrder.totalAmount`); links to History tab. | Hotel Buyer / procurement lead | 1 |
| MV2 | **Approval Queue** | Pending approvals across all gates; ranked by amount/gate; quick-approve with text + quoted numbers + approver name; dual-authorization admin sign-off (G10). | Procurement lead / admin | 1 |
| MV3 | **PO History Audit View** | Full per-PO history (`PurchaseOrderHistory`): every action, state transition, quoted amounts, approver names. | Auditor | 2 |
| MV4 | **Department Budget Explorer** | Tree: Department → Establishment → Budget; inheritance chain; drop-view status (`DepartmentBudgetInheritance`); editor assignments (F11). | Department manager | 1 |
| MV5 | **Dimension Store Explorer** | Browse `DimensionRecord` by (store, topic, category, key): values, validity, source, confidence; drill into `LatestPriceWinnerHeat` (F16) and `TimeSpentRecord` (F17). | Intelligence analyst | 2 |
| MV6 | **Spend Summary by Category & Month** | Rollup of `SpendRecord` per (hotel, category, month) vs. `DepartmentBudget.amount`; variance vs. department budget (G2). | Finance | 2 |
| MV7 | **AI Chat Workspace View** | All sessions per workspace: status, message counts, token spend, last activity; `AiChatSession` + `Conversation` counts. | Support / hosting | 2 |
| MV8 | **Purchase Option Comparison** | Per PO: `Purchasing` vs `FinancingSale` vs `Direct` side-by-side (unit/total), `estimatedCostReductionBps` (F8) + applied reductions; solver-10 waiting status (F9). | Buyer | 3 |
| MV9 | **Dimension Heat Dashboard** | `LatestPriceWinnerHeat` + `TimeSpentRecord` trends: heat scores over time, window types used (PRIMARY vs FALLBACK), job health. | Intelligence analyst | 3 |

### 1.3 Target Module

The layer is owned by the **AI Procurement + Budgetary Management Layer** — one new module:

```
lib/procurement-budgetary/
├── po/
│   ├── po-factory.ts          # createPurchaseOrder() — PO root + line items
│   ├── po-journey.ts          # PoJourneyState machine + transitions + history writes
│   ├── po-approvals.ts        # requestApproval() / approve() / reject() — Zee-gate flow
│   └── gate-registry.ts       # GateRegistry + ZeeGate + other gates (etc.)
├── budget/
│   └── budget-helper.ts       # writeSpendRecords(po) — idempotent SpendRecord upserts
├── options/
│   ├── purchase-option-factory.ts  # PURCHASE / FINANCE_SALE / DIRECT creation + comparison
│   ├── cost-reduction.ts           # 10% identification (estimated vs applied)
│   └── solver-wait-period.ts       # SolverApprovalWaitPeriod engine (10-day)
├── department/
│   ├── department-budget-sheet.ts  # Establishment sheets + Editor assignments
│   ├── department-budget-inheritance.ts  # Drop-view resolution (DROP_VIEW/FALLBACK)
│   └── department-budget.ts        # DepartmentBudget + DateTime SQL period logic
├── dimension/
│   ├── dimension-store.ts          # publish(), expire(), prune() — DimensionRecord
│   ├── price-winner-heat.ts        # computePriceWinnerHeat() — LatestPriceWinnerHeat (J1)
│   ├── time-spent.ts               # computeTimeSpent() — TimeSpentRecord (J2)
│   ├── jobs.ts                     # Job definitions J1–J6 (schedules, targets)
│   └── dimension-cost-reduction.ts # F19 actions + metrics
└── chat/
    └── ai-chat-session.ts          # AiChatSession DP — workspace context seeding

app/api/v1/
├── po/                    # PO dashboard, journey, history, submit/approve (MV1, MV3)
├── po/approvals/          # Approval queue + Zee-gate approvals (MV2, F4)
├── po/options/            # Purchase options UI + option comparison (F7, F8, MV8)
├── budget/                # SpendSummary by category/month (MV6)
├── department-budget/     # Establishment sheets, editor assignments, budgets (F10–F13, MV4)
├── dimension/             # Dimension store explorer, heat, time-spent (F14–F19, MV5, MV9)
└── chat/                  # AI chat sessions + workspace (F20, MV7)

lib/filler/                 # The Filler — seed-and-verify filler agent (M1)
```

**Compliance:** all routes under `app/api/v1/` (G9); all queries tenant-scoped via `lib/tenant/scope` (G1); all mutations RBAC-gated with `requirePermission(ctx, …)` (G2); PO mutations pass the Authority Matrix + gates (G3); `AuditLog` entries on PO approvals/rejections, budget overrides (G3); payment-guarantee + ETA gates preserved on any PO→order path (G10, DNA DNA); no new payment/custody behavior (DNA DNA — HV is a data orchestrator, `lib/fintech/external-only.ts`).

### 1.4 Solver Type + List

**Solver Type:** **Hybrid — deterministic constraint/greedy optimizer core + advisory LLM solver.** The core is deterministic (rules, LP-style greedy, window math); the LLM layer is the local swarm LLM (**Ollama** per AGENTS.md — the v3 primary provider) for advisory tasks only (suggestions, rankings, reductions — never autonomous binds without human approval, per the solver-layer discipline: *"recommend-only; no settlement initiation"*).

**Solver List:**

| # | Solver | Type / Role | Scope | V2 Priority |
|---|---|---|---|---|
| S1 | Budget Allocation Solver | Deterministic rule-based allocation (greedy by spend share) | Allocates `DepartmentBudget.amount` to categories per `SpendRecord` history + `AuthorityRule` thresholds | 1 |
| S2 | Cost-Reduction Discovery Solver | Advisory LLM (Ollama) — proposes reductions | `PurchaseOption` (F8): identifies where 10% reduction applies | 2 |
| S3 | Spend Forecast Solver | Deterministic statistical (moving average + seasonality from `ConsumptionForecast`) | Forecasts per (hotel, category, month) vs `DepartmentBudget` | 2 |
| S4 | Purchase-Option Recommendation Solver | Advisory LLM + deterministic ranking | Ranks `PURCHASE / FINANCE_SALE / DIRECT` options per PO | 3 |
| S5 | Solver-10 Waiting Engine | Deterministic cooldown | `SolverApprovalWaitPeriod` (F9): 10-day wait between solver approvals per (supplier, hotel) | 3 |
| S6 | Dimension Publish/Sync Solver | Advisory + deterministic | Publishes `DimensionRecord` (F14), prunes/expires (F19), recomputes heat (F16) | 2 |

### 1.5 Agent Budgets

Budget caps for the layer's agents (measured in F2 of the M6 pass gates; agent token usage tracked via `AiUsage`/job metrics).

| # | Agent | Budget (per period) | Scope | V2 Priority |
|---|---|---|---|---|
| A1 | **Procurement PO Builder Agent** | 5M tokens / 24 h; 2 min per session | `PurchaseOrder` lifecycle (F1) | 1 |
| A2 | **Zee-Gate Approval Agent** | 20 approvals / session; 2M tokens / day | PO approvals (F2–F4) | 1 |
| A3 | **Department Budget Agent** | 1M tokens / day; 5 min / session | DepartmentBudget family (F10–F13, MV4) | 2 |
| A4 | **Cost-Reduction Discovery Agent** (Ollama) | 200 sessions / day | `PurchaseOption` (F8) | 2 |
| A5 | **Solver-10 Waiting Engine** | Real-time (per event) | `SolverApprovalWaitPeriod` (F9) | 3 |
| A6 | **Dimension Ingest Agents** (per job J1–J6) | 10k records / day; 2M tokens / day total | `DimensionRecord` + heat + time-spent (F14–F18) | 2 |
| A7 | **AI Chat Builder Agent** | 500 sessions / day | `AiChatSession` (F20) | 2 |
| A8 | **Spend Summary Report Agent** | Daily report | `SpendRecord` rollups (F6, MV6) | 2 |

### 1.6 New Models — Filler seeds the 17 new models (§2 M1)

| # | Model | Role |
|---|---|---|
| 1 | `PurchaseOrder` | PO root + journey state machine (F1) |
| 2 | `PurchaseOrderLineItem` | Per-line quoted numbers (unit/qty/total) |
| 3 | `PurchaseOrderApproval` | Approval records — gate, approver, text, quotedNumbers (F3, F4) |
| 4 | `PurchaseOrderHistory` | History tab append-only (F5) |
| 5 | `SolverApprovalWaitPeriod` | Solver-10 day waiting period (F9) |
| 6 | `PurchaseOption` | Purchasing/FinancingSale/Direct + cost-reduction fields (F7, F8) |
| 7 | `DepartmentBudgetEstablishment` | Establishment sheets (F10) |
| 8 | `DepartmentBudgetAssignment` | Editor assignments (F11) |
| 9 | `DepartmentBudget` | Department budget, DateTime SQL period (F12) |
| 10 | `DepartmentBudgetInheritance` | Drop-view config model (F13) |
| 11 | `DimensionStore` | Dimension store database (F14) |
| 12 | `DimensionStoreConfig` | Config (topics, 24h+1d, "< 3 days") (F14) |
| 13 | `DimensionStoreTopicConfig` | Per-topic categories list (F15) |
| 14 | `DimensionRecord` | Dimension entries (F14) |
| 15 | `LatestPriceWinnerHeat` | Latest-price-winner heat (F16) |
| 16 | `TimeSpentRecord` | Time-spent records — 24h+1d / "< 3 days" (F17) |
| 17 | `AiChatSession` | AI chat session DP (F20); session history = existing `Conversation` + `ChatMessage` (§2 M6) |

**Complete field lists (the Filler seeds to match — §2 M1):**

```prisma
// ── 1. PurchaseOrder (PO journey state machine — F1) ───────────────────────
enum PoJourneyState {
  DRAFT
  SUBMITTED
  APPROVAL_PENDING
  APPROVED
  CONFIRMED
  IN_TRANSIT
  DELIVERED
  SETTLED
  REJECTED
  CANCELLED
}

model PurchaseOrder {
  id            String          @id @default(cuid())
  tenantId      String                            // G1
  hotelId       String?
  departmentId  String?
  supplierId    String?
  category      ProductCategory?
  journeyState  PoJourneyState  @default(DRAFT)
  totalAmount   Decimal?        @db.Decimal(12,2)
  currency      String          @default("EGP")
  createdById   String
  submittedAt   DateTime?
  approvedAt    DateTime?
  confirmedAt   DateTime?
  cancelledAt   DateTime?
  createdAt     DateTime        @default(now())
  updatedAt     DateTime        @updatedAt()
  deletedAt     DateTime?
  uuid          String?         @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid

  lineItems     PurchaseOrderLineItem[]
  approvals     PurchaseOrderApproval[]
  history       PurchaseOrderHistory[]
  options       PurchaseOption[]
  @@index([tenantId, journeyState])
  @@index([hotelId])
  @@index([departmentId])
}

// ── 2. PurchaseOrderLineItem ────────────────────────────────────────────────
model PurchaseOrderLineItem {
  id             String          @id @default(cuid())
  purchaseOrderId String                           // FK → PurchaseOrder @relation(fields: [purchaseOrderId], references: [id], onDelete: Cascade)
  sku            String?
  productId      String?
  name           String
  category       ProductCategory?
  unitPrice      Decimal         @db.Decimal(12,2)
  qty            Int             @default(1)
  total          Decimal         @db.Decimal(12,2)
  supplierId     String?
  createdAt      DateTime        @default(now())
  deletedAt      DateTime?
  uuid           String?         @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([purchaseOrderId])
}

// ── 3. PurchaseOrderApproval — Zee-gate + etc. gates (F3) ────────────────────
enum PoApprovalStatus { PENDING; APPROVED; REJECTED }

model PurchaseOrderApproval {
  id              String           @id @default(cuid())
  purchaseOrderId String                           // FK → PurchaseOrder (Restrict)
  gate            String                           // e.g. "ZEE_GATE", "RFQ_SEAL_GATE", …
  roleApproverId  String
  approverName    String                           // approved-by-name (F4)
  approverRole    String?
  status          PoApprovalStatus  @default(PENDING)
  text            String?                          // approval UI text (F4)
  quotedNumbers   Json?                            // quoted numbers (F4)
  approvedAt      DateTime?
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt()
  deletedAt       DateTime?
  uuid            String?           @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([purchaseOrderId, gate])
}

// ── 4. PurchaseOrderHistory — History tab (F5) ─────────────────────────────
model PurchaseOrderHistory {
  id              String           @id @default(cuid())
  purchaseOrderId String                           // FK → PurchaseOrder (Cascade)
  action          String                           // SUBMITTED, APPROVED, REJECTED, MODIFIED, NOTE_ADDED, CANCELLED
  text            String?                          // entry text (F4)
  previousState   PoJourneyState?
  newState        PoJourneyState?
  approverName    String?                          // approved-by-name
  quotedAmounts   Json?                            // quoted numbers
  createdAt       DateTime          @default(now())
  deletedAt       DateTime?
  uuid            String?           @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([purchaseOrderId, createdAt])
}

// ── 5. SolverApprovalWaitPeriod — solver-10 day waiting period (F9) ────────
enum SolverWaitStatus { ACTIVE; EXPIRED; BLOCKED }

model SolverApprovalWaitPeriod {
  id              String           @id @default(cuid())
  tenantId        String
  purchaseOrderId String?                          // context PO (optional)
  supplierId      String?
  hotelId         String?
  solverApprovalId String?
  periodStart     DateTime
  periodEnd       DateTime                         // = periodStart + waitDays
  waitDays        Int              @default(10)    // "solver-10"
  status          SolverWaitStatus @default(ACTIVE)
  notes           String?
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt()
  deletedAt       DateTime?
  uuid            String?          @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([tenantId, supplierId, hotelId, status])
}

// ── 6. PurchaseOption — Purchasing/FinancingSale/Direct + 10% reduction (F7–F8)
enum PurchaseOptionType { PURCHASE; FINANCE_SALE; DIRECT }

model PurchaseOption {
  id                         String             @id @default(cuid())
  purchaseOrderId            String                           // FK → PurchaseOrder (Cascade)
  optionType                 PurchaseOptionType
  description                String?
  unitPrice                  Decimal             @db.Decimal(12,2)
  qty                        Int                @default(1)
  total                      Decimal             @db.Decimal(12,2)
  estimatedCostReductionBps  Int                 @default(0)   // 10% = 1000 bps (F8)
  costReductionBasis         String?
  appliedCostReductionBps    Int                 @default(0)   // applied on approval (F8)
  appliedAt                  DateTime?
  isSelected                 Boolean             @default(false)
  createdAt                  DateTime             @default(now())
  updatedAt                  DateTime             @updatedAt()
  deletedAt                  DateTime?
  uuid                       String?             @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([purchaseOrderId, optionType])
}

// ── 7. DepartmentBudgetEstablishment — Establishment sheets (F10) ─────────
enum DepartmentBudgetStatus { DRAFT; APPROVED; ACTIVE; SUPERSEDED; DROPPED }

model DepartmentBudgetEstablishment {
  id                String                      @id @default(cuid())
  tenantId          String
  departmentId      String
  periodStart       DateTime
  periodEnd         DateTime
  status            DepartmentBudgetStatus     @default(DRAFT)
  establishedById   String?
  version           Int                         @default(1)
  description       String?
  createdAt         DateTime                    @default(now())
  updatedAt         DateTime                    @updatedAt()
  deletedAt         DateTime?
  uuid              String?                     @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([tenantId, departmentId, status])
}

// ── 8. DepartmentBudgetAssignment — with Editor (F11) ──────────────────────
enum DepartmentBudgetAssignmentStatus { PENDING; ASSIGNED; REVOKED }

model DepartmentBudgetAssignment {
  id               String                           @id @default(cuid())
  establishmentId  String                                           // FK → DepartmentBudgetEstablishment (Restrict)
  editorId         String?
  editorName       String?
  role             String                            @default("Editor")
  status           DepartmentBudgetAssignmentStatus  @default(ASSIGNED)
  assignedAt       DateTime
  revokedAt        DateTime?
  createdAt        DateTime                          @default(now())
  uuid             String?                          @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([establishmentId])
}

// ── 9. DepartmentBudget — DateTime SQL period (F12) ────────────────────────
model DepartmentBudget {
  id                String                      @id @default(cuid())
  tenantId          String
  establishmentId   String                                           // FK → Establishment (Restrict)
  departmentId      String                                           // FK → Department (Restrict)
  periodStart       DateTime                                          // DateTime SQL (DATETIME)
  periodEnd         DateTime                                          // DateTime SQL (DATETIME)
  amount            Decimal                       @db.Decimal(12,2)
  currency          String                         @default("EGP")
  status            DepartmentBudgetStatus        @default(ACTIVE)
  parentBudgetId    String?                                           // FK self → DepartmentBudget (Restrict) — inheritance link
  createdAt         DateTime                       @default(now())
  updatedAt         DateTime                       @updatedAt()
  deletedAt         DateTime?
  uuid              String?                        @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([tenantId, departmentId, status, periodStart, periodEnd])
}

// ── 10. DepartmentBudgetInheritance — drop-view config model (F13) ─────────
enum DepartmentBudgetDropViewPolicy { DROP_VIEW; FALLBACK }
enum DepartmentBudgetInheritanceStatus { ACTIVE; DROPPED; INACTIVE }

model DepartmentBudgetInheritance {
  id                       String                                  @id @default(cuid())
  departmentId             String                                  // child department (the inheriting one)
  inheritsFromDepartmentId String?                                  // parent department (via DepartmentBudget.parentBudgetId)
  establishmentId          String?                                  // child's own establishment (fallback)
  dropViewPolicy           DepartmentBudgetDropViewPolicy          @default(DROP_VIEW)
  status                   DepartmentBudgetInheritanceStatus       @default(ACTIVE)
  resolvedAt               DateTime?
  effectiveBudgetId        String?                                  // last resolved effective budget
  createdAt                DateTime                                 @default(now())
  updatedAt                DateTime                                 @updatedAt()
  deletedAt                DateTime?
  uuid                     String?                                  @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@unique([departmentId])
}

// ── 11. DimensionStore — Dimension database + Config (F14) ────────────────
enum DimensionStoreStatus { ACTIVE; PAUSED; ARCHIVED }

model DimensionStore {
  id           String                   @id @default(cuid())
  tenantId     String
  name         String
  status       DimensionStoreStatus    @default(ACTIVE)
  createdAt    DateTime                 @default(now())
  updatedAt    DateTime                 @updatedAt()
  deletedAt    DateTime?
  uuid         String?                  @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([tenantId, status])
}

enum DimensionStoreConfigStatus { ACTIVE; UPDATED }

model DimensionStoreConfig {
  id                   String                      @id @default(cuid())
  storeId              String                                      // FK → DimensionStore (Cascade)
  tenantId             String
  topics               Json                                        // dimension topic list
  primaryLookbackHours Int                         @default(24)
  primaryLookbackDays  Int                         @default(1)     // 24h + 1d
  fallbackWindowLabel  String                      @default("< 3 days")
  fallbackDays         Int                         @default(3)
  retentionDays        Int                         @default(180)
  heatWindowDays       Int                         @default(7)
  status               DimensionStoreConfigStatus  @default(ACTIVE)
  createdAt            DateTime                    @default(now())
  updatedAt            DateTime                    @updatedAt()
  deletedAt            DateTime?
  uuid                 String?                     @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([storeId])
}

// ── 13. DimensionStoreTopicConfig — dimension categories list per topic (F15)
model DimensionStoreTopicConfig {
  id         String        @id @default(cuid())
  configId   String                                   // FK → DimensionStoreConfig (Cascade)
  storeId    String                                   // FK → DimensionStore (Cascade)
  tenantId   String
  topic      String
  categories Json                                       // dimension categories list per topic
  createdAt  DateTime          @default(now())
  updatedAt  DateTime          @updatedAt()
  deletedAt  DateTime?
  uuid       String?           @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@unique([storeId, topic])
}

// ── 14. DimensionRecord (F14) ───────────────────────────────────────────────
enum DimensionRecordStatus { ACTIVE; EXPIRED }
enum DimensionWindowType { PRIMARY_24H_1D; FALLBACK_LT_3D }

model DimensionRecord {
  id           String                 @id @default(cuid())
  tenantId     String
  storeId      String                                   // FK → DimensionStore (Cascade)
  topic        String
  category     String
  key          String                                   // dimension key (e.g., SKU, department)
  value        Json                                     // dimension value payload
  windowStart  DateTime?
  windowEnd    DateTime?
  computedAt   DateTime                 @default(now())
  source       String
  validUntil   DateTime?
  status       DimensionRecordStatus   @default(ACTIVE)
  confidence   Float?
  createdAt    DateTime                 @default(now())
  updatedAt    DateTime                 @updatedAt()
  deletedAt    DateTime?
  uuid         String?                  @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([storeId, topic, category, key, computedAt])
}

// ── 15. LatestPriceWinnerHeat — latest-price-winner heat (F16) ────────────
enum DimensionHeatStatus { ACTIVE; STALE }

model LatestPriceWinnerHeat {
  id                   String                  @id @default(cuid())
  tenantId             String
  storeId              String                                      // FK → DimensionStore (Cascade)
  topic                String
  category             String
  key                  String                                      // entity key (SKU / product)
  latestPriceWinner    String?
  priceWinnerSource    String?
  price                Decimal?                 @db.Decimal(12,2)
  heatScore            Int?                                        // 0–100 movement heat
  primaryLookbackHours Int                      @default(24)
  primaryLookbackDays  Int                      @default(1)
  fallbackWindowLabel  String                   @default("< 3 days")
  windowType           DimensionWindowType?
  measuredAt           DateTime                 @default(now())
  status               DimensionHeatStatus     @default(ACTIVE)
  createdAt            DateTime                 @default(now())
  updatedAt            DateTime                 @updatedAt()
  deletedAt            DateTime?
  uuid                 String?                  @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([storeId, topic, category, key, measuredAt])
}

// ── 16. TimeSpentRecord — time-spent: 24h+1d lookback / "< 3 days" otherwise (F17)
enum TimeSpentStatus { ACTIVE; EXPIRED }

model TimeSpentRecord {
  id            String                   @id @default(cuid())
  tenantId      String
  storeId       String                                      // FK → DimensionStore (Cascade)
  key           String                                      // entity key (user/department/hotel/sku)
  timeSpentMs   Decimal?                  @db.Decimal(14,0)
  timeSpentHours Float?
  windowType    DimensionWindowType       @default(PRIMARY_24H_1D)
  windowStart   DateTime
  windowEnd     DateTime
  source        String
  computedAt    DateTime                  @default(now())
  validUntil    DateTime?
  status        TimeSpentStatus           @default(ACTIVE)
  createdAt     DateTime                  @default(now())
  updatedAt     DateTime                  @updatedAt()
  deletedAt     DateTime?
  uuid          String?                   @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([storeId, key, windowType, computedAt])
}

// ── 17. AiChatSession — AI chat DP (F20); session history = existing
//     Conversation + ChatMessage (verified: prisma/schema.prisma:2184, 2202) ──
enum AiChatSessionStatus { ACTIVE; ARCHIVED; DELETED }

model AiChatSession {
  id              String                  @id @default(cuid())
  tenantId        String
  userId          String                                   // FK → User (Cascade)
  workspaceId     String                                   // workspace scope (Department id / Hotel id)
  workspaceName   String?
  title           String?
  status          AiChatSessionStatus     @default(ACTIVE)
  contextSeeded   Boolean                  @default(false)
  createdAt       DateTime                 @default(now())
  updatedAt       DateTime                 @updatedAt()
  deletedAt       DateTime?
  uuid            String?                  @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([userId, tenantId])
  @@index([workspaceId, status])
}
```

---

## 2. Initial Development Team Bootstrapping Build Plan

Total: **M1 (5 d) → M6 (3 d)**. Every migration is additive, tenant-scoped (G1); every mutation RBAC-gated (G2); `AuditLog` on all PO/budget mutations (G3, G10).

### M1 — Database + Migration; Filler seeds the 17 new models (5 days)

| Day | Task | Pass Gates |
|---|---|---|
| D1 | Prisma schema: add the 17 models above to `prisma/schema.prisma` (full field lists in §1.6.2) + new enums (`PoJourneyState`, `PoApprovalStatus`, `SolverWaitStatus`, `PurchaseOptionType`, `DepartmentBudget*`, `DimensionStore*`, `DimensionRecord*`, `DimensionWindowType`, `AiChatSessionStatus`, `TimeSpentStatus`). Add `@index`/`@@unique`/`@@index` for idempotency (§1.6) and G1 scoping. `npx prisma validate` + `npx prisma format --check`. | M1-G1 |
| D2 | Migration file (`prisma/migrations/*_add_procurement_budgetary_models/migration.sql`): `CREATE TABLE` × 17, `CREATE TYPE` enums (PostgreSQL), `CREATE INDEX`/`UNIQUE INDEX` per §1.6. Verified: `prisma migrate diff --to-migrations` produces no drift. | M1-G1 |
| D3 | `lib/filler/filler-agent.ts` — **The Filler**: the seed-and-verify filler agent. Seeds the 17 models: `filler/seed/purchase-order.ts`, `purchase-order-line-item.ts`, `purchase-order-approval.ts`, `purchase-order-history.ts`, `solver-approval-wait-period.ts`, `purchase-option.ts`, `department-budget-establishment.ts`, `department-budget-assignment.ts`, `department-budget.ts`, `department-budget-inheritance.ts`, `dimension-store.ts`, `dimension-store-config.ts`, `dimension-store-topic-config.ts`, `dimension-record.ts`, `latest-price-winner-heat.ts`, `time-spent-record.ts`, `ai-chat-session.ts` — one seed fn per model (§1.6.2 field lists), 1–3 deterministic rows per model, seeded tenant. Idempotency: rerun → 0 new rows (`lib/filler/verify.ts`: hash-verify per model, `@@unique`-key checks). | M1-G2 |
| D4 | Filler semantics (spec): write-once across reruns (advisory-lock on insert + unique-backstop); per-model natural key = (model, tenant, primary key or natural unique) hashed; no production writes for end users; tenant isolation assertions (M1-G2): every row has `tenantId`; cross-tenant read returns 0 (§3 R11). | M1-G2 |
| D5 | Pass gates **M1-G1–M1-G4**: (**M1-G1** = 17 models present with fields matching §1.6.2); (**M1-G2** = Filler seeds hash-verify per model, §1.6.2 field lists); (**M1-G3** = rerun idempotency: second run changes 0 rows); (**M1-G4** = no duplicate filler per (model, tenant, natural key)). | M1-G1–M1-G4 |

### M2 — Builder DP: PO Journey State Machine + Authority Matrix (Zee-gate etc.), Approval UI (text + quoted numbers + approved-by-name), History Tab, SpendRecord Writes per Budget Helper (4 days)

**Deliverables:**

1. **PO journey state machine** — `lib/procurement-budgetary/po/po-journey.ts`: `PoJourneyState` transitions (§1.1 F1); `transition(po, targetState, actor)` — writes `PurchaseOrderHistory` on every transition; enforces pre-conditions per state (e.g., `SUBMITTED` requires `po.totalAmount > 0` and ≥1 line item; `CONFIRMED` requires Zee-gate pass — §2 M2); guarded: `DELETED`/`REJECTED` exits. Model: `PurchaseOrder` (§1.6.2).
2. **PO factory** — `lib/procurement-budgetary/po/po-factory.ts`: `createPurchaseOrder({tenantId, hotelId?, departmentId?, supplierId?, category?, lineItems})` — creates `PurchaseOrder` + `PurchaseOrderLineItem[]` (unit/qty/total — the "quoted numbers" on the PO); emits `PurchaseOrderHistory` `SUBMITTED` entry (§2 M2-4).
3. **Authority matrix + Zee-gate** — `lib/procurement-budgetary/po/gate-registry.ts` + `lib/procurement-budgetary/po/po-approvals.ts`:
   - `GateRegistry`: `registerGate({id, name, evaluate(po, approver) → {gate, pass, approver, quotedNumbers}})` — all gates consume `AuthorityRule` (verified `prisma/schema.prisma:1113`, G3).
   - **`ZeeGate`** (the Zee-gate, F2): `id = "ZEE_GATE"`. Evaluation: match `AuthorityRule` rows by `(role = approver.role, category, supplierTier, hotelTier, hotelRiskTier, requesterRole, minValue ≤ po.totalAmount ≤ maxValue)`; pass if an active matching rule with `routeToRole`/`role` exists, or approver is Platform Admin (dual-authorization — G10). **Fail-closed**: no matching rule and no admin approver → blocked (§3 R2).
   - "etc." gates (F3): `RFQ_SEAL_GATE` (DNA attack signal #3: PO must reference a platform RFQ — `RfqRequest.status = QUEUED`/sealed; `docs/handovers/hv-dna-layer.md:41`), `FUNDING_GATE` (factoring eligibility — ETA UUID + price discipline, G10 + DNA integrity-matrix #11), `SETTLEMENT_GATE` (payment-guarantee — `order.paymentGuaranteed = true` before `IN_TRANSIT/DELIVERED`, G10), `RECEIPT_GATE` (GRN closes the loop — DNA integrity-matrix #35).
   - `requestApproval(po, gateId)`: creates `PurchaseOrderApproval` (gate, `roleApproverId`, `approverName` — approved-by-name, `status = PENDING`, `text`, `quotedNumbers` JSON — F3/F4); PO → `APPROVAL_PENDING`. `approve(approvalId, actor)`: Zee-gate pass → PO → `APPROVED`; writes `PurchaseOrderHistory` (`APPROVED`, `approverName`, `quotedAmounts` — F5). `reject(approvalId, actor, reason)`: PO → `REJECTED`, writes history entry.
   - All mutations: `AuditLog` entries (G3); admin overrides: dual authorization + escalated alert (G10 — `lib/auth/authority-matrix.ts` pattern).
4. **Approval UI — text + quoted numbers + approved-by-name** — `app/api/v1/po/` + `app/api/v1/po/approvals/`:
   - `GET /api/v1/po/:id` — PO + line items + quotes; `GET /api/v1/po/` — PO dashboard (MV1).
   - `POST /api/v1/po/approvals` — request approval (gateId) → `PurchaseOrderApproval` (F4: UI shows text input + quoted numbers: unit price/qty/total + gate threshold + approver name auto-filled).
   - `POST /api/v1/po/approvals/:id/approve` / `/reject` — Zee-gate enforcement (F2/F4).
5. **History tab** — `PurchaseOrderHistory` append-on-transition; `GET /api/v1/po/:id/history` (MV3).
6. **SpendRecord writes per budget helper** — `lib/procurement-budgetary/budget/budget-helper.ts`: `writeSpendRecords(po)` — idempotent `prisma.spendRecord.upsert` on `(year, month, hotelId, category)` (§3 R6) writing `orderCount` + `amount` aggregated from PO line items; called on `SUBMITTED`, `APPROVED`, `CONFIRMED` transitions.

**Pass gates M2:**
- **M2-G1:** `ZeeGate.evaluate` unit tests: (a) matching AuthorityRule → pass; (b) no rule + non-admin → fail (fail-closed); (c) value > maxValue → fail; (d) admin approver + no rule → pass.
- **M2-G2:** transition table tests: every `PoJourneyState` transition writes ≥1 `PurchaseOrderHistory` entry (§1.1 F5).
- **M2-G3:** approval flow tests: `requestApproval` → `APPROVAL_PENDING` + `PurchaseOrderApproval(PENDING, approverName)`; `approve` → `APPROVED` + history entry with `approverName` + quoted amounts (§1.1 F4).
- **M2-G4:** budget helper tests: `writeSpendRecords` idempotent (re-run → 0 new/changed rows); `SpendRecord` amounts match PO totals (§1.1 F6).

### M3 — Purchase-Option UI (PurchasingFinancingSaleFinancing, Direct), Solver-10 Day Waiting Period Between Approvals, 10% Cost-Reduction Where Identified (3 days)

1. **Purchase-option UI** — `app/api/v1/po/:id/options/` + `lib/procurement-budgetary/options/purchase-option-factory.ts`:
   - `PurchaseOptionType` enum: `PURCHASE`, `FINANCE_SALE`, `DIRECT` (F7; ambiguity note: user said "PurchasingFinancingSaleFinancing, direct" — mapped as: `PURCHASE` = standard purchasing, `FINANCE_SALE` = financing of the sale, `DIRECT` = direct purchase — §3 R4).
   - `createPurchaseOptions(po)` — creates `PURCHASE` + `FINANCE_SALE` + `DIRECT` options per PO with `unitPrice`, `qty`, `total` (F7); comparison view table (MV8, §1.2).
2. **10% cost-reduction identification** — `lib/procurement-budgetary/options/cost-reduction.ts` (F8):
   - `identifyCostReductions(options)` — if a solver-identified reduction exists, sets `estimatedCostReductionBps = 1000` (10% of cash price) + `costReductionBasis` text. Default 0 (no claim) when unidentified.
   - On approval (§2 M2): `applyCostReduction(option)` → `appliedCostReductionBps` + `appliedAt` (F8). Estimated only — never a binding claim (§3 R10).
3. **Solver-10 day waiting period** — `lib/procurement-budgetary/options/solver-wait-period.ts` (F9):
   - `SolverApprovalWaitPeriod` (§1.6.5): `waitDays = 10` constant; `recordSolverApproval({supplierId, hotelId, poId})` → creates `ACTIVE` row with `periodStart/periodEnd`; `canSolverApprove({supplierId, hotelId})` → `false` while any `ACTIVE` row's `periodEnd > now`; advisory block on subsequent solver option approvals (manual approvals unaffected — §3 R12).
4. **Pass gates M3:**
   - **M3-G1:** option factory: `PURCHASE`/`FINANCE_SALE`/`DIRECT` rows created per PO with correct `unitPrice/qty/total` (§1.1 F7).
   - **M3-G2:** cost-reduction: `estimatedCostReductionBps = 1000` + basis set when identified; 0 when not (F8).
   - **M3-G3:** solver-10: `canSolverApprove` returns `true` after 10 days, `false` within (unit tests with injected clock) (F9).

### M4 — DepartmentBudget Establishment Sheets, DepartmentBudgetAssignments with Editor, DepartmentBudget with DateTime SQL, Inheritance (Drop View) Config Model (3 days)

1. **Establishment sheets** — `lib/procurement-budgetary/department/department-budget-sheet.ts`: `createEstablishment({tenantId, departmentId, periodStart, periodEnd})` — `DepartmentBudgetEstablishment` row (status `DRAFT`, version 1); `approveEstablishment(id, editor)` — status → `APPROVED` (F10).
2. **Editor assignments** — `DepartmentBudgetAssignment` rows: on establishment approval, `assignEditor({establishmentId, editorId, editorName})` → `DepartmentBudgetAssignment { role: "Editor", status: ASSIGNED, assignedAt }` (F11); `revokeEditor()` → `REVOKED`.
3. **DepartmentBudget with DateTime SQL** — `lib/procurement-budgetary/department/department-budget.ts`: `allocateBudget({establishmentId, departmentId, amount, currency, periodStart, periodEnd})` — `DepartmentBudget` row with `periodStart`/`periodEnd` as `DateTime` SQL fields (verified: `DateTime` in Prisma → `DATETIME` SQL type, F12); `setStatus()` (`ACTIVE`/`SUPERSEDED`/`DROPPED`).
4. **Inheritance (drop view) config model** — `lib/procurement-budgetary/department/department-budget-inheritance.ts` (F13):
   - `configureInheritance({departmentId (child), inheritsFromDepartmentId (parent), establishmentId (child's own)})` → `DepartmentBudgetInheritance` row (`dropViewPolicy = DROP_VIEW`, `status = ACTIVE`).
   - `resolveInheritanceChain(departmentId)` — walk: `DepartmentBudgetInheritance` (child → parent) → `DepartmentBudget.parentBudgetId` (parent) → parent's establishment.
   - `getEffectiveBudget(departmentId)` — the budget the child actually uses: if parent chain budget exists → parent's; else child's own establishment budget.
   - **Drop-view semantics (F13, §3 R5):** when the parent `DepartmentBudget` is dropped (`status = DROPPED`): under `DROP_VIEW` policy → the child's inherited view is dropped (`DepartmentBudgetInheritance.status = DROPPED`) and the child reverts to its own establishment budget; under `FALLBACK` → the view stays, child keeps using the parent's (per §3 R5).
5. **Pass gates M4:**
   - **M4-G1:** establishment + assignment + budget creation flow tests: establishment `DRAFT → APPROVED` writes editor assignments (F11).
   - **M4-G2:** drop-view resolution tests: child with parent budget → effective = parent's; parent budget dropped → (`DROP_VIEW`) effective = child's own establishment, `status = DROPPED`; (`FALLBACK`) effective = parent's (F13).
   - **M4-G3:** SQL type assertion: `periodStart`/`periodEnd` columns are `DATETIME` (fetch from PostgreSQL `information_schema.columns` — asserts the "DateTime SQL" requirement).

### M5 — Dimension Database + Config, Dimension Categories per Topic, Latest-Price-Winner Heat, Time-Spent (24h + 1d Lookback, "< 3 Days" Otherwise), Each Job, Cost-Reduction for the Dimension Store (2 days)

1. **Dimension database + Config** — `lib/procurement-budgetary/dimension/dimension-store.ts` + models `DimensionStore`/`DimensionStoreConfig` (§1.6.11/12): `createStore({tenantId, name})`, `updateConfig({storeId, topics, primaryLookbackHours=24, primaryLookbackDays=1, fallbackWindowLabel="< 3 days", fallbackDays=3, retentionDays=180})` (F14).
2. **Dimension categories per topic** — `DimensionStoreTopicConfig` (§1.6.13): `addTopicConfig({storeId, tenantId, topic, categories})` — category lists per topic (F15), e.g. `time_spent → [user, department, hotel, sku]`, `price_winner → [sku, category, publisher]`.
3. **Latest-price-winner heat** — `lib/procurement-budgetary/dimension/price-winner-heat.ts`: `publish(store, {topic, category, key, value})` → `DimensionRecord` (§1.6.14); `computePriceWinnerHeat({storeId, topic, category, key})` → `LatestPriceWinnerHeat` (F16): picks the latest `DimensionRecord` in the window, computes `heatScore (0–100)` = movement proxy between the current and previous records in the window; `LatestPriceWinnerHeat` row written per `(store, topic, category, key)`.
4. **Time-spent — 24h+1d lookback, "< 3 days" otherwise** — `lib/procurement-budgetary/dimension/time-spent.ts`: `computeTimeSpent({storeId, key, ...})` (F17):
   - PRIMARY window: `[now − (24h + 1d), now]` — `windowType = PRIMARY_24H_1D` (`primaryLookbackHours = 24`, `primaryLookbackDays = 1`).
   - If no observation in the primary window → FALLBACK: `windowType = FALLBACK_LT_3D` with `windowStart = now − 3d` — the "`< 3 days`" window label (`fallbackWindowLabel`).
   - `TimeSpentRecord` rows written per `(store, key)`; `validUntil = now + retentionDays` (180d).
5. **Each job** — `lib/procurement-budgetary/dimension/jobs.ts` (table F18, §1.2):

   | Job | Type | Trigger | Target | V2 Priority |
   |---|---|---|---|---|
   | J1 `compute-price-winner-heat` | BullMQ worker / cron | Every 15 min | `LatestPriceWinnerHeat` | 1 |
   | J2 `compute-time-spent` | BullMQ worker / cron | Hourly | `TimeSpentRecord` (PRIMARY/FALLBACK) | 2 |
   | J3 `ingest-dimension` | Poller / worker | Every 5 min (new streams) | `DimensionRecord` | 2 |
   | J4 `expire-dimension-records` | Cron | Daily | `status = EXPIRED` on rows past `validUntil`; prune rows older than `retentionDays` (180d) | 3 |
   | J5 `sync-dimension-heats` | Cron | Every 6 h | Refresh `LatestPriceWinnerHeat.heatScore` + `status = STALE` when data > 7 d old | 2 |
   | J6 `dimension-metrics-report` | Cron | Daily | Emit metrics: rows/day, storage MB, write amplification — feeds §4 G1–G3 | 3 |
6. **Dimension cost-reduction** — `lib/procurement-budgetary/dimension/dimension-cost-reduction.ts` (F19, §4 G1–G3): (a) retention prune (`J4`); (b) key dedupe — `DimensionRecord` `@@unique` on `(storeId, topic, category, key, windowStart, windowEnd)` + writer replaces on same key+window (write-amplification reduction); (c) aggregation — raw observation streams aggregated into daily `DimensionRecord` (compute reduction); (d) scale-to-zero — `DimensionStore.status = PAUSED` when idle > 7 days; (e) egress filter — exports/reports exclude `EXPIRED`/`STALE`/deleted rows. All actions recorded with metrics (baseline vs target — §4).

**Pass gates M5:**
- **M5-G1:** dimension store tests: `publish` → `DimensionRecord` rows; `computePriceWinnerHeat` → `LatestPriceWinnerHeat` with `heatScore ∈ [0,100]` (F16); `computeTimeSpent` returns `PRIMARY_24H_1D` when data in window, `FALLBACK_LT_3D` when none (F17).
- **M5-G2:** window-resolution unit tests: PRIMARY when observations exist in `[now−2d, now]`; FALLBACK when window empty (F17 — the "24h + 1d … otherwise '< 3 days'" behavior).
- **M5-G3:** job definitions test: `jobs.ts` lists all 6 jobs with schedules + targets (J1–J6).

### M6 — Chat Builder DP (AI-chat + Session History + Workspace) (3 days)

1. **AI-chat DP** — `lib/procurement-budgetary/chat/ai-chat-session.ts` (F20): `createAiChatSession({tenantId, userId, workspaceId, workspaceName?})` → `AiChatSession { status: ACTIVE, contextSeeded: false }`; `seedWorkspaceContext(session)` — seeds session context from `DepartmentBudget` (§1.6.9), `SpendRecord` rollups (§1.6.11 via `budget-helper`), and PO dashboard data (MV1); writes to the DP session record.
2. **Session history** — reuses existing verified models (§1.6.17): `Conversation` + `ChatMessage` (`prisma/schema.prisma:2184, 2202`) — `AiChatSession` has no own message table (documented divergence risk, §3 R7); message writes go through the existing `ChatService`/`ChatMessage` write paths.
3. **Workspace** — `AiChatSession.workspaceId` + `workspaceName` (F20): workspace = the scoped working context (Department/Hotel id) the session attaches to; workspace-scoped views (MV7, §1.2).
4. **DP jobs** — session lifecycle: `archiveAiChatSession(id)` → `status = ARCHIVED` (cron daily, hourly per agent budget A7 — §1.5); context refresh job (`J6`-style) refreshes seeded budget context.
5. **Pass gates M6:**
   - **M6-G1:** session DP test: `createAiChatSession` → `AiChatSession` row with `contextSeeded = false`; `seedWorkspaceContext` sets `contextSeeded = true` and reads DepartmentBudget/SpendRecord (F20).
   - **M6-G2:** session-history integration test: message written via existing `ChatMessage` flow appears in `AiChatSession`-linked conversation; workspace scoping assertions (tenant isolation — §3 R11).
   - **M6-G3:** budget-cap test: session DP job does not exceed agent budget A7 (§1.5).

---

## 3. Known Risks and Edge Cases with Cleared Resolution

| # | Risk / Edge Case | Resolution (cleared) | Owner |
|---|---|---|---|
| R1 | **Time-spent window semantics** — "24h + 1d lookback that still uses '< 3 days' otherwise" (§1.1 F17). | Resolved: `DimensionWindowType { PRIMARY_24H_1D, FALLBACK_LT_3D }` (§1.6.14). `PRIMARY_24H_1D` = the 24h+1d window; `FALLBACK_LT_3D` = the "< 3 days" window used when the primary yields no observations. Jobs write both types; consumers prefer PRIMARY when present. Edge case: stale `FALLBACK_LT_3D` older than 3 days → set `status = EXPIRED` by `J4` (§2 M5). | Intelligence analyst |
| R2 | **Zee-gate coverage ambiguity** — what if no `AuthorityRule` exists for an approver? | Resolved: **fail-closed** — `ZeeGate.evaluate` returns `pass = false` unless an admin approver signs (dual-authorization, G10). New gate strings get seeded via `SeedTenantRules` (M4) — `lib/auth/authority-matrix.ts`. Gate registry: `lib/procurement-budgetary/po/gate-registry.ts`. Edge: rule with `hotelId` set → applies only to that hotel (tenant-scoped + R1-style, §1.6.1). | Zee-Gate Agent (A2) |
| R3 | **Solver-10 semantics** — "waiting period between approvals". | Resolved: `waitDays = 10` cooldown per `(supplierId, hotelId)` after a solver approval on that pair (§1.6.5, §2 M3, F9). The cooldown blocks **subsequent solver option approvals**; manual approvals are unaffected. Constant on the model (`@default(10)`) — tunable by product. | Solver-10 Engine (A5) |
| R4 | **"PurchasingFinancingSaleFinancing, direct" naming ambiguity** (§1.1 F7). | Resolved: `PurchaseOptionType = { PURCHASE, FINANCE_SALE, DIRECT }`. Interpretation: `PURCHASE` = standard purchasing; `FINANCE_SALE` = financing of the sale; `DIRECT` = direct purchase. Default creation order: `PURCHASE` first, then `FINANCE_SALE`, then `DIRECT`; `isSelected = true` on the first. | Buyer |
| R5 | **"Drop view" semantics** (§1.6.10, F13). | Resolved: `dropViewPolicy ∈ { DROP_VIEW, FALLBACK }`. `DROP_VIEW` (default): when the parent `DepartmentBudget` is dropped, the child's inherited view is dropped (`DepartmentBudgetInheritance.status = DROPPED`) and the child reverts to its **own establishment budget** (`effectiveBudgetId` set by `getEffectiveBudget`). `FALLBACK`: view stays; child falls back to the parent (permission to hold the inherited view). Edge: child with `establishmentId = null` under `DROP_VIEW` → child reverts to no budget (alert: MX1, §3 R13). | Department manager |
| R6 | **SpendRecord idempotency** (§1.6.11, F6). | Resolved: `writeSpendRecords` is an `upsert` on the verified `SpendRecord` unique key — `(year, month, hotelId, category)` (§1.6.2) — with `orderCount`/`amount` aggregated from PO line items. Re-run → 0 new/changed rows (M2-G4). Edge: PO created in a month without `SUBMITTED` transition — spend written on the first transition that includes the PO's amounts (`APPROVED`). | Backend (A1) |
| R7 | **AI-chat history reuse risk** (§1.6.17, F20). | Resolved: mapping documented — "ai-chat" = `AiChatSession` DP (§1.6.17); "session history" = existing verified `Conversation` + `ChatMessage` (§1.6.17, prisma/schema.prisma:2184, 2202); "workspace" = `AiChatSession.workspaceId`/`workspaceName`. Edge: legacy sessions have no workspace — `workspaceId` optional, backfill via department of `Conversation.userId` (owner user) as part of M6 (§2 M6, M6-G2). | Support / hosting |
| R8 | **AI chat DP cost** (§1.5 A7, §2 M6). | Resolved: agent budget A7 (500 sessions/day) + local Ollama primary (AGENTS.md v3) + **graceful degradation**: when the local LLM is unavailable, the chat still works (non-assisted mode, latency < 200 ms); costs recorded via `AiUsage`. | Engineering (A7) |
| R9 | **Dimension store growth/cost** (§1.6.11–16, §2 M5, F19). | Resolved: F19 actions — key dedupe (write-amplification reduction), retention prune (`retentionDays = 180`), aggregation, scale-to-zero, egress filter; all measured (§4 G1–G3). Edge: `heatScore` when < 2 records in window → `null` (no claim) + `status = STALE`; `J5` recomputes within 6 h. | Intelligence analyst (A6) |
| R10 | **10% cost-reduction honesty** (§1.1 F8). | Resolved: `estimatedCostReductionBps` is an **estimate** (basis text recorded: `costReductionBasis`); `appliedCostReductionBps` set only on approval + human buyer sign-off (F8). Mis-estimates mitigated by review + the F8 baseline (`PurchaseOption.unitPrice` is the evidence-linked baseline). | Buyer / quality |
| R11 | **Tenant isolation of dimension store** (§1.6.11–16). | Resolved: `tenantId` on `DimensionStore`, `DimensionStoreConfig`, `DimensionStoreTopicConfig`, `DimensionRecord`, `LatestPriceWinnerHeat`, `TimeSpentRecord`; `@@index([tenantId, …])` on each (§1.6). Edge: `DimensionStore.tenantId` nullable in filler data (§2 M1) — production writes are tenant-scoped. | Engineering (A6) |
| R12 | **Scope of the 10-day waiting period** (§2 M3, F9). | Resolved: cooldown applies between **solver** approvals only; manual approvals are never blocked by it. Edge: `waitDays` expired → new solver approval on the same `(supplier, hotel)` proceeds immediately (`status: ACTIVE` row replaced). | Solver-10 Engine (A5) |
| R13 | **Dimension explorer depth** (§1.2 MV5, M5 F19). | Resolved: MV5 browses `DimensionRecord`; heat/time-spent drill-down (F16/F17); `J4` alerts on pruned rows (`status = EXPIRED`) — no alert for "child reverts to establishment with null budget" — alert instead as `MX1: Department {id} has no effective budget (child dropped, no establishment)` — resolved as: show it; no automated action. | Intelligence analyst |

Edge cases (cleared): PO with multiple line items → `totalAmount = Σ(unitPrice × qty)`; PO over one category → `category = null` allowed (MV1 filters on line-item categories); duplicate filler seed on rerun → `@@unique` backstop + hash-verify (M1-G4); `PurchaseOptionType.FINANCE_SALE` → `FUNDING_GATE` evaluation on `SETTLEMENT_GATE` path (§2 M2 — funding gate is the ETA Factoring Gate, G10); `DimensionWindowType` in heat vs time-spent → same enum (§1.6.14).

---

## 4. Cost-Reduction Goals for V2 Product

Per DNA burn rate (`docs/handovers/hv-dna-layer.md:30` — "extract cost-reduction points; build optimization at each layer against DNA DNA at the time"). **Baselines** are measured at the end of M1/M2 (verification evidence per milestone). Every goal: baseline → target, owner, V2 Priority, milestone.

| # | Goal | Baseline | Target | Owner | V2 Priority | Milestone |
|---|---|---|---|---|---|---|
| G1 | Dimension store storage growth | Baseline: append-only of all raw observations, 180-day retention, no dedupe (measured post-M5) | ≤ +2%/month net growth (vs +15%/month naive append-only); ≥ 25% storage reduction vs baseline via retention + dedupe + aggregation | Intelligence analyst | 3 | M5 |
| G2 | Dimension store compute | Baseline: full recompute of all records per hour (post-M5) | ≤ 20% compute reduction via windowed aggregation (J2/J3/J5), caching hot keys, `DimensionStore` scale-to-zero when idle > 7 d | Engineering (A6) | 3 | M5 |
| G3 | Dimension store write amplification | Baseline: 1 raw write per observation (no dedupe) | ≥ 30% fewer writes via key dedupe + replace-on-write (§3 R9) | Engineering (A6) | 3 | M5 |
| G4 | AI chat cost | Baseline: token spend per session (measured post-M6) | ≤ 500 tokens/session average (agent budget A7); Ollama primary (zero API cost) | Engineering (A7) | 2 | M6 |
| G5 | Agent token spend total | Baseline: Σ tokens/day over A1–A8 (measured post-M6) | ≤ 10M tokens/day across all layer agents (§1.5) | Engineering | 2 | M6 |
| G6 | PO approval cycle time | Baseline: measured at M2 end (authority + history flow) | Target: −20% (Zee-gate pre-approved rows + approved-by-name UI, MV2) | Procurement lead | 2 | M2 |
| G7 | SpendRecord write amplification | Baseline: 1 write per PO transition per (hotel, category) (M2) | ≥ 50% reduction via upsert on `(year, month, hotelId, category)` (§3 R6) | Backend (A1) | 1 | M2 |
| G8 | Applied cost-reduction (the "10%") | Baseline: 0 POs with `appliedCostReductionBps > 0` (M3) | ≥ 100 POs/month with `appliedCostReductionBps > 0` (F8, §2 M3) | Buyer | 2 | M3 |
| G9 | Scale-to-zero utilization | Baseline: 100% capacity (measured post-M5) | ≥ 30% of active dimension stores time-paused (idle > 7 d) — energy/compute saving | Engineering (A6) | 3 | M5 |

DNA references: tier structure COO-approved (`docs/handovers/hv-dna-layer.md`DNA DNA § — DNA DNA); fee-before-factor hard rule (G10) — all POs crossing the factual path keep the gate; Authority Matrix order gating (G3) — PO journey consumes the same matrix.

---

## 5. Optimization Notes (appended for quality)

- **Write amplification:** all writers use upserts on verified unique keys (§1.1 F6 — SpendRecord writes; §3 R6, R9).
- **Caching:** `LatestPriceWinnerHeat` cached per `(storeId, topic, category, key)` for 5 min (§2 M5); `DepartmentBudget` resolved per `(departmentId, period)` cached 10 min.
- **Batching:** `writeSpendRecords` aggregates per `(hotel, category)` per month before write; `DimensionRecord` writes batched (≤ 1,000/job run).
- **Advisory locks:** Filler uses unique-key backstop + `pg_advisory_lock(hash(model))` during seed (M1).
- **Pruning:** `J4` deletes rows with `status = EXPIRED` + rows older than `retentionDays` (180 d) — `@@index([storeId, topic, category, key, computedAt])` supports the prune (§1.6.14).
- **Rollback safety:** all migrations additive; `DepartmentBudget` backfill is opt-in via `S1` allocation (§1.4).

## 6. Follow-up (Out of Scope for This Deliverable)

- Add new capability families to `docs/product-capability-integrity-matrix.md` (P-series: PO Journey Machine, Purchase Options, Solver-10, Department Budget, Dimension Store, AI Chat Session — gaps vs current matrix, e.g. matrix has no PO model family — verified).
- `GET /api/v1/po/:id/options` + `GET /api/v1/po/:id/history` + `GET /api/v1/po/approvals` route stubs for the UI (M2/M3 — not coded here, per spec scope).
- `ComponentLibrary`/dashboard UI components (MV1–MV9) — UI components (App-layer) build on the APIs in §1.3.
- DNA-layer version bump: this layer is Layer 2 of the ROADMAP — register in the DNA Layer evolution plan after M6.
