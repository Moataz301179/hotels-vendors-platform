-- CreateEnum
CREATE TYPE "PlanningArtefactType" AS ENUM ('DIRECTIVE', 'CATEGORY_ALLOCATION', 'SCHEDULE', 'LINE');

-- CreateEnum
CREATE TYPE "PlanningStatus" AS ENUM ('PROPOSED', 'VERIFIED', 'APPROVED', 'REJECTED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "PlanningLineStatus" AS ENUM ('PROPOSED', 'APPROVED', 'CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "PlanningVerdict" AS ENUM ('VERIFIED', 'FLAGGED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PlanningAuthority" AS ENUM ('HOTEL_SUPERVISION', 'FINANCE_DIRECTIVE', 'FINANCE_SCHEDULE');

-- CreateEnum
CREATE TYPE "PlanningApprovalDecision" AS ENUM ('APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PlanningChangeRequestStatus" AS ENUM ('OPEN', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PlanningExecutionStatus" AS ENUM ('RECORDED', 'RECONCILED', 'VOID');

-- CreateEnum
CREATE TYPE "PlanningRunStatus" AS ENUM ('COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "PlanningDirective" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "budgetEnvelope" DECIMAL(16,2) NOT NULL,
    "parameters" JSONB,
    "toleranceRule" JSONB,
    "confidenceBand" DECIMAL(5,4),
    "status" "PlanningStatus" NOT NULL DEFAULT 'PROPOSED',
    "hash" TEXT NOT NULL,
    "parentHash" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "parentDirectiveId" TEXT,
    "supersededById" TEXT,
    "createdById" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanningDirective_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningCategoryAllocation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "directiveId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "budget" DECIMAL(16,2) NOT NULL,
    "tolerancePct" DECIMAL(6,4),
    "parameters" JSONB,
    "hash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanningCategoryAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningSchedule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT,
    "directiveId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "weekStart" DATE NOT NULL,
    "weekEnd" DATE NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "status" "PlanningStatus" NOT NULL DEFAULT 'PROPOSED',
    "hash" TEXT NOT NULL,
    "parentHash" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "supersededById" TEXT,
    "createdById" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanningSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningLine" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "productId" TEXT,
    "supplierId" TEXT,
    "description" TEXT,
    "quantity" DECIMAL(16,4) NOT NULL,
    "unitPrice" DECIMAL(16,4) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "deliveryDate" DATE NOT NULL,
    "batch" TEXT,
    "expiryDate" DATE,
    "status" "PlanningLineStatus" NOT NULL DEFAULT 'PROPOSED',
    "immutableAt" TIMESTAMP(3),
    "hash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanningLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningAuditVerdict" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "artefactType" "PlanningArtefactType" NOT NULL,
    "artefactId" TEXT NOT NULL,
    "verdict" "PlanningVerdict" NOT NULL,
    "reason" TEXT,
    "declaredHash" TEXT NOT NULL,
    "recomputedHash" TEXT NOT NULL,
    "verifierId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanningAuditVerdict_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningApproval" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "artefactType" "PlanningArtefactType" NOT NULL,
    "artefactId" TEXT NOT NULL,
    "authority" "PlanningAuthority" NOT NULL,
    "decision" "PlanningApprovalDecision" NOT NULL,
    "actorId" TEXT NOT NULL,
    "reason" TEXT,
    "artefactHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "directiveId" TEXT,
    "scheduleId" TEXT,

    CONSTRAINT "PlanningApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningChangeRequest" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "artefactType" "PlanningArtefactType" NOT NULL,
    "artefactId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "proposedPatch" JSONB,
    "status" "PlanningChangeRequestStatus" NOT NULL DEFAULT 'OPEN',
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "directiveId" TEXT,
    "scheduleId" TEXT,

    CONSTRAINT "PlanningChangeRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningExecutionRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "status" "PlanningExecutionStatus" NOT NULL DEFAULT 'RECORDED',
    "requestedById" TEXT NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "outcome" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reconciledAt" TIMESTAMP(3),
    "directiveId" TEXT,
    "scheduleId" TEXT,
    "lineId" TEXT,

    CONSTRAINT "PlanningExecutionRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanningResolveRun" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT,
    "trigger" TEXT NOT NULL,
    "status" "PlanningRunStatus" NOT NULL,
    "summary" JSONB,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "PlanningResolveRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlanningDirective_tenantId_status_idx" ON "PlanningDirective"("tenantId", "status");

-- CreateIndex
CREATE INDEX "PlanningDirective_tenantId_propertyId_periodStart_idx" ON "PlanningDirective"("tenantId", "propertyId", "periodStart");

-- CreateIndex
CREATE INDEX "PlanningDirective_parentDirectiveId_idx" ON "PlanningDirective"("parentDirectiveId");

-- CreateIndex
CREATE INDEX "PlanningCategoryAllocation_tenantId_directiveId_idx" ON "PlanningCategoryAllocation"("tenantId", "directiveId");

-- CreateIndex
CREATE UNIQUE INDEX "PlanningCategoryAllocation_directiveId_category_key" ON "PlanningCategoryAllocation"("directiveId", "category");

-- CreateIndex
CREATE INDEX "PlanningSchedule_tenantId_status_idx" ON "PlanningSchedule"("tenantId", "status");

-- CreateIndex
CREATE INDEX "PlanningSchedule_tenantId_directiveId_weekStart_idx" ON "PlanningSchedule"("tenantId", "directiveId", "weekStart");

-- CreateIndex
CREATE INDEX "PlanningLine_tenantId_scheduleId_idx" ON "PlanningLine"("tenantId", "scheduleId");

-- CreateIndex
CREATE INDEX "PlanningLine_tenantId_status_idx" ON "PlanningLine"("tenantId", "status");

-- CreateIndex
CREATE INDEX "PlanningAuditVerdict_tenantId_artefactType_artefactId_creat_idx" ON "PlanningAuditVerdict"("tenantId", "artefactType", "artefactId", "createdAt");

-- CreateIndex
CREATE INDEX "PlanningApproval_tenantId_artefactType_artefactId_createdAt_idx" ON "PlanningApproval"("tenantId", "artefactType", "artefactId", "createdAt");

-- CreateIndex
CREATE INDEX "PlanningChangeRequest_tenantId_status_idx" ON "PlanningChangeRequest"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PlanningExecutionRecord_idempotencyKey_key" ON "PlanningExecutionRecord"("idempotencyKey");

-- CreateIndex
CREATE INDEX "PlanningExecutionRecord_tenantId_scheduleId_idx" ON "PlanningExecutionRecord"("tenantId", "scheduleId");

-- CreateIndex
CREATE INDEX "PlanningExecutionRecord_tenantId_createdAt_idx" ON "PlanningExecutionRecord"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "PlanningResolveRun_tenantId_startedAt_idx" ON "PlanningResolveRun"("tenantId", "startedAt");

-- AddForeignKey
ALTER TABLE "PlanningCategoryAllocation" ADD CONSTRAINT "PlanningCategoryAllocation_directiveId_fkey" FOREIGN KEY ("directiveId") REFERENCES "PlanningDirective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningSchedule" ADD CONSTRAINT "PlanningSchedule_directiveId_fkey" FOREIGN KEY ("directiveId") REFERENCES "PlanningDirective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningLine" ADD CONSTRAINT "PlanningLine_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "PlanningSchedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningApproval" ADD CONSTRAINT "PlanningApproval_directiveId_fkey" FOREIGN KEY ("directiveId") REFERENCES "PlanningDirective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningApproval" ADD CONSTRAINT "PlanningApproval_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "PlanningSchedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningChangeRequest" ADD CONSTRAINT "PlanningChangeRequest_directiveId_fkey" FOREIGN KEY ("directiveId") REFERENCES "PlanningDirective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningChangeRequest" ADD CONSTRAINT "PlanningChangeRequest_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "PlanningSchedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningExecutionRecord" ADD CONSTRAINT "PlanningExecutionRecord_directiveId_fkey" FOREIGN KEY ("directiveId") REFERENCES "PlanningDirective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningExecutionRecord" ADD CONSTRAINT "PlanningExecutionRecord_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "PlanningSchedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanningExecutionRecord" ADD CONSTRAINT "PlanningExecutionRecord_lineId_fkey" FOREIGN KEY ("lineId") REFERENCES "PlanningLine"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Additive audit enum values for the planning bounded context (append-only audit contract)
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'PLANNING_DIRECTIVE';
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'PLANNING_SCHEDULE';
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'PLANNING_VERDICT';
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'PLANNING_APPROVAL';
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'PLANNING_EXECUTION';
