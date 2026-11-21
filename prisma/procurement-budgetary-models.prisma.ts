// ─────────────────────────────────────────────────────────────────────────────
// Procurement + Budgetary Models — M1 (5 days, "Filler 17 new models seeded per tenant; all tenant-scoped")
// ─────────────────────────────────────────────────────────────────────────────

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
  uuid             String?                           @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([establishmentId])
}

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
}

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
  computedAt   DateTime               @default(now())
  source       String
  validUntil   DateTime?
  status       DimensionRecordStatus   @default(ACTIVE)
  confidence   Float?
  createdAt    DateTime               @default(now())
  updatedAt    DateTime               @updatedAt()
  deletedAt    DateTime?
  uuid         String?                @unique @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  @@index([storeId, topic, category, key, computedAt])
}

enum DimensionRecordStatus { ACTIVE; EXPIRED; DELETED }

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

// M1 end. Approval + history tables live in the same M1 migration window.
