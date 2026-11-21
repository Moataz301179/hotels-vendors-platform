// ─────────────────────────────────────────────────────────────────────────────
// DimensionStore family — M1 (5 days, "Filler 17 new models seeded per tenant; all tenant-scoped")
// ─────────────────────────────────────────────────────────────────────────────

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
