-- Baseline migration for fresh PostgreSQL databases.
-- Live databases that already applied historical migrations must NOT execute this file.
-- Mark it as applied instead:
--   npx prisma migrate resolve --applied 20261128120000_baseline_current_schema
-- This guard fails loudly to prevent accidental double-application on live schemas.
DO $baseline$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='Tenant') THEN
    RAISE EXCEPTION 'BASELINE_NOT_FOR_LIVE_DB: schema already contains Tenant. Run: npx prisma migrate resolve --applied 20261128120000_baseline_current_schema';
  END IF;
END
$baseline$;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "OpportunityType" AS ENUM ('PRICE_DRIFT', 'SUPPLIER_CONCENTRATION', 'VOLUME_OPPORTUNITY', 'ALTERNATIVE_SOURCE', 'MAVERICK_SPEND', 'CONSOLIDATION', 'CONTRACT_VIOLATION', 'INVENTORY_LINKED');

-- CreateEnum
CREATE TYPE "OpportunityStatus" AS ENUM ('DETECTED', 'REVIEWING', 'RESEARCHING', 'ACTION_READY', 'RFQ_SENT', 'APPROVED', 'EXECUTING', 'RESULT_PENDING', 'VERIFIED', 'CLOSED');

-- CreateEnum
CREATE TYPE "SavingsType" AS ENUM ('NEGOTIATED', 'REALIZED', 'VERIFIED');

-- CreateEnum
CREATE TYPE "SavingsStatus" AS ENUM ('POTENTIAL', 'EXPECTED', 'NEGOTIATED', 'REALIZED', 'VERIFIED', 'DISPUTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "NetworkTransactionStatus" AS ENUM ('OPEN', 'COMPLETED', 'ARCHIVED', 'VOIDED');

-- CreateEnum
CREATE TYPE "TenantType" AS ENUM ('HOTEL_GROUP', 'SUPPLIER', 'FACTORING_COMPANY', 'SHIPPING_PROVIDER', 'PLATFORM');

-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('ACTIVE', 'ACTIVE_DEMO', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "HotelRiskTier" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "HotelTier" AS ENUM ('CORE', 'PREMIER', 'COASTAL');

-- CreateEnum
CREATE TYPE "HotelStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION');

-- CreateEnum
CREATE TYPE "PropertyType" AS ENUM ('HOTEL', 'RESORT', 'SERVICE_APARTMENT', 'BOUTIQUE');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('OWNER', 'REGIONAL_GM', 'GM', 'FINANCIAL_CONTROLLER', 'DEPARTMENT_HEAD', 'CLERK', 'RECEIVING_CLERK', 'LOGISTICS_COORDINATOR');

-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('HOTEL', 'SUPPLIER', 'FACTORING', 'SHIPPING', 'ADMIN', 'MARKETING');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION');

-- CreateEnum
CREATE TYPE "UserSector" AS ENUM ('PROCUREMENT', 'CASHFLOW', 'FINTECH', 'AI', 'HOTEL', 'SUPPLIER', 'FACTORING', 'LOGISTICS');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('INDIVIDUAL', 'BUSINESS');

-- CreateEnum
CREATE TYPE "SupplierStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SupplierTier" AS ENUM ('CORE', 'PREMIER', 'COASTAL', 'VERIFIED');

-- CreateEnum
CREATE TYPE "SupplierType" AS ENUM ('FACTORY', 'WHOLESALER', 'RETAILER');

-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('F_AND_B', 'CONSUMABLES', 'GUEST_SUPPLIES', 'FFE', 'SERVICES');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'INACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CONFIRMED', 'IN_TRANSIT', 'PARTIALLY_DELIVERED', 'DELIVERED', 'DISPUTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ApprovalAction" AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED', 'ESCALATED', 'AUTO_APPROVED', 'ADMIN_OVERRIDE');

-- CreateEnum
CREATE TYPE "EtaStatus" AS ENUM ('PENDING', 'SUBMITTING', 'ACCEPTED', 'REJECTED', 'RETRYING', 'MANUAL_RESOLUTION');

-- CreateEnum
CREATE TYPE "EtaDeadLetterStatus" AS ENUM ('PENDING', 'RETRYING', 'RESOLVED', 'FAILED');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'ISSUED', 'SUBMITTED', 'VALIDATED', 'DISPUTED', 'CREDIT_NOTE');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'FACTORED');

-- CreateEnum
CREATE TYPE "FactoringStatus" AS ENUM ('NOT_FACTORABLE', 'AVAILABLE', 'OFFERED', 'ACCEPTED', 'PAID', 'LOCKED_BY_MASTER');

-- CreateEnum
CREATE TYPE "AuthorityAction" AS ENUM ('AUTO_APPROVE', 'ROUTE_TO_GM', 'ROUTE_TO_FINANCIAL_CONTROLLER', 'APPROVE', 'DUAL_SIGN_OFF', 'REJECT', 'REQUIRE_OWNER');

-- CreateEnum
CREATE TYPE "FactoringCompanyStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "CreditTxnType" AS ENUM ('CREDIT_DRAW', 'CREDIT_REPAY', 'FACTORING_ADVANCE', 'FACTORING_COLLECTION', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "FactoringRequestStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'DISBURSED', 'SETTLED', 'DEFAULTED');

-- CreateEnum
CREATE TYPE "RiskTier" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "InvoPlan" AS ENUM ('STARTER', 'GROWTH', 'PROFESSIONAL');

-- CreateEnum
CREATE TYPE "InvoSubscriptionStatus" AS ENUM ('ACTIVE', 'PAST_DUE', 'CANCELLED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "DocProcessingStatus" AS ENUM ('PENDING', 'SUBMITTED', 'ACCEPTED', 'REJECTED', 'PAID');

-- CreateEnum
CREATE TYPE "HubType" AS ENUM ('CONSOLIDATION', 'CROSS_DOCK', 'LAST_MILE');

-- CreateEnum
CREATE TYPE "TripStatus" AS ENUM ('SCHEDULED', 'PICKED_UP', 'LOADING', 'IN_TRANSIT', 'ARRIVED', 'DELIVERED', 'DELAYED', 'RETURNING', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "StopStatus" AS ENUM ('PENDING', 'ARRIVED', 'DELIVERED', 'FAILED', 'POD_CAPTURED');

-- CreateEnum
CREATE TYPE "OutletType" AS ENUM ('KITCHEN', 'POOL_BAR', 'BEACH_GRILL', 'SPA_CAFE', 'ROOM_SERVICE', 'MINI_BAR', 'BANQUET', 'MAIN_RESTAURANT');

-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('PENDING', 'PASSED', 'FAILED', 'CONDITIONAL');

-- CreateEnum
CREATE TYPE "DocCategory" AS ENUM ('CERTIFICATE', 'INVOICE_PDF', 'PO_PDF', 'TAX_DOC', 'BANK_STATEMENT', 'KYC_ID', 'CONTRACT', 'AUDIT_REPORT', 'OTHER', 'INVENTORY_COUNT', 'GRN_PDF', 'INVOICE_SCAN', 'FUNDING_AGREEMENT', 'SCHEDULE_AGREEMENT', 'DISCLOSURE_DOC', 'CONSENT_SIGNED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('BANK_TRANSFER', 'CASH', 'CHECK', 'CREDIT_CARD', 'E_WALLET', 'ESCROW');

-- CreateEnum
CREATE TYPE "CreditFacilityStatus" AS ENUM ('PENDING', 'ACTIVE', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ConsolidatedStatus" AS ENUM ('DRAFT', 'CONSOLIDATED', 'SUBMITTED_TO_FACTOR', 'APPROVED_BY_FACTOR', 'DISBURSED', 'SETTLED', 'DEFAULTED');

-- CreateEnum
CREATE TYPE "JournalStatus" AS ENUM ('DRAFT', 'POSTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "CompetitorType" AS ENUM ('STARTUP', 'SCALEUP', 'ENTERPRISE', 'GPO', 'MARKETPLACE');

-- CreateEnum
CREATE TYPE "CompetitorStatus" AS ENUM ('ACTIVE', 'ACQUIRED', 'SHUT_DOWN', 'PIVOTING', 'STRUGGLING');

-- CreateEnum
CREATE TYPE "InsightCategory" AS ENUM ('COMPETITOR_MOVE', 'MARKET_TREND', 'REGULATORY_CHANGE', 'FUNDING_NEWS', 'TECHNOLOGY_SHIFT', 'CUSTOMER_PAIN_POINT', 'OPPORTUNITY');

-- CreateEnum
CREATE TYPE "FeatureCategory" AS ENUM ('AI_ML', 'FINANCE', 'COMPLIANCE', 'LOGISTICS', 'ANALYTICS', 'MARKETPLACE', 'GOVERNANCE', 'MOBILE', 'INTEGRATION', 'ECOSYSTEM');

-- CreateEnum
CREATE TYPE "Complexity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'BREAKTHROUGH');

-- CreateEnum
CREATE TYPE "Impact" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'TRANSFORMATIVE');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('PROPOSED', 'UNDER_REVIEW', 'APPROVED', 'IN_BACKLOG', 'IMPLEMENTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AgentRunStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SwarmJobStatus" AS ENUM ('PENDING', 'SCHEDULED', 'RUNNING', 'WAITING_APPROVAL', 'COMPLETED', 'FAILED', 'CANCELLED', 'RETRYING');

-- CreateEnum
CREATE TYPE "MemoryType" AS ENUM ('FACT', 'INSIGHT', 'STRATEGY', 'LEAD', 'SUPPLIER_PROFILE', 'HOTEL_PROFILE', 'MARKET_SIGNAL', 'COMPETITOR_MOVE', 'CONVERSATION', 'ACTION_PLAN', 'MISSION');

-- CreateEnum
CREATE TYPE "LeadType" AS ENUM ('HOTEL', 'SUPPLIER', 'FACTOR', 'LOGISTICS');

-- CreateEnum
CREATE TYPE "LeadTier" AS ENUM ('UNRATED', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM');

-- CreateEnum
CREATE TYPE "DataClassification" AS ENUM ('SEED_DEMO', 'USER_PROVIDED', 'EXTERNAL_OBSERVED', 'INFERRED', 'VALIDATED', 'AUTHORIZED');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('DISCOVERED', 'ENRICHED', 'CONTACTED', 'RESPONDED', 'QUALIFIED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATING', 'CONVERTED', 'LOST', 'PAUSED');

-- CreateEnum
CREATE TYPE "OutreachStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'SCHEDULED', 'SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'RESPONDED', 'BOUNCED', 'FAILED', 'UNSUBSCRIBED');

-- CreateEnum
CREATE TYPE "EventSeverity" AS ENUM ('DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL');

-- CreateEnum
CREATE TYPE "ModelStatus" AS ENUM ('HEALTHY', 'DEGRADED', 'UNAVAILABLE', 'DISABLED');

-- CreateEnum
CREATE TYPE "AiPlan" AS ENUM ('FREE', 'BASIC', 'PRO', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "SampleStatus" AS ENUM ('PENDING', 'APPROVED', 'SHIPPED', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WaitingListStatus" AS ENUM ('PENDING', 'INVITED', 'CONVERTED', 'DECLINED');

-- CreateEnum
CREATE TYPE "CampaignObjective" AS ENUM ('AWARENESS', 'ENGAGEMENT', 'CONVERSION', 'RETENTION', 'LEAD_GENERATION');

-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('FACEBOOK', 'INSTAGRAM', 'LINKEDIN', 'X', 'YOUTUBE', 'TIKTOK');

-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PostStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'SCHEDULED', 'PUBLISHED', 'FAILED');

-- CreateEnum
CREATE TYPE "PromoType" AS ENUM ('PERCENTAGE', 'FIXED', 'FREE_SHIPPING', 'SAAS_TRIAL');

-- CreateEnum
CREATE TYPE "DisputeStatus" AS ENUM ('OPEN', 'UNDER_INVESTIGATION', 'ESCALATED_TO_CPA', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "LiabilityAssignment" AS ENUM ('HOTEL', 'SUPPLIER', 'LOGISTICS', 'PLATFORM', 'SPLIT_LIABILITY');

-- CreateEnum
CREATE TYPE "SubscriptionTier" AS ENUM ('STANDARD', 'ENTERPRISE_COWORKER');

-- CreateEnum
CREATE TYPE "ConsentStatus" AS ENUM ('GRANTED', 'WITHDRAWN', 'EXPIRED');

-- CreateEnum
CREATE TYPE "OlivFacilityStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED', 'DEFAULTED');

-- CreateEnum
CREATE TYPE "SyncDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "ActionType" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'ROLE_TRANSFER', 'LOGIN', 'LOGIN_FAILED', 'EXPORT', 'ARCHIVE', 'CREATED', 'UPDATED', 'COMPLETED', 'DETECTED', 'FREEZE', 'UNFREEZE', 'MANUAL_APPROVAL_OVERRIDE', 'PLANNED', 'RESOLVE', 'RETRY', 'STATUS_CHANGED', 'SUBMITTED', 'APPROVED', 'APPROVE', 'REJECTED', 'REJECT', 'AUTO_APPROVE', 'ADMIN_OVERRIDE', 'APPLY_FACTORING', 'CONFIRM_ORDER', 'CREDIT_APPLIED', 'DUAL_SIGN_OFF', 'EVALUATE_AUTHORITY', 'EXTEND_LIMIT', 'FACTORING_SETTLED', 'FACTORING_RELEASED', 'FACTORING_BLOCKED', 'FULLY_PAID', 'HOLD_ORDER', 'INQUIRE', 'NOOP', 'NOTIFY_SUPPLIER', 'PAYMENT_GUARANTEE', 'REQUIRE_OWNER', 'REQUIRE_PAYMENT_GUARANTEE', 'ROUTE_PARTNER', 'ROUTE_TO_FINANCIAL_CONTROLLER', 'ROUTE_TO_GM', 'APPROVAL_RECORDED', 'SMART_FIX_REQUIRED', 'SPLIT_PAYMENT', 'PRICE_FEED_CONSENT_GRANTED', 'PRICE_FEED_CONSENT_REVOKED', 'PO_BLOCKED', 'RECONCILED', 'CREDIT_NOTE', 'POSTED', 'OPEN', 'RESOLVED', 'APPLIED', 'SIGNED', 'REVOKED', 'CONSENT_SIGNED', 'CONSENT_WITHDRAWN', 'DISCLOSURE_SIGNED', 'DISCLOSURE_REVOKED');

-- CreateEnum
CREATE TYPE "EntityName" AS ENUM ('TENANT', 'WORKSPACE', 'USER', 'HOTEL', 'SUPPLIER', 'PRODUCT', 'ORDER', 'ORDER_ITEM', 'INVOICE', 'FACTORING_REQUEST', 'FACTORING_COMPANY', 'DISPUTE', 'RETURN_REQUEST', 'CREDIT_NOTE', 'SUPPLIER_STOCK', 'PAYMENT_TERM', 'PAYMENT', 'CREDIT_FACILITY', 'SETTLEMENT_BATCH', 'ETA_DEAD_LETTER_JOB', 'EVIDENCE', 'ONBOARDING', 'ONBOARDING_PROGRESS', 'OPPORTUNITY', 'PROCUREMENT_QUOTE', 'CONTRACT_RATE_BASELINE', 'DEPARTMENT', 'DEPARTMENT_CATEGORY_ACCESS', 'PROCUREMENT_APPROVAL_POLICY', 'RFQ', 'GOODS_RECEIPT_NOTE', 'DIRECTORY_SOURCE', 'DIRECTORY_CANDIDATE', 'DIRECTORY_PROFILE', 'SHIPMENT', 'CARRIER_PROFILE', 'PLATFORM_FEE', 'HOTEL_EINVOICE_IMPORT', 'SUPPLIER_LIST_INGESTION', 'CONNECTED_SUPPLIER_PRICE_COMPARISON', 'HOTEL_CONNECTOR', 'OLIV_ONBOARDING', 'SUPPLIER_RESEARCH_REGISTER', 'PO_JOURNEY', 'CHART_OF_ACCOUNT', 'JOURNAL_ENTRY', 'SCHEDULE', 'PAYMENT_ALLOCATION', 'INTEREST_ACCRUAL', 'DISPUTE_CREDIT', 'ACCOUNTING_EVENT', 'TOLERANCE_RULE', 'CREDIT_LINE', 'CONSENT_SIGNOFF', 'TERMS_AND_CONDITIONS', 'DISCLOSURE', 'DOCUMENT', 'FUNDER_READINESS');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'SMS', 'WHATSAPP', 'IN_APP');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('ORDER_UPDATE', 'INVOICE_ISSUED', 'PAYMENT_DUE', 'DISPUTE_OPEN', 'OLIV_STATUS', 'KYC_REQUIRED', 'SYSTEM', 'SUPPORT_TICKET');

-- CreateEnum
CREATE TYPE "PaymentTermsCode" AS ENUM ('DUE_ON_RECEIPT', 'NET_7', 'NET_15', 'NET_30', 'NET_60', 'NET_90', 'COD');

-- CreateEnum
CREATE TYPE "ReturnReason" AS ENUM ('DAMAGED', 'WRONG_ITEM', 'PARTIAL_SHORT', 'EXPIRED', 'QUALITY_DISPUTE', 'OTHER');

-- CreateEnum
CREATE TYPE "ReturnStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'PICKED_UP', 'REFUNDED', 'CREDITED');

-- CreateEnum
CREATE TYPE "GrnStatus" AS ENUM ('PENDING', 'RECEIVING', 'INSPECTING', 'ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "TenantRelation" AS ENUM ('STANDALONE', 'PARENT', 'SUBSIDIARY');

-- CreateEnum
CREATE TYPE "UnitOfMeasure" AS ENUM ('KG', 'PIECE', 'BOX', 'CASE', 'PALLET', 'LITER', 'METER', 'HOUR', 'BATCH');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "CarrierStatus" AS ENUM ('PENDING_VERIFICATION', 'VERIFIED', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED');

-- CreateEnum
CREATE TYPE "OnboardingStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'DOCS_PENDING_SIGN_OFF', 'ACTIVE_ELIGIBLE', 'COMPLETED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "ReconciliationStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'ADJUSTED');

-- CreateEnum
CREATE TYPE "PhysicalCountStatus" AS ENUM ('PENDING_REVIEW', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('SUBMITTED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "RfqStatus" AS ENUM ('PENDING', 'QUOTED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CONVERTED_TO_ORDER');

-- CreateEnum
CREATE TYPE "CatalogReferenceStatus" AS ENUM ('STAGED', 'PENDING_REVIEW', 'PUBLISHED_REFERENCE', 'REJECTED', 'RETIRED');

-- CreateEnum
CREATE TYPE "CatalogTaxCodeScheme" AS ENUM ('EGS', 'GS1', 'HV_INTERNAL');

-- CreateEnum
CREATE TYPE "CatalogImportStatus" AS ENUM ('UPLOADED', 'VALIDATING', 'REVIEW_REQUIRED', 'COMPLETED', 'REJECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "ScheduleFrequency" AS ENUM ('DAILY', 'WEEKLY', 'BI_WEEKLY', 'MONTHLY', 'QUARTERLY', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SupportTicketCategory" AS ENUM ('BILLING', 'TECHNICAL', 'ORDER', 'SUPPLIER', 'FACTORING', 'ETA', 'OTHER');

-- CreateEnum
CREATE TYPE "SupportTicketPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "SupportTicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "PricingMode" AS ENUM ('FIXED', 'RFQ', 'HYBRID');

-- CreateEnum
CREATE TYPE "ProductSource" AS ENUM ('FIXTURE', 'SUPPLIER_SYNC', 'ECOMMERCE', 'DROPSHIP', 'MANUAL');

-- CreateEnum
CREATE TYPE "EvidenceClass" AS ENUM ('OBSERVED', 'USER_PROVIDED', 'INFERRED', 'MODEL_PREDICTED', 'VALIDATED', 'AUTHORIZED');

-- CreateEnum
CREATE TYPE "EvidenceStatus" AS ENUM ('PENDING', 'EXTRACTED', 'RESOLVED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "SpendSourceType" AS ENUM ('CSV', 'EXCEL', 'MANUAL', 'INVOICE');

-- CreateEnum
CREATE TYPE "SpendResolutionStatus" AS ENUM ('RESOLVED', 'PARTIAL', 'UNRESOLVED');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'PARTIAL');

-- CreateEnum
CREATE TYPE "IngestionStatus" AS ENUM ('PENDING', 'MATCHED', 'UNMATCHED', 'REVIEWED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ComparisonStatus" AS ENUM ('OBSERVED', 'CALCULATED', 'VERIFIED', 'DISPUTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ConnectorStatus" AS ENUM ('ACTIVE', 'PAUSED', 'FAILED', 'PENDING');

-- CreateEnum
CREATE TYPE "SupplierConsentStatus" AS ENUM ('NOT_REQUESTED', 'REQUESTED', 'GRANTED', 'REJECTED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "ConsentLegalBasis" AS ENUM ('EXPLICIT_CONSENT', 'CONTRACT', 'LEGITIMATE_INTEREST', 'LEGAL_OBLIGATION', 'VITAL_INTERESTS', 'PUBLIC_TASK');

-- CreateEnum
CREATE TYPE "CatalogReceivingBatchStatus" AS ENUM ('RECEIVED', 'PROCESSING', 'READY_FOR_EXPORT', 'EXPORTED', 'PARTIAL', 'FAILED');

-- CreateEnum
CREATE TYPE "CatalogReceivingQualityStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REVIEW_REQUIRED', 'REJECTED', 'DUPLICATE');

-- CreateEnum
CREATE TYPE "CatalogReceivingTaxonomyStatus" AS ENUM ('PENDING', 'MAPPED', 'REVIEW_REQUIRED');

-- CreateEnum
CREATE TYPE "CatalogSubagentStage" AS ENUM ('QUALITY_FILTER', 'HOSPITALITY_TAXONOMY');

-- CreateEnum
CREATE TYPE "CatalogSubagentRunStatus" AS ENUM ('COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "CoaAccountType" AS ENUM ('INVENTORY', 'GR_IR_CLEARING', 'AP_SUPPLIER', 'AP_FUNDER', 'AR_FUNDER', 'AP_HV_FEE', 'AR_HV_FEE', 'CASH_SUPPLIER', 'CASH_FUNDER', 'CREDIT_LINE', 'ACCRUED_INTEREST');

-- CreateEnum
CREATE TYPE "JournalLineSide" AS ENUM ('DEBIT', 'CREDIT');

-- CreateEnum
CREATE TYPE "PoJourneyState" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVAL_PENDING', 'APPROVED', 'CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'SETTLED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PoApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SolverWaitStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "PurchaseOptionType" AS ENUM ('PURCHASE', 'FINANCE_SALE', 'DIRECT');

-- CreateEnum
CREATE TYPE "DepartmentBudgetStatus" AS ENUM ('DRAFT', 'APPROVED', 'ACTIVE', 'SUPERSEDED', 'DROPPED');

-- CreateEnum
CREATE TYPE "DepartmentBudgetAssignmentStatus" AS ENUM ('PENDING', 'ASSIGNED', 'REVOKED');

-- CreateEnum
CREATE TYPE "DepartmentBudgetDropViewPolicy" AS ENUM ('DROP_VIEW', 'FALLBACK');

-- CreateEnum
CREATE TYPE "DepartmentBudgetInheritanceStatus" AS ENUM ('ACTIVE', 'DROPPED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "DimensionWindowType" AS ENUM ('PRIMARY_24H_1D', 'FALLBACK_LT_3D');

-- CreateEnum
CREATE TYPE "DimensionRecordStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'DELETED');

-- CreateEnum
CREATE TYPE "DimensionHeatStatus" AS ENUM ('ACTIVE', 'STALE');

-- CreateEnum
CREATE TYPE "TimeSpentStatus" AS ENUM ('ACTIVE', 'EXPIRED');

-- CreateEnum
CREATE TYPE "AiChatSessionStatus" AS ENUM ('ACTIVE', 'ARCHIVED', 'DELETED');

-- CreateEnum
CREATE TYPE "DimensionStoreStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "DimensionStoreConfigStatus" AS ENUM ('ACTIVE', 'UPDATED');

-- CreateTable
CREATE TABLE "Tenant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "TenantType" NOT NULL DEFAULT 'HOTEL_GROUP',
    "status" "TenantStatus" NOT NULL DEFAULT 'ACTIVE',
    "taxId" TEXT,
    "logoUrl" TEXT,
    "primaryColor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "kycLevel" INTEGER NOT NULL DEFAULT 0,
    "kycStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "kycVerifiedAt" TIMESTAMP(3),
    "parentTenantId" TEXT,
    "relation" "TenantRelation" NOT NULL DEFAULT 'STANDALONE',
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "legalName" TEXT,
    "billingContactName" TEXT,
    "billingContactEmail" TEXT,
    "billingContactPhone" TEXT,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "defaultConsentLegalBasis" "ConsentLegalBasis" NOT NULL DEFAULT 'EXPLICIT_CONSENT',

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tenantId" TEXT,
    "isGlobal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "Hotel" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "taxId" TEXT NOT NULL,
    "commercialReg" TEXT,
    "address" TEXT,
    "city" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "starRating" INTEGER,
    "roomCount" INTEGER,
    "tier" "HotelTier" NOT NULL DEFAULT 'CORE',
    "status" "HotelStatus" NOT NULL DEFAULT 'ACTIVE',
    "riskScore" INTEGER DEFAULT 50,
    "riskTier" "RiskTier" DEFAULT 'MEDIUM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "creditLimit" DECIMAL(14,2),
    "creditUsed" DECIMAL(14,2),

    CONSTRAINT "Hotel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Property" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "roomCount" INTEGER,
    "type" "PropertyType" NOT NULL DEFAULT 'HOTEL',
    "hotelId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Property_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "companyName" TEXT,
    "phone" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'DEPARTMENT_HEAD',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "sector" "UserSector",
    "passwordHash" TEXT,
    "refreshTokenHash" TEXT,
    "platformRole" "PlatformRole" NOT NULL DEFAULT 'HOTEL',
    "tenantId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "hotelId" TEXT,
    "supplierId" TEXT,
    "departmentId" TEXT,
    "factoringCompanyId" TEXT,
    "canOverride" BOOLEAN NOT NULL DEFAULT false,
    "inviteToken" TEXT,
    "inviteExpiresAt" TIMESTAMP(3),
    "clerkUserId" TEXT,
    "invitedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastActive" TIMESTAMP(3),
    "accountType" "AccountType" NOT NULL DEFAULT 'BUSINESS',
    "emailVerifiedAt" TIMESTAMP(3),
    "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
    "termsAcceptedAt" TIMESTAMP(3),
    "privacyPolicyVersion" TEXT,
    "kycLevel" INTEGER NOT NULL DEFAULT 0,
    "kycStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "kycVerifiedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),
    "totpSecret" TEXT,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "ownedTenantId" TEXT,
    "transferToken" TEXT,
    "transferExpiresAt" TIMESTAMP(3),
    "phoneVerifiedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPermissionGrant" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "grantedById" TEXT NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "revokedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserPermissionGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentCategoryAccess" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "category" "ProductCategory" NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokedById" TEXT,

    CONSTRAINT "DepartmentCategoryAccess_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcurementApprovalPolicy" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "departmentId" TEXT,
    "minAmount" DECIMAL(12,2),
    "maxAmount" DECIMAL(12,2),
    "primaryApproverId" TEXT NOT NULL,
    "secondaryApproverId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProcurementApprovalPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpVerification" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "codeHash" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "OtpVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PairingCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "linkedUserId" TEXT,

    CONSTRAINT "PairingCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "taxId" TEXT NOT NULL,
    "commercialReg" TEXT,
    "address" TEXT,
    "city" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT NOT NULL,
    "website" TEXT,
    "description" TEXT,
    "logoUrl" TEXT,
    "status" "SupplierStatus" NOT NULL DEFAULT 'PENDING',
    "tier" "SupplierTier" NOT NULL DEFAULT 'CORE',
    "type" "SupplierType" NOT NULL DEFAULT 'WHOLESALER',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "returnPolicyDays" INTEGER NOT NULL DEFAULT 14,
    "rating" DOUBLE PRECISION DEFAULT 0,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "certifications" TEXT,
    "bankAccount" TEXT,
    "bankName" TEXT,
    "tenantId" TEXT NOT NULL,
    "olivUserId" TEXT,
    "olivFacilityId" TEXT,
    "olivSyncAt" TIMESTAMP(3),
    "olivStatus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "priceFeedConsentStatus" "SupplierConsentStatus" NOT NULL DEFAULT 'NOT_REQUESTED',
    "priceFeedConsentedAt" TIMESTAMP(3),
    "priceFeedConsentExpiresAt" TIMESTAMP(3),
    "priceFeedSlaLevel" TEXT,
    "strikeCount" INTEGER NOT NULL DEFAULT 0,
    "strikeReason" TEXT,
    "attestation" TEXT,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierResearchCandidate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "candidateType" TEXT NOT NULL,
    "website" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "sourceObservedAt" TIMESTAMP(3) NOT NULL,
    "categories" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RESEARCH_CANDIDATE',
    "sourceHash" TEXT NOT NULL,
    "verificationNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SupplierResearchCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryZone" (
    "id" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "minDays" INTEGER NOT NULL,
    "maxDays" INTEGER NOT NULL,
    "supplierId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "fee" DECIMAL(12,2),

    CONSTRAINT "DeliveryZone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" "ProductCategory" NOT NULL,
    "subcategory" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "volumeTiers" TEXT,
    "stockQuantity" INTEGER NOT NULL DEFAULT 0,
    "minOrderQty" INTEGER NOT NULL DEFAULT 1,
    "leadTimeDays" INTEGER NOT NULL DEFAULT 1,
    "reorderPoint" INTEGER NOT NULL DEFAULT 10,
    "reorderQty" INTEGER NOT NULL DEFAULT 50,
    "avgDailyUsage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastCountedAt" TIMESTAMP(3),
    "aiForecast" TEXT,
    "unitOfMeasure" TEXT NOT NULL DEFAULT 'piece',
    "shelfLifeDays" INTEGER,
    "temperatureReq" TEXT,
    "images" TEXT,
    "specs" TEXT,
    "status" "ProductStatus" NOT NULL DEFAULT 'DRAFT',
    "publicationStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "isPublicReady" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "supplierId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "unitPrice" DECIMAL(12,2),
    "basePrice" DECIMAL(12,2),
    "pricingMode" "PricingMode" NOT NULL DEFAULT 'FIXED',
    "rfqThresholdQty" INTEGER,
    "source" "ProductSource" NOT NULL DEFAULT 'FIXTURE',
    "sourceProvider" TEXT,
    "sourceKey" TEXT,
    "unspsc" TEXT,
    "gtin" TEXT,
    "supplierSku" TEXT,
    "barcode" TEXT,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectorySource" (
    "id" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "permissionStatus" TEXT NOT NULL DEFAULT 'PERMISSION_UNKNOWN',
    "permissionNote" TEXT,
    "observedAt" TIMESTAMP(3) NOT NULL,
    "lastAttemptAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "refreshStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DirectorySource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectoryCandidate" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "sourceRecordKey" TEXT,
    "sourceFingerprint" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "searchText" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameAr" TEXT,
    "category" TEXT NOT NULL,
    "subcategory" TEXT,
    "description" TEXT,
    "attributes" JSONB NOT NULL,
    "unitOfMeasure" TEXT,
    "purchaseUnit" TEXT,
    "images" JSONB NOT NULL,
    "searchTerms" JSONB NOT NULL,
    "sourceSnapshot" JSONB NOT NULL,
    "reviewStatus" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "duplicateOfId" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DirectoryCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectoryProfile" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameAr" TEXT,
    "category" TEXT NOT NULL,
    "subcategory" TEXT,
    "description" TEXT,
    "attributes" JSONB NOT NULL,
    "unitOfMeasure" TEXT,
    "purchaseUnit" TEXT,
    "images" JSONB NOT NULL,
    "searchTerms" JSONB NOT NULL,
    "searchText" TEXT NOT NULL,
    "publicationStatus" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DirectoryProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductSeasonality" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "multiplier" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProductSeasonality_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'DRAFT',
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "deliveryDate" TIMESTAMP(3),
    "deliveryInstructions" TEXT,
    "hotelId" TEXT NOT NULL,
    "propertyId" TEXT,
    "outletId" TEXT,
    "supplierId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "etaSubmissionId" TEXT,
    "paymentGuaranteed" BOOLEAN NOT NULL DEFAULT false,
    "paymentGuaranteeMethod" TEXT,
    "paymentGuaranteeSetAt" TIMESTAMP(3),
    "checkoutGroupId" TEXT,
    "shippingMethod" TEXT,
    "estimatedDelivery" TIMESTAMP(3),
    "poNumber" TEXT,
    "costCenter" TEXT,
    "departmentId" TEXT,
    "procurementApprovalPolicyId" TEXT,
    "approvalPolicySnapshot" JSONB,
    "deliveryAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "subtotal" DECIMAL(12,2),
    "vatAmount" DECIMAL(12,2),
    "total" DECIMAL(12,2),
    "shippingCost" DECIMAL(12,2),
    "scheduledOrderId" TEXT,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "POJourneyEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT,
    "supplierId" TEXT,
    "carrierProfileId" TEXT,
    "factoringCompanyId" TEXT,
    "pillar" TEXT NOT NULL,
    "phase" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "actorId" TEXT,
    "fromStatus" TEXT,
    "toStatus" TEXT,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "evidenceHash" TEXT NOT NULL,
    "previousEventId" TEXT,
    "correlationId" TEXT NOT NULL,
    "slaDeadlineAt" TIMESTAMP(3),
    "slaBreachedAt" TIMESTAMP(3),
    "disclaimer" TEXT NOT NULL DEFAULT 'Restaurants for E-Marketing operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "POJourneyEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Opportunity" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "type" "OpportunityType" NOT NULL,
    "status" "OpportunityStatus" NOT NULL DEFAULT 'DETECTED',
    "title" TEXT NOT NULL,
    "description" TEXT,
    "evidence" JSONB,
    "baseline" DECIMAL(14,2),
    "currentValue" DECIMAL(14,2),
    "potentialImpact" DECIMAL(14,2),
    "confidence" DOUBLE PRECISION,
    "recommendedAction" TEXT,
    "affectedSupplierId" TEXT,
    "affectedProductId" TEXT,
    "affectedCategory" TEXT,
    "ownerId" TEXT,
    "resultingTransactionId" TEXT,
    "realizedResult" JSONB,
    "verificationState" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Opportunity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavingsLedger" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "opportunityId" TEXT,
    "type" "SavingsType" NOT NULL,
    "status" "SavingsStatus" NOT NULL DEFAULT 'POTENTIAL',
    "baseline" DECIMAL(14,2),
    "potentialSaving" DECIMAL(14,2),
    "expectedSaving" DECIMAL(14,2),
    "negotiatedAmount" DECIMAL(14,2),
    "realizedAmount" DECIMAL(14,2),
    "verifiedAmount" DECIMAL(14,2),
    "evidence" JSONB,
    "transactionId" TEXT,
    "supplierId" TEXT,
    "category" TEXT,
    "productId" TEXT,
    "ownerId" TEXT,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "disputeReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SavingsLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "receivedQuantity" INTEGER,
    "returnedQuantity" INTEGER DEFAULT 0,
    "returnReason" TEXT,
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "notes" TEXT,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "unitPrice" DECIMAL(12,2),
    "creditPrice" DECIMAL(12,2),
    "cashPrice" DECIMAL(12,2),
    "bufferRateBps" INTEGER NOT NULL DEFAULT 1200,
    "supplierConfirmedConversion" BOOLEAN NOT NULL DEFAULT false,
    "total" DECIMAL(12,2),

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderApproval" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "approverId" TEXT NOT NULL,
    "action" "ApprovalAction" NOT NULL,
    "reason" TEXT,
    "beforeState" TEXT,
    "afterState" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "OrderApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "etaUuid" TEXT,
    "etaStatus" "EtaStatus" NOT NULL DEFAULT 'PENDING',
    "digitalSignature" TEXT,
    "submissionLog" TEXT,
    "codeName" TEXT,
    "codeNameAr" TEXT,
    "description" TEXT,
    "descriptionAr" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "retentionReleaseDate" TIMESTAMP(3),
    "issueDate" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3),
    "paidDate" TIMESTAMP(3),
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "orderId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "consolidatedInvoiceId" TEXT,
    "factoringStatus" "FactoringStatus" NOT NULL DEFAULT 'NOT_FACTORABLE',
    "factoringCompanyId" TEXT,
    "acceleratedCashRate" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "supplierDiscountRate" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "cashDiscountDelta" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "platformFee" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "platformFeeRate" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "hotelAdminFeeRate" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "hotelAdminFeeAmount" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "taxInvoiceVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "subtotal" DECIMAL(12,2),
    "vatRate" DECIMAL(5,4),
    "vatAmount" DECIMAL(12,2),
    "total" DECIMAL(12,2),
    "returnedAmount" DECIMAL(12,2),
    "retentionRate" DECIMAL(5,4),
    "retentionAmount" DECIMAL(12,2),
    "netPayable" DECIMAL(12,2),

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EtaCredential" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "clientSecret" TEXT NOT NULL,
    "taxId" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'preprod',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "EtaCredential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EtaDeadLetterJob" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "error" TEXT NOT NULL,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 4,
    "nextRetryAt" TIMESTAMP(3) NOT NULL,
    "status" "EtaDeadLetterStatus" NOT NULL DEFAULT 'PENDING',
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "EtaDeadLetterJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthorityRule" (
    "id" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "category" TEXT,
    "supplierTier" TEXT,
    "hotelRiskTier" "HotelRiskTier",
    "hotelTier" "HotelTier",
    "requesterRole" "UserRole",
    "requiresPaymentGuarantee" BOOLEAN NOT NULL DEFAULT false,
    "requiresEtaValidation" BOOLEAN NOT NULL DEFAULT false,
    "requiresDualSignOff" BOOLEAN NOT NULL DEFAULT false,
    "action" "AuthorityAction" NOT NULL,
    "routeToRole" "UserRole",
    "hotelId" TEXT,
    "tenantId" TEXT,
    "name" TEXT,
    "description" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "minValue" DECIMAL(14,2),
    "maxValue" DECIMAL(14,2),

    CONSTRAINT "AuthorityRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpendRecord" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "hotelId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "category" "ProductCategory" NOT NULL,
    "orderCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "amount" DECIMAL(12,2),

    CONSTRAINT "SpendRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "actorId" TEXT,
    "actorRole" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "previousHash" TEXT,
    "hash" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "entityName" "EntityName",
    "entityUuid" TEXT,
    "actionType" "ActionType",
    "changes" JSONB,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NetworkTransaction" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "rootRfqId" TEXT,
    "orderId" TEXT,
    "invoiceId" TEXT,
    "status" "NetworkTransactionStatus" NOT NULL DEFAULT 'OPEN',
    "retentionClass" TEXT NOT NULL DEFAULT 'PROCUREMENT_TRANSACTION',
    "retentionUntil" TIMESTAMP(3),
    "finalizedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "archiveManifestHash" TEXT,
    "latestEventHash" TEXT,
    "eventCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "NetworkTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NetworkTransactionEvent" (
    "id" TEXT NOT NULL,
    "networkTransactionId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sourceEntityName" "EntityName",
    "sourceEntityId" TEXT NOT NULL,
    "eventType" "ActionType",
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" TEXT,
    "actorRole" TEXT,
    "verificationMethod" TEXT,
    "documentHash" TEXT,
    "payload" JSONB,
    "payloadHash" TEXT NOT NULL,
    "previousHash" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "supersedesEventId" TEXT,
    "auditLogId" TEXT,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "NetworkTransactionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FactoringCompany" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "taxId" TEXT NOT NULL,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "status" "FactoringCompanyStatus" NOT NULL DEFAULT 'ACTIVE',
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "referralCode" TEXT,
    "maxFacility" DECIMAL(14,2),

    CONSTRAINT "FactoringCompany_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditTransaction" (
    "id" TEXT NOT NULL,
    "type" "CreditTxnType" NOT NULL,
    "description" TEXT,
    "hotelId" TEXT NOT NULL,
    "factoringCompanyId" TEXT,
    "orderId" TEXT,
    "invoiceId" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "amount" DECIMAL(12,2),

    CONSTRAINT "CreditTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FactoringRequest" (
    "id" TEXT NOT NULL,
    "consolidatedInvoiceId" TEXT,
    "invoiceId" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "factoringCompanyId" TEXT NOT NULL,
    "status" "FactoringRequestStatus" NOT NULL DEFAULT 'PENDING',
    "riskScore" INTEGER DEFAULT 50,
    "riskTier" "RiskTier" NOT NULL DEFAULT 'MEDIUM',
    "disbursedAt" TIMESTAMP(3),
    "settledAt" TIMESTAMP(3),
    "maturityDate" TIMESTAMP(3),
    "hotelPaidAt" TIMESTAMP(3),
    "isNonRecourse" BOOLEAN NOT NULL DEFAULT true,
    "partnerResponse" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "requestedAmount" DECIMAL(12,2),
    "referralIdempotencyKey" TEXT,
    "advanceRate" DECIMAL(5,4),
    "discountRate" DECIMAL(5,4),
    "membershipDiscount" DECIMAL(5,4),
    "grossAmount" DECIMAL(12,2),
    "factoringFee" DECIMAL(12,2),
    "disbursedAmount" DECIMAL(12,2),
    "platformFee" DECIMAL(12,2),
    "platformFeeRate" DECIMAL(5,4),
    "resolvedCashEquivalent" DECIMAL(12,2),
    "resolvedBufferBps" INTEGER,
    "convertedToCash" BOOLEAN NOT NULL DEFAULT false,
    "bufferAmount" DECIMAL(12,2),
    "supplierConfirmedAt" TIMESTAMP(3),

    CONSTRAINT "FactoringRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoSubscription" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "plan" "InvoPlan" NOT NULL DEFAULT 'STARTER',
    "status" "InvoSubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "cancelledAt" TIMESTAMP(3),
    "lastBilledAt" TIMESTAMP(3),
    "nextBillingAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "monthlyFee" DECIMAL(12,2),

    CONSTRAINT "InvoSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentProcessing" (
    "id" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "hotelInvoiceId" TEXT,
    "tenantId" TEXT NOT NULL,
    "documentsCount" INTEGER NOT NULL DEFAULT 1,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "status" "DocProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "processedAt" TIMESTAMP(3),
    "etaSubmissionRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "processingFee" DECIMAL(12,2),
    "totalFee" DECIMAL(12,2),

    CONSTRAINT "DocumentProcessing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogisticsHub" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "city" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "address" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "type" "HubType" NOT NULL DEFAULT 'CONSOLIDATION',
    "operatingHours" TEXT,
    "contactPhone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "LogisticsHub_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trip" (
    "id" TEXT NOT NULL,
    "tripNumber" TEXT NOT NULL,
    "hubId" TEXT,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "vehiclePlate" TEXT,
    "scheduledDate" TIMESTAMP(3),
    "departureDate" TIMESTAMP(3),
    "arrivalDate" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "status" "TripStatus" NOT NULL DEFAULT 'SCHEDULED',
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Trip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripStop" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "orderId" TEXT,
    "tenantId" TEXT NOT NULL,
    "stopOrder" INTEGER NOT NULL,
    "stopNumber" INTEGER,
    "estimatedArrival" TIMESTAMP(3),
    "eta" TIMESTAMP(3),
    "actualArrival" TIMESTAMP(3),
    "arrivedAt" TIMESTAMP(3),
    "status" "StopStatus" NOT NULL DEFAULT 'PENDING',
    "podPhotoUrl" TEXT,
    "signatureUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "TripStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Outlet" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "OutletType" NOT NULL DEFAULT 'KITCHEN',
    "propertyId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "managerName" TEXT,
    "managerPhone" TEXT,
    "operatingHours" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Outlet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierAudit" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "auditorName" TEXT NOT NULL,
    "auditDate" TIMESTAMP(3) NOT NULL,
    "score" INTEGER,
    "status" "AuditStatus" NOT NULL DEFAULT 'PENDING',
    "coldChainCompliant" BOOLEAN,
    "haccpCertified" BOOLEAN,
    "onSiteVisited" BOOLEAN,
    "labTested" BOOLEAN,
    "reportUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SupplierAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "category" "DocCategory" NOT NULL DEFAULT 'OTHER',
    "uploadedBy" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "paymentNumber" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "method" "PaymentMethod" NOT NULL DEFAULT 'BANK_TRANSFER',
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "invoiceId" TEXT,
    "hotelId" TEXT NOT NULL,
    "paidAt" TIMESTAMP(3),
    "referenceCode" TEXT,
    "metadata" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "amount" DECIMAL(12,2),

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentTransaction" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT,
    "gatewayRef" TEXT NOT NULL,
    "transactionType" TEXT DEFAULT 'PAYOUT',
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "observedMethod" TEXT,
    "metadata" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "amount" DECIMAL(12,2),

    CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditFacility" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "factoringCompanyId" TEXT,
    "status" "CreditFacilityStatus" NOT NULL DEFAULT 'PENDING',
    "approvedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "limit" DECIMAL(14,2),
    "utilized" DECIMAL(12,2),
    "interestRate" DECIMAL(5,4),

    CONSTRAINT "CreditFacility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsolidatedOrder" (
    "id" TEXT NOT NULL,
    "hubId" TEXT NOT NULL,
    "tripId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "deliveryDate" TIMESTAMP(3),
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "totalValue" DECIMAL(12,2),

    CONSTRAINT "ConsolidatedOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsolidatedInvoice" (
    "id" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "status" "ConsolidatedStatus" NOT NULL DEFAULT 'DRAFT',
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "paidDate" TIMESTAMP(3),
    "hotelId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "subtotal" DECIMAL(12,2),
    "vatAmount" DECIMAL(12,2),
    "total" DECIMAL(12,2),
    "hotelAdminFeeAmount" DECIMAL(12,2),
    "hotelAdminFeeRate" DECIMAL(5,4),

    CONSTRAINT "ConsolidatedInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotelSupplier" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "isShell" BOOLEAN NOT NULL DEFAULT true,
    "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activatedAt" TIMESTAMP(3),
    "tenantId" TEXT NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "HotelSupplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL,
    "entryNumber" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "lines" TEXT NOT NULL,
    "status" "JournalStatus" NOT NULL DEFAULT 'POSTED',
    "hotelId" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "totalDebit" DECIMAL(14,2),
    "totalCredit" DECIMAL(14,2),

    CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventorySnapshot" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "stockLevel" INTEGER NOT NULL,
    "projectedDays" DOUBLE PRECISION NOT NULL,
    "aiSuggestion" TEXT,
    "occupancyRate" DOUBLE PRECISION,
    "consumptionRate" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "InventorySnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhysicalInventoryCount" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "countedById" TEXT NOT NULL,
    "clientSubmissionId" TEXT NOT NULL,
    "observedQuantity" INTEGER NOT NULL,
    "barcode" TEXT,
    "capturedAt" TIMESTAMP(3) NOT NULL,
    "status" "PhysicalCountStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "PhysicalInventoryCount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierStock" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "productId" TEXT,
    "sku" TEXT NOT NULL,
    "barcode" TEXT,
    "gtin" TEXT,
    "supplierSku" TEXT NOT NULL,
    "unspsc" TEXT,
    "quantity" INTEGER NOT NULL,
    "unitOfMeasure" TEXT NOT NULL,
    "location" TEXT,
    "remarks" TEXT,
    "source" TEXT NOT NULL DEFAULT 'EXCEL',
    "status" TEXT NOT NULL DEFAULT 'VERIFIED',
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cart" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" TEXT NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Cart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartItem" (
    "id" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "unitPrice" DECIMAL(12,2),
    "total" DECIMAL(12,2),

    CONSTRAINT "CartItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Competitor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "website" TEXT,
    "logoUrl" TEXT,
    "type" "CompetitorType" NOT NULL,
    "marketFocus" TEXT NOT NULL,
    "vertical" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "pricing" TEXT,
    "feeStructure" TEXT,
    "merchantCount" INTEGER,
    "supplierCount" INTEGER,
    "geoCoverage" TEXT,
    "features" TEXT,
    "strengths" TEXT,
    "weaknesses" TEXT,
    "funding" TEXT,
    "totalRaised" TEXT,
    "status" "CompetitorStatus" NOT NULL DEFAULT 'ACTIVE',
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Competitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketInsight" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "InsightCategory" NOT NULL,
    "summary" TEXT NOT NULL,
    "detail" TEXT,
    "sourceUrl" TEXT,
    "sourceName" TEXT,
    "publishedAt" TIMESTAMP(3),
    "confidence" INTEGER NOT NULL DEFAULT 80,
    "impactScore" INTEGER NOT NULL DEFAULT 50,
    "competitorId" TEXT,
    "discoveredBy" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "MarketInsight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeatureProposal" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "FeatureCategory" NOT NULL,
    "targetActor" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "solution" TEXT NOT NULL,
    "complexity" "Complexity" NOT NULL DEFAULT 'MEDIUM',
    "impact" "Impact" NOT NULL DEFAULT 'MEDIUM',
    "effortWeeks" DOUBLE PRECISION,
    "gapAddressed" TEXT,
    "moatScore" INTEGER NOT NULL DEFAULT 50,
    "revenuePotential" TEXT,
    "status" "ProposalStatus" NOT NULL DEFAULT 'PROPOSED',
    "proposedBy" TEXT NOT NULL,
    "votes" INTEGER NOT NULL DEFAULT 0,
    "relatedCompetitorIds" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FeatureProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentRun" (
    "id" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "taskName" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "agentName" TEXT NOT NULL,
    "status" "AgentRunStatus" NOT NULL DEFAULT 'PENDING',
    "output" TEXT,
    "findings" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "parentRunId" TEXT,
    "childRunIds" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "AgentRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SwarmJob" (
    "id" TEXT NOT NULL,
    "queueName" TEXT NOT NULL,
    "jobType" TEXT NOT NULL,
    "jobName" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "context" TEXT,
    "status" "SwarmJobStatus" NOT NULL DEFAULT 'PENDING',
    "priority" INTEGER NOT NULL DEFAULT 5,
    "assignedAgent" TEXT,
    "squad" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "output" TEXT,
    "findings" TEXT,
    "error" TEXT,
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" TIMESTAMP(3),
    "approvedBy" TEXT,
    "approvalReason" TEXT,
    "memoryRefs" TEXT,
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "parentJobId" TEXT,
    "childJobIds" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SwarmJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SwarmMemory" (
    "id" TEXT NOT NULL,
    "memoryType" "MemoryType" NOT NULL,
    "category" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "vector" TEXT,
    "metadata" TEXT,
    "agentId" TEXT NOT NULL,
    "agentName" TEXT NOT NULL,
    "jobId" TEXT,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "expiresAt" TIMESTAMP(3),
    "accessCount" INTEGER NOT NULL DEFAULT 0,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SwarmMemory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "entityType" "LeadType" NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "website" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "city" TEXT,
    "governorate" TEXT,
    "address" TEXT,
    "tier" "LeadTier" NOT NULL DEFAULT 'UNRATED',
    "starRating" INTEGER,
    "roomCount" INTEGER,
    "category" TEXT,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "discoveredBy" TEXT NOT NULL,
    "enrichment" TEXT,
    "trustSignals" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'DISCOVERED',
    "priority" INTEGER NOT NULL DEFAULT 5,
    "lastContactAt" TIMESTAMP(3),
    "contactCount" INTEGER NOT NULL DEFAULT 0,
    "responseCount" INTEGER NOT NULL DEFAULT 0,
    "convertedAt" TIMESTAMP(3),
    "convertedToId" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "dataClassification" "DataClassification" NOT NULL DEFAULT 'SEED_DEMO',
    "retrievalTimestamp" TIMESTAMP(3),
    "rawEvidence" TEXT,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutreachLog" (
    "id" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "messageType" TEXT NOT NULL,
    "subject" TEXT,
    "body" TEXT,
    "leadId" TEXT,
    "leadName" TEXT,
    "recipientEmail" TEXT,
    "recipientPhone" TEXT,
    "sentByAgent" TEXT NOT NULL,
    "agentName" TEXT NOT NULL,
    "jobId" TEXT,
    "autoSent" BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "status" "OutreachStatus" NOT NULL DEFAULT 'DRAFT',
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "bounceReason" TEXT,
    "optInVerified" BOOLEAN NOT NULL DEFAULT false,
    "unsubscribeToken" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "OutreachLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SwarmEvent" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "severity" "EventSeverity" NOT NULL DEFAULT 'INFO',
    "squad" TEXT,
    "agentId" TEXT,
    "jobId" TEXT,
    "leadId" TEXT,
    "message" TEXT NOT NULL,
    "payload" TEXT,
    "alertSent" BOOLEAN NOT NULL DEFAULT false,
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SwarmEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelHealth" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" "ModelStatus" NOT NULL DEFAULT 'HEALTHY',
    "failCount" INTEGER NOT NULL DEFAULT 0,
    "lastFailureAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "totalCalls" INTEGER NOT NULL DEFAULT 0,
    "successRate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isFallback" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "avgLatencyMs" DECIMAL(12,2),

    CONSTRAINT "ModelHealth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailVerificationToken" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "EmailVerificationToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "family" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "replacedBy" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserAddress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "UserAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "title" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "model" TEXT,
    "tokensUsed" INTEGER,
    "latencyMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "messagesToday" INTEGER NOT NULL DEFAULT 0,
    "tokensToday" INTEGER NOT NULL DEFAULT 0,
    "messagesTotal" INTEGER NOT NULL DEFAULT 0,
    "tokensTotal" INTEGER NOT NULL DEFAULT 0,
    "quotaResetAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "plan" "AiPlan" NOT NULL DEFAULT 'FREE',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "AiUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductReview" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "comment" TEXT,
    "images" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "helpful" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProductReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SampleRequest" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hotelId" TEXT,
    "status" "SampleStatus" NOT NULL DEFAULT 'PENDING',
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT,
    "deliveryAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SampleRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WaitingListEntry" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'beta-launch',
    "status" "WaitingListStatus" NOT NULL DEFAULT 'PENDING',
    "referrer" TEXT,
    "notes" TEXT,
    "invitedAt" TIMESTAMP(3),
    "convertedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "WaitingListEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialCampaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "objective" "CampaignObjective" NOT NULL,
    "targetRoles" TEXT[],
    "platforms" "SocialPlatform"[],
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "contentStrategy" TEXT,
    "metrics" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "budgetEgp" DECIMAL(14,2),

    CONSTRAINT "SocialCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialPost" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "content" TEXT NOT NULL,
    "mediaUrls" TEXT,
    "hashtags" TEXT,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "status" "PostStatus" NOT NULL DEFAULT 'DRAFT',
    "engagement" TEXT,
    "swarmJobId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SocialPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialAudience" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "platforms" "SocialPlatform"[],
    "roles" TEXT[],
    "locations" TEXT[],
    "interests" TEXT[],
    "estimatedReach" INTEGER,
    "campaignIds" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SocialAudience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompassReading" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "marketDirection" TEXT NOT NULL DEFAULT 'STABLE',
    "confidence" INTEGER NOT NULL DEFAULT 60,
    "priceVelocity" TEXT,
    "paymentDynamics" TEXT,
    "macroIndicators" TEXT,
    "platformMetrics" TEXT,
    "alerts" TEXT,
    "pricingAdjustments" TEXT,
    "creditRecommendations" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CompassReading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditLineApplication" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "hotelName" TEXT NOT NULL,
    "brand" TEXT,
    "properties" INTEGER,
    "rooms" INTEGER,
    "governorate" TEXT,
    "address" TEXT,
    "crNumber" TEXT NOT NULL,
    "taxId" TEXT NOT NULL,
    "tourismLicense" TEXT,
    "gmName" TEXT,
    "gmPhone" TEXT,
    "gmEmail" TEXT,
    "cfoName" TEXT,
    "cfoPhone" TEXT,
    "avgPaymentDays" DOUBLE PRECISION,
    "propertyDeed" BOOLEAN NOT NULL DEFAULT false,
    "bankGuarantee" BOOLEAN NOT NULL DEFAULT false,
    "personalGuarantee" BOOLEAN NOT NULL DEFAULT false,
    "equipmentCollateral" BOOLEAN NOT NULL DEFAULT false,
    "creditScore" INTEGER,
    "aiAnalysisReport" TEXT,
    "aiRiskFlags" TEXT,
    "factoringCompanyId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectedReason" TEXT,
    "documents" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "annualRevenue" DECIMAL(14,2),
    "netProfit" DECIMAL(14,2),
    "totalAssets" DECIMAL(14,2),
    "currentAssets" DECIMAL(14,2),
    "totalLiabilities" DECIMAL(14,2),
    "currentLiabilities" DECIMAL(14,2),
    "bankBalance" DECIMAL(14,2),
    "monthlyPurchases" DECIMAL(14,2),
    "existingDebt" DECIMAL(14,2),
    "depositAmount" DECIMAL(14,2),
    "recommendedLimit" DECIMAL(14,2),
    "approvedLimit" DECIMAL(14,2),
    "approvedInterestRate" DECIMAL(5,4),

    CONSTRAINT "CreditLineApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "discountType" "PromoType" NOT NULL,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "tenantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "value" DECIMAL(12,2),

    CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dispute" (
    "id" TEXT NOT NULL,
    "disputeNumber" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "evidenceUrls" TEXT,
    "status" "DisputeStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "liability" "LiabilityAssignment",
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "amountDisputed" DECIMAL(12,2),

    CONSTRAINT "Dispute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadCapture" (
    "id" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "sector" "UserSector" NOT NULL,
    "role" TEXT,
    "message" TEXT,
    "source" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "LeadCapture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "consentType" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "consentVersion" TEXT NOT NULL,
    "dataCategories" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "status" "ConsentStatus" NOT NULL DEFAULT 'GRANTED',
    "withdrawnAt" TIMESTAMP(3),
    "withdrawalReason" TEXT,
    "hash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "legalBasis" "ConsentLegalBasis" NOT NULL DEFAULT 'EXPLICIT_CONSENT',
    "legalBasisReference" TEXT,
    "processingPurposes" TEXT NOT NULL DEFAULT 'NOT_SPECIFIED',
    "retentionPeriodDays" INTEGER,
    "hotelJurisdiction" TEXT,

    CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FunderReadinessCheck" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platformRole" "PlatformRole" NOT NULL,
    "route" TEXT NOT NULL,
    "checklistVersion" TEXT NOT NULL DEFAULT 'v1',
    "egyptianBusiness" BOOLEAN NOT NULL,
    "etaEnrolled" BOOLEAN NOT NULL,
    "etaFirstInvoiceAt" TIMESTAMP(3),
    "etaSalesT12M" DECIMAL(14,2),
    "verdict" TEXT NOT NULL DEFAULT 'NOT_YET',
    "verdictReasons" TEXT NOT NULL DEFAULT '[]',
    "consentRecordId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CHECKLIST_STARTED',
    "handedOffAt" TIMESTAMP(3),
    "memberConfirmedAt" TIMESTAMP(3),
    "memberReference" TEXT,
    "resultStatus" TEXT,
    "resultNote" TEXT,
    "resultRecordedAt" TIMESTAMP(3),
    "resultRecordedBy" TEXT,
    "verifiedOnboardingAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FunderReadinessCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OlivCreditFacility" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "olivFacilityId" TEXT NOT NULL,
    "settlementDays" INTEGER NOT NULL DEFAULT 90,
    "status" "OlivFacilityStatus" NOT NULL DEFAULT 'ACTIVE',
    "approvedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "olivRiskScore" INTEGER,
    "olivRiskTier" TEXT,
    "paymentSchedule" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "creditLimitEgp" DECIMAL(14,2),
    "utilizedEgp" DECIMAL(14,2),
    "availableEgp" DECIMAL(14,2),
    "interestRate" DECIMAL(5,4),
    "advanceRate" DECIMAL(5,4),
    "discountRate" DECIMAL(5,4),

    CONSTRAINT "OlivCreditFacility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OlivSyncLog" (
    "id" TEXT NOT NULL,
    "direction" "SyncDirection" NOT NULL,
    "eventType" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "payload" TEXT,
    "response" TEXT,
    "httpStatus" INTEGER,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "error" TEXT,
    "idempotencyKey" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "OlivSyncLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FactoringTransaction" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "etaUuid" TEXT NOT NULL,
    "supplierTaxId" TEXT NOT NULL,
    "hotelTaxId" TEXT NOT NULL,
    "referralTokenSignature" TEXT NOT NULL,
    "referralTokenPayload" TEXT NOT NULL,
    "referralTokenGeneratedAt" TIMESTAMP(3) NOT NULL,
    "referralTokenExpiresAt" TIMESTAMP(3) NOT NULL,
    "olivTransactionId" TEXT NOT NULL,
    "olivReferenceNumber" TEXT,
    "payoutStatus" TEXT NOT NULL,
    "disbursementDate" TIMESTAMP(3) NOT NULL,
    "expectedSettlementDate" TIMESTAMP(3) NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL,
    "callbackTimestamp" TIMESTAMP(3) NOT NULL,
    "rawCallback" JSONB,
    "commissionStatus" TEXT DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "disbursedAmount" DECIMAL(12,2),
    "factoringFee" DECIMAL(12,2),
    "advanceRate" DECIMAL(5,4),
    "platformFeeRate" DECIMAL(5,4),
    "platformFeeAmount" DECIMAL(12,2),
    "netDisbursement" DECIMAL(12,2),
    "commissionRate" DECIMAL(5,4),
    "commissionAmount" DECIMAL(12,2),

    CONSTRAINT "FactoringTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OlivOnboardingAudit" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "supplierTaxId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL DEFAULT 'HOTELSVENDORS_GLOBAL_001',
    "attributionType" TEXT NOT NULL DEFAULT 'permanent_origin_account',
    "attributionSource" TEXT NOT NULL DEFAULT 'HOTELSVENDORS_PLUGIN_V1',
    "commissionAgreementId" TEXT NOT NULL,
    "olivUserId" TEXT,
    "olivStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "olivKycSubmittedAt" TIMESTAMP(3),
    "olivKycApprovedAt" TIMESTAMP(3),
    "olivCreditApprovedAt" TIMESTAMP(3),
    "prefillDataHash" TEXT,
    "prefillDataSize" INTEGER,
    "olivAcknowledgedAt" TIMESTAMP(3),
    "olivAcknowledgedVia" TEXT,
    "olivAcknowledgmentRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "OlivOnboardingAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AISubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tier" TEXT NOT NULL DEFAULT 'FREE',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "monthlyCredits" INTEGER NOT NULL,
    "monthlyPrice" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "paymentReference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "AISubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AITokenUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "feature" TEXT NOT NULL,
    "creditsCost" INTEGER NOT NULL,
    "tokensInput" INTEGER NOT NULL DEFAULT 0,
    "tokensOutput" INTEGER NOT NULL DEFAULT 0,
    "taskComplexity" TEXT NOT NULL DEFAULT 'simple',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "AITokenUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerEntry" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "entryType" TEXT NOT NULL,
    "account" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "reference" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "amount" DECIMAL(12,2),

    CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForecastAccuracy" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "forecastDate" TIMESTAMP(3) NOT NULL,
    "predictedQty" DOUBLE PRECISION NOT NULL,
    "actualQty" DOUBLE PRECISION,
    "accuracyPercent" DOUBLE PRECISION,
    "seasonPeak" BOOLEAN NOT NULL DEFAULT false,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ForecastAccuracy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditNote" (
    "id" TEXT NOT NULL,
    "uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "returnId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "senderUserId" TEXT,
    "senderRole" TEXT,
    "body" TEXT NOT NULL,
    "attachments" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageThread" (
    "id" TEXT NOT NULL,
    "uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" TEXT NOT NULL,
    "entityName" "EntityName" NOT NULL,
    "entityId" TEXT NOT NULL,
    "subject" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "subject" TEXT,
    "body" TEXT,
    "readAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "type" "NotificationType" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentTerm" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "code" "PaymentTermsCode" NOT NULL DEFAULT 'NET_30',
    "label" TEXT NOT NULL,
    "days" INTEGER NOT NULL DEFAULT 30,
    "interestRate" DECIMAL(5,4),
    "lateFeePct" DECIMAL(5,4),
    "graceDays" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PaymentTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductTierPrice" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "minQty" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "ProductTierPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReturnRequest" (
    "id" TEXT NOT NULL,
    "uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "invoiceId" TEXT,
    "reason" "ReturnReason" NOT NULL,
    "status" "ReturnStatus" NOT NULL DEFAULT 'REQUESTED',
    "requestedQty" INTEGER NOT NULL,
    "approvedQty" INTEGER,
    "amount" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "ReturnRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoodsReceiptNote" (
    "id" TEXT NOT NULL,
    "grnNumber" TEXT NOT NULL,
    "status" "GrnStatus" NOT NULL DEFAULT 'PENDING',
    "orderId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receivedById" TEXT,
    "warehouseLocation" TEXT,
    "deliveryNoteRef" TEXT,
    "vehiclePlate" TEXT,
    "notes" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inspectedAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "quantityVarianceAcceptedAt" TIMESTAMP(3),
    "quantityVarianceAcceptedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "shipmentId" TEXT,
    "idempotencyKey" TEXT,

    CONSTRAINT "GoodsReceiptNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrnLineItem" (
    "id" TEXT NOT NULL,
    "grnId" TEXT NOT NULL,
    "orderItemId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "orderedQuantity" INTEGER NOT NULL,
    "receivedQuantity" INTEGER NOT NULL,
    "acceptedQuantity" INTEGER NOT NULL,
    "rejectedQuantity" INTEGER NOT NULL DEFAULT 0,
    "rejectionReason" TEXT,
    "batchNumber" TEXT,
    "expiryDate" TIMESTAMP(3),
    "conditionNotes" TEXT,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "GrnLineItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Workspace" (
    "id" TEXT NOT NULL,
    "uuid" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformSettings" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "platformFeeRate" DECIMAL(5,2) NOT NULL DEFAULT 2.5,
    "minOrderFee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "maxOrderFee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "supplierTierBRate" DECIMAL(5,2) NOT NULL DEFAULT 2.5,
    "supplierTierARate" DECIMAL(5,2) NOT NULL DEFAULT 2.0,
    "supplierTierSRate" DECIMAL(5,2) NOT NULL DEFAULT 1.5,
    "referralEnabled" BOOLEAN NOT NULL DEFAULT true,
    "refereeDiscountPct" DECIMAL(5,2) NOT NULL DEFAULT 5.0,
    "referrerBonusEgp" DECIMAL(12,2) NOT NULL DEFAULT 500.00,
    "maxReferralUses" INTEGER NOT NULL DEFAULT 50,
    "payoutDay" INTEGER NOT NULL DEFAULT 15,
    "payoutCurrency" TEXT NOT NULL DEFAULT 'EGP',
    "autoPayoutEnabled" BOOLEAN NOT NULL DEFAULT false,
    "minPayoutThreshold" DECIMAL(12,2) NOT NULL DEFAULT 1000.00,
    "bankName" TEXT,
    "bankAccountName" TEXT,
    "bankAccountNumber" TEXT,
    "bankIban" TEXT,
    "bankSwiftCode" TEXT,
    "bankBranch" TEXT,

    CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingCampaign" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "budgetEgyptianPounds" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "targetAudience" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "content" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketingCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentSchedule" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "tenantId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialAccount" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "pageName" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoPartner" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'unknown',
    "taxId" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "contactName" TEXT,
    "address" TEXT,
    "categories" TEXT[],
    "documents" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'pending_review',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewerNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvoPartner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicket" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userName" TEXT NOT NULL,
    "userEmail" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "SupportTicketCategory" NOT NULL,
    "priority" "SupportTicketPriority" NOT NULL,
    "status" "SupportTicketStatus" NOT NULL DEFAULT 'OPEN',
    "agentResponse" TEXT,
    "adminNotes" TEXT,
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledOrder" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "propertyId" TEXT,
    "outletId" TEXT,
    "supplierId" TEXT NOT NULL,
    "frequency" "ScheduleFrequency" NOT NULL,
    "cronExpression" TEXT,
    "nextRunAt" TIMESTAMP(3) NOT NULL,
    "lastRunAt" TIMESTAMP(3),
    "status" "ScheduleStatus" NOT NULL DEFAULT 'ACTIVE',
    "name" TEXT NOT NULL,
    "notes" TEXT,
    "autoSubmit" BOOLEAN NOT NULL DEFAULT false,
    "maxOrderValue" DECIMAL(14,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ScheduledOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledOrderItem" (
    "id" TEXT NOT NULL,
    "scheduledOrderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduledOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "PushToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryReconciliation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "propertyId" TEXT,
    "period" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "status" "ReconciliationStatus" NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "InventoryReconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReconciliationLineItem" (
    "id" TEXT NOT NULL,
    "reconciliationId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "beginningQuantity" INTEGER NOT NULL,
    "endingQuantity" INTEGER NOT NULL,
    "receivedQuantity" INTEGER NOT NULL DEFAULT 0,
    "consumedQuantity" INTEGER NOT NULL DEFAULT 0,
    "wasteQuantity" INTEGER NOT NULL DEFAULT 0,
    "varianceQuantity" INTEGER NOT NULL DEFAULT 0,
    "varianceReason" TEXT,
    "unitCost" DECIMAL(12,2),
    "totalValue" DECIMAL(14,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReconciliationLineItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RfqRequest" (
    "id" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "productId" TEXT,
    "contractBaselineId" TEXT,
    "supplierId" TEXT,
    "catalogItemId" TEXT,
    "catalogStagingItemId" TEXT,
    "itemName" TEXT,
    "unitOfMeasure" TEXT,
    "deliveryLocation" TEXT,
    "matchingStatus" TEXT NOT NULL DEFAULT 'QUEUED',
    "baselineId" TEXT,
    "normalizedItemKey" TEXT,
    "packDescription" TEXT,
    "requestedQty" INTEGER NOT NULL,
    "targetPrice" DECIMAL(12,2),
    "deliveryTimeline" TEXT,
    "specialReq" TEXT,
    "notes" TEXT,
    "responseDeadline" TIMESTAMP(3),
    "procurementMethod" TEXT NOT NULL DEFAULT 'SEALED_RFQ',
    "exceptionReason" TEXT,
    "status" "RfqStatus" NOT NULL DEFAULT 'PENDING',
    "estimatedResponse" TEXT,
    "webhookPayload" TEXT,
    "webhookResponse" TEXT,
    "idempotencyKey" TEXT,
    "tenantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "RfqRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogTaxonomy" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "parentId" TEXT,
    "depth" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogTaxonomy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogImportBatch" (
    "id" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "attributionSource" TEXT NOT NULL,
    "accessPolicy" TEXT NOT NULL,
    "sourceChecksum" TEXT NOT NULL,
    "status" "CatalogImportStatus" NOT NULL DEFAULT 'UPLOADED',
    "submittedById" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rowCount" INTEGER NOT NULL DEFAULT 0,
    "acceptedCount" INTEGER NOT NULL DEFAULT 0,
    "rejectedCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogStagingItem" (
    "id" TEXT NOT NULL,
    "importBatchId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "itemNameAr" TEXT,
    "normalizedKey" TEXT NOT NULL,
    "technicalSpecs" JSONB NOT NULL,
    "imageUrls" TEXT[],
    "imageRightsStatus" TEXT NOT NULL,
    "defaultMoq" INTEGER NOT NULL,
    "estimatedPriceEgp" DECIMAL(14,2),
    "egsCode" TEXT NOT NULL,
    "taxCodeScheme" "CatalogTaxCodeScheme" NOT NULL,
    "attributionSource" TEXT NOT NULL,
    "sourceRecordKey" TEXT,
    "sourceObservedAt" TIMESTAMP(3) NOT NULL,
    "status" "CatalogReferenceStatus" NOT NULL DEFAULT 'STAGED',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CatalogStagingItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RfqSupplierAccess" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "hotelTenantId" TEXT NOT NULL,
    "supplierTenantId" TEXT NOT NULL,
    "productId" TEXT,
    "grantedById" TEXT,
    "respondedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RfqSupplierAccess_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContractRateBaseline" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "rateQuantity" INTEGER NOT NULL,
    "deliveryFee" DECIMAL(12,2),
    "taxAmount" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "sourceReference" TEXT NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL,
    "validUntil" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ContractRateBaseline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcurementQuote" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "productId" TEXT,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "creditPrice" DECIMAL(12,2),
    "cashPrice" DECIMAL(12,2),
    "bufferRateBps" INTEGER NOT NULL DEFAULT 1200,
    "supplierConfirmedConversion" BOOLEAN NOT NULL DEFAULT false,
    "factoringDecision" TEXT NOT NULL DEFAULT 'PENDING',
    "factoringDecisionReason" TEXT,
    "factoringBlockedGate" TEXT,
    "factoringAllowedAt" TIMESTAMP(3),
    "quantity" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "leadTimeDays" INTEGER,
    "deliveryFee" DECIMAL(12,2),
    "taxAmount" DECIMAL(12,2),
    "validUntil" TIMESTAMP(3),
    "notes" TEXT,
    "status" "QuoteStatus" NOT NULL DEFAULT 'SUBMITTED',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProcurementQuote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OnboardingProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "platformRole" "PlatformRole" NOT NULL,
    "overallStatus" "OnboardingStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "completedAt" TIMESTAMP(3),
    "stepState" JSONB,
    "eligibilityStatus" TEXT DEFAULT 'PENDING',
    "authoritySignedAt" TIMESTAMP(3),
    "authoritySignedBy" TEXT,
    "authoritySignature" TEXT,
    "authorityReceiptId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "OnboardingProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthorityReceipt" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platformRole" "PlatformRole" NOT NULL,
    "signerName" TEXT NOT NULL,
    "signerEmail" TEXT NOT NULL,
    "signerTitle" TEXT,
    "statement" TEXT NOT NULL,
    "receiptHash" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuthorityReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CarrierProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "address" TEXT,
    "taxId" TEXT,
    "vehicleCount" INTEGER NOT NULL DEFAULT 1,
    "zones" TEXT[],
    "vehicleTypes" TEXT[],
    "maxWeight" DOUBLE PRECISION,
    "temperatureControlled" BOOLEAN NOT NULL DEFAULT false,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "status" "CarrierStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "insuranceExpiry" TIMESTAMP(3),
    "licenseExpiry" TIMESTAMP(3),
    "documents" TEXT[],
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CarrierProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shipment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderIds" TEXT[],
    "corridor" TEXT NOT NULL,
    "truckType" TEXT NOT NULL,
    "vehicleNumber" TEXT,
    "driverName" TEXT,
    "driverMobile" TEXT,
    "originHub" TEXT NOT NULL,
    "destinationHub" TEXT NOT NULL,
    "dispatchDate" TIMESTAMP(3),
    "estimatedArrival" TIMESTAMP(3),
    "totalWeightKg" DOUBLE PRECISION,
    "orderCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PLANNED',
    "waybillId" TEXT,
    "qrCode" TEXT,
    "savingsPercent" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),
    "assignmentId" TEXT,

    CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CarrierOrderAssignment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "carrierProfileId" TEXT NOT NULL,
    "hotelTenantId" TEXT NOT NULL,
    "carrierTenantId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ASSIGNED',
    "assignedById" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "driverName" TEXT,
    "driverPhone" TEXT,
    "vehiclePlate" TEXT,
    "deliveryEvidence" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CarrierOrderAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CorridorRoute" (
    "id" TEXT NOT NULL,
    "corridorName" TEXT NOT NULL,
    "scheduleDays" TEXT[],
    "truckTypes" TEXT[],
    "originHubs" TEXT[],
    "destinationHubs" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "baseRateEgp" DOUBLE PRECISION,
    "perKgRateEgp" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CorridorRoute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DockSlot" (
    "id" TEXT NOT NULL,
    "slotId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "hotelName" TEXT,
    "date" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "orderId" TEXT,
    "carrierName" TEXT,
    "driverName" TEXT,
    "vehicleNumber" TEXT,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "geofenceAlert" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DockSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsumptionForecast" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "monthNum" INTEGER NOT NULL,
    "occupancyRate" DOUBLE PRECISION NOT NULL,
    "avgDailyConsumption" DOUBLE PRECISION NOT NULL,
    "totalConsumption" DOUBLE PRECISION NOT NULL,
    "monthlyForecast" DOUBLE PRECISION NOT NULL,
    "forecastAccuracy" DOUBLE PRECISION,
    "consumptionPerRoom" DOUBLE PRECISION NOT NULL,
    "consumptionPerOccupiedRoom" DOUBLE PRECISION NOT NULL,
    "trendDirection" TEXT NOT NULL DEFAULT 'STABLE',
    "seasonalityFactor" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsumptionForecast_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVariation" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "variantType" TEXT NOT NULL,
    "variantValue" TEXT NOT NULL,
    "unitPrice" DECIMAL(12,2),
    "stockQuantity" INTEGER NOT NULL DEFAULT 0,
    "minOrderQty" INTEGER NOT NULL DEFAULT 1,
    "barcode" TEXT,
    "weight" DOUBLE PRECISION,
    "dimensions" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProductVariation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "sourceReference" TEXT,
    "rawEvidenceHash" TEXT,
    "extractedFact" TEXT,
    "entityId" TEXT,
    "entityName" TEXT,
    "entityUuid" TEXT,
    "provenanceClass" "EvidenceClass" NOT NULL DEFAULT 'OBSERVED',
    "confidenceScore" DOUBLE PRECISION,
    "retrievalTimestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "auditLogId" TEXT,
    "status" "EvidenceStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "EvidenceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntelligenceEdge" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "relatedEntityId" TEXT NOT NULL,
    "relationshipType" TEXT NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validTo" TIMESTAMP(3),
    "confidence" DOUBLE PRECISION,
    "auditLogId" TEXT,
    "provenanceClass" "EvidenceClass" NOT NULL DEFAULT 'OBSERVED',
    "entityUuid" UUID DEFAULT gen_random_uuid(),
    "status" TEXT DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "IntelligenceEdge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpendUploadRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sourceType" "SpendSourceType" NOT NULL,
    "rawData" JSONB NOT NULL,
    "normalizedDate" TIMESTAMP(3),
    "supplierId" TEXT,
    "supplierName" TEXT NOT NULL DEFAULT 'Unknown',
    "productId" TEXT,
    "productName" TEXT,
    "sku" TEXT,
    "category" TEXT,
    "quantity" INTEGER,
    "unitPrice" DECIMAL(12,2),
    "totalAmount" DECIMAL(12,2),
    "poNumber" TEXT,
    "invoiceNumber" TEXT,
    "resolutionStatus" "SpendResolutionStatus" NOT NULL DEFAULT 'UNRESOLVED',
    "resolutionNotes" TEXT,
    "opportunityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SpendUploadRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotelEInvoiceImport" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceReference" TEXT NOT NULL,
    "payloadSummary" JSONB NOT NULL,
    "recordCount" INTEGER NOT NULL DEFAULT 0,
    "successfulCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "status" "ImportStatus" NOT NULL DEFAULT 'PENDING',
    "errorSummary" TEXT,
    "importedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "HotelEInvoiceImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierListIngestion" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelEInvoiceImportId" TEXT NOT NULL,
    "supplierName" TEXT NOT NULL,
    "supplierTaxId" TEXT,
    "productName" TEXT NOT NULL,
    "productCategory" TEXT,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "sourceLineItemId" TEXT,
    "matchedProductId" TEXT,
    "matchedSupplierId" TEXT,
    "matchConfidence" DOUBLE PRECISION,
    "status" "IngestionStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SupplierListIngestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConnectedSupplierPriceComparison" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "historicalPrice" DECIMAL(12,2) NOT NULL,
    "currentSupplierPrice" DECIMAL(12,2) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "comparisonDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "priceDifference" DECIMAL(12,2) NOT NULL,
    "percentageChange" DECIMAL(5,4),
    "comparisonBasis" TEXT NOT NULL,
    "sourceReference" TEXT,
    "status" "ComparisonStatus" NOT NULL DEFAULT 'OBSERVED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ConnectedSupplierPriceComparison_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotelConnector" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "adapterType" TEXT NOT NULL,
    "status" "ConnectorStatus" NOT NULL DEFAULT 'PENDING',
    "config" JSONB NOT NULL,
    "credentialsRef" TEXT,
    "lastSyncAt" TIMESTAMP(3),
    "lastError" TEXT,
    "healthCheckUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "HotelConnector_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogReceivingBatch" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourcePermissionStatus" TEXT NOT NULL DEFAULT 'PERMISSION_UNKNOWN',
    "sourcePermissionNote" TEXT,
    "sourceObservedAt" TIMESTAMP(3) NOT NULL,
    "payloadChecksum" TEXT NOT NULL,
    "status" "CatalogReceivingBatchStatus" NOT NULL DEFAULT 'RECEIVED',
    "receivedById" TEXT NOT NULL,
    "recordCount" INTEGER NOT NULL DEFAULT 0,
    "acceptedCount" INTEGER NOT NULL DEFAULT 0,
    "rejectedCount" INTEGER NOT NULL DEFAULT 0,
    "exportedCount" INTEGER NOT NULL DEFAULT 0,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CatalogReceivingBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogReceivingRecord" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "sourceRecordKey" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "productUrl" TEXT,
    "rawSupplierName" TEXT,
    "rawSupplierWebsite" TEXT,
    "rawProductName" TEXT NOT NULL,
    "rawProductDescription" TEXT,
    "rawCategory" TEXT,
    "rawSku" TEXT,
    "rawBrand" TEXT,
    "rawPackSize" TEXT,
    "rawUnitOfMeasure" TEXT,
    "rawPurchaseUnit" TEXT,
    "observedPrice" DECIMAL(14,2),
    "observedCurrency" TEXT NOT NULL DEFAULT 'EGP',
    "rawStockText" TEXT,
    "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rawPayload" JSONB NOT NULL,
    "qualityStatus" "CatalogReceivingQualityStatus" NOT NULL DEFAULT 'PENDING',
    "taxonomyStatus" "CatalogReceivingTaxonomyStatus" NOT NULL DEFAULT 'PENDING',
    "qualityOutput" JSONB,
    "taxonomyOutput" JSONB,
    "normalizedName" TEXT,
    "normalizedDescription" TEXT,
    "mappedCategoryCode" TEXT,
    "mappedSubcategoryCode" TEXT,
    "normalizedUnitOfMeasure" TEXT,
    "normalizedPurchaseUnit" TEXT,
    "normalizedSpecifications" JSONB,
    "directoryCandidateId" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "exportedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CatalogReceivingRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogAgentRun" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "stage" "CatalogSubagentStage" NOT NULL,
    "status" "CatalogSubagentRunStatus" NOT NULL DEFAULT 'COMPLETED',
    "engineVersion" TEXT NOT NULL,
    "inputCount" INTEGER NOT NULL DEFAULT 0,
    "acceptedCount" INTEGER NOT NULL DEFAULT 0,
    "rejectedCount" INTEGER NOT NULL DEFAULT 0,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "output" JSONB NOT NULL,
    "requestedById" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogAgentRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReceiptEvidenceFile" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "bytes" BYTEA NOT NULL,
    "exifStripped" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ReceiptEvidenceFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryConfirmationCode" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "hotelTenantId" TEXT NOT NULL,
    "carrierTenantId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),
    "confirmedByUserId" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DeliveryConfirmationCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogisticsProviderCredential" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "credentialsRef" TEXT NOT NULL,
    "connectedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "LogisticsProviderCredential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformCommission" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "grossAmount" DECIMAL(12,2) NOT NULL,
    "rate" DECIMAL(6,4) NOT NULL,
    "commission" DECIMAL(12,2) NOT NULL,
    "netAmount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "basis" TEXT NOT NULL DEFAULT 'MARKETPLACE_ORDER_CONFIRMATION',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "PlatformCommission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotelVendorPrice" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "creditPrice" DECIMAL(12,2),
    "cashPrice" DECIMAL(12,2),
    "bufferRateBps" INTEGER NOT NULL DEFAULT 1200,
    "supplierConfirmedConversion" BOOLEAN NOT NULL DEFAULT false,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "unitOfMeasure" TEXT,
    "specNote" TEXT,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "HotelVendorPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotelApprovedVendor" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'APPROVED',
    "note" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "HotelApprovedVendor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NetworkSource" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'PARTNER_PLATFORM',
    "contactEmail" TEXT,
    "permissionStatus" TEXT NOT NULL DEFAULT 'PERMISSION_PENDING',
    "permissionEvidenceUrl" TEXT,
    "agreementNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "NetworkSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NetworkCatalogItem" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'piece',
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "leadTimeDays" INTEGER,
    "deliveryZones" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "images" JSONB,
    "spec" JSONB,
    "validUntil" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "NetworkCatalogItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChartOfAccount" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "accountType" "CoaAccountType" NOT NULL,
    "parentCode" TEXT,
    "balance" DECIMAL(14,2),
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ChartOfAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalLine" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "side" "JournalLineSide" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "narration" TEXT,
    "poId" TEXT,
    "grnId" TEXT,
    "invoiceId" TEXT,
    "fundingId" TEXT,
    "scheduleId" TEXT,
    "paymentId" TEXT,
    "disputeId" TEXT,
    "creditNoteId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ToleranceRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "weightTolBps" INTEGER NOT NULL DEFAULT 200,
    "countTolBps" INTEGER NOT NULL DEFAULT 0,
    "priceTolBps" INTEGER NOT NULL DEFAULT 0,
    "minExpiryDays" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ToleranceRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditLine" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "limit" DECIMAL(14,2) NOT NULL,
    "used" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "validFrom" TIMESTAMP(3) NOT NULL,
    "validTo" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CreditLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Schedule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "fundingId" TEXT NOT NULL,
    "scheduleType" TEXT NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "interestRate" DECIMAL(5,4) NOT NULL DEFAULT 0,
    "paidAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Schedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentAllocation" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "allocationType" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "allocatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterestAccrual" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "periodMonths" INTEGER NOT NULL,
    "rateBps" DECIMAL(5,4) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "accruedAt" TIMESTAMP(3) NOT NULL,
    "postedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ACCRUED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterestAccrual_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DisputeCredit" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "disputeId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DisputeCredit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingEvent" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "metadata" JSONB,
    "linkId" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceId" TEXT,

    CONSTRAINT "AccountingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterestAccrualRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT,
    "ruleType" TEXT NOT NULL,
    "rateBps" DECIMAL(5,4) NOT NULL,
    "accrualMonths" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterestAccrualRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TermsAndConditions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleAr" TEXT,
    "content" TEXT NOT NULL,
    "contentAr" TEXT,
    "htmlContent" TEXT,
    "htmlContentAr" TEXT,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "TermsAndConditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Disclosure" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleAr" TEXT,
    "content" TEXT NOT NULL,
    "contentAr" TEXT,
    "isSigned" BOOLEAN NOT NULL DEFAULT false,
    "signedBy" TEXT,
    "signedAt" TIMESTAMP(3),
    "relatedEntityType" TEXT,
    "relatedEntityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Disclosure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsentSignoff" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT,
    "termsAndConditionsId" TEXT NOT NULL,
    "signedBy" TEXT NOT NULL,
    "signedAt" TIMESTAMP(3) NOT NULL,
    "scope" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ConsentSignoff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrder" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT,
    "departmentId" TEXT,
    "supplierId" TEXT,
    "category" "ProductCategory",
    "journeyState" "PoJourneyState" NOT NULL DEFAULT 'DRAFT',
    "totalAmount" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "createdById" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "confirmedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "PurchaseOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderLineItem" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "sku" TEXT,
    "productId" TEXT,
    "name" TEXT NOT NULL,
    "category" "ProductCategory",
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "total" DECIMAL(12,2) NOT NULL,
    "supplierId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "PurchaseOrderLineItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderApproval" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "gate" TEXT NOT NULL,
    "roleApproverId" TEXT NOT NULL,
    "approverName" TEXT NOT NULL,
    "approverRole" TEXT,
    "status" "PoApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "text" TEXT,
    "quotedNumbers" JSONB,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "PurchaseOrderApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderHistory" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "text" TEXT,
    "previousState" "PoJourneyState",
    "newState" "PoJourneyState",
    "approverName" TEXT,
    "quotedAmounts" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "PurchaseOrderHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SolverApprovalWaitPeriod" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "purchaseOrderId" TEXT,
    "supplierId" TEXT,
    "hotelId" TEXT,
    "solverApprovalId" TEXT,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "waitDays" INTEGER NOT NULL DEFAULT 10,
    "status" "SolverWaitStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "SolverApprovalWaitPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOption" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "optionType" "PurchaseOptionType" NOT NULL,
    "description" TEXT,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "total" DECIMAL(12,2) NOT NULL,
    "estimatedCostReductionBps" INTEGER NOT NULL DEFAULT 0,
    "costReductionBasis" TEXT,
    "appliedCostReductionBps" INTEGER NOT NULL DEFAULT 0,
    "appliedAt" TIMESTAMP(3),
    "isSelected" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "PurchaseOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentBudgetEstablishment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "status" "DepartmentBudgetStatus" NOT NULL DEFAULT 'DRAFT',
    "establishedById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "DepartmentBudgetEstablishment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentBudgetAssignment" (
    "id" TEXT NOT NULL,
    "establishmentId" TEXT NOT NULL,
    "editorId" TEXT,
    "editorName" TEXT,
    "role" TEXT NOT NULL DEFAULT 'Editor',
    "status" "DepartmentBudgetAssignmentStatus" NOT NULL DEFAULT 'ASSIGNED',
    "assignedAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "DepartmentBudgetAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentBudget" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "establishmentId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "status" "DepartmentBudgetStatus" NOT NULL DEFAULT 'ACTIVE',
    "parentBudgetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "DepartmentBudget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentBudgetInheritance" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "inheritsFromDepartmentId" TEXT,
    "establishmentId" TEXT,
    "dropViewPolicy" "DepartmentBudgetDropViewPolicy" NOT NULL DEFAULT 'DROP_VIEW',
    "status" "DepartmentBudgetInheritanceStatus" NOT NULL DEFAULT 'ACTIVE',
    "resolvedAt" TIMESTAMP(3),
    "effectiveBudgetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DepartmentBudgetInheritance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DimensionRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "windowStart" TIMESTAMP(3),
    "windowEnd" TIMESTAMP(3),
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" TEXT NOT NULL,
    "validUntil" TIMESTAMP(3),
    "status" "DimensionRecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "confidence" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "DimensionRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LatestPriceWinnerHeat" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "latestPriceWinner" TEXT,
    "priceWinnerSource" TEXT,
    "price" DECIMAL(12,2),
    "heatScore" INTEGER,
    "primaryLookbackHours" INTEGER NOT NULL DEFAULT 24,
    "primaryLookbackDays" INTEGER NOT NULL DEFAULT 1,
    "fallbackWindowLabel" TEXT NOT NULL DEFAULT '< 3 days',
    "windowType" "DimensionWindowType",
    "measuredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "DimensionHeatStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "LatestPriceWinnerHeat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimeSpentRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "timeSpentMs" DECIMAL(14,0),
    "timeSpentHours" DOUBLE PRECISION,
    "windowType" "DimensionWindowType" NOT NULL DEFAULT 'PRIMARY_24H_1D',
    "windowStart" TIMESTAMP(3) NOT NULL,
    "windowEnd" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "status" "TimeSpentStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "TimeSpentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiChatSession" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "workspaceName" TEXT,
    "title" TEXT,
    "status" "AiChatSessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "contextSeeded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "AiChatSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DimensionStore" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "DimensionStoreStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "DimensionStore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DimensionStoreConfig" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "topics" JSONB NOT NULL,
    "primaryLookbackHours" INTEGER NOT NULL DEFAULT 24,
    "primaryLookbackDays" INTEGER NOT NULL DEFAULT 1,
    "fallbackWindowLabel" TEXT NOT NULL DEFAULT '< 3 days',
    "fallbackDays" INTEGER NOT NULL DEFAULT 3,
    "retentionDays" INTEGER NOT NULL DEFAULT 180,
    "heatWindowDays" INTEGER NOT NULL DEFAULT 7,
    "status" "DimensionStoreConfigStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "DimensionStoreConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DimensionStoreTopicConfig" (
    "id" TEXT NOT NULL,
    "configId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "categories" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "DimensionStoreTopicConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublisherLogKey" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "publisherSlug" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "rowHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "PublisherLogKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FunderReadinessRow" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "funderReadinessId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CHECKLIST_STARTED',
    "gateOutcome" TEXT NOT NULL DEFAULT 'PENDING',
    "gateReason" TEXT,
    "decidedAt" TIMESTAMP(3),
    "deadlineAt" TIMESTAMP(3),
    "dlqMovedAt" TIMESTAMP(3),
    "dlqReason" TEXT,
    "notified" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "FunderReadinessRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublisherItem" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "publisherSlug" TEXT NOT NULL,
    "supplierKey" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productSku" TEXT NOT NULL,
    "dnaCategory" TEXT NOT NULL,
    "productCategory" TEXT NOT NULL,
    "productKey" TEXT NOT NULL,
    "capacity" INTEGER,
    "cost" DECIMAL(12,2),
    "etaCleared" BOOLEAN NOT NULL DEFAULT false,
    "rowHash" TEXT NOT NULL,
    "offerSerial" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublisherItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ErpOutbox" (
    "id" TEXT NOT NULL,
    "outboxId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "nextRetryAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ErpOutbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FunderConnectorConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "funderId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "apiKeyRef" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "sandbox" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FunderConnectorConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FunderOnboardingSession" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "funderId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "kycState" JSONB,
    "agreementId" TEXT,
    "agreementSignedAt" TIMESTAMP(3),
    "eligibility" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FunderOnboardingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancingRequest" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "funderId" TEXT NOT NULL,
    "invoiceId" TEXT,
    "orderId" TEXT,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT,
    "externalRef" TEXT,
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcurementRequisition" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "costCenter" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProcurementRequisition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_PermissionToRole" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_PermissionToRole_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_taxId_key" ON "Tenant"("taxId");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_uuid_uniq" ON "Tenant"("uuid");

-- CreateIndex
CREATE INDEX "Tenant_deleted_idx" ON "Tenant"("deletedAt");

-- CreateIndex
CREATE INDEX "Tenant_parent_idx" ON "Tenant"("parentTenantId");

-- CreateIndex
CREATE INDEX "Tenant_uuid_idx" ON "Tenant"("uuid");

-- CreateIndex
CREATE INDEX "Tenant_verification_idx" ON "Tenant"("verificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Role_uuid_uniq" ON "Role"("uuid");

-- CreateIndex
CREATE INDEX "Role_deleted_idx" ON "Role"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Role_tenantId_name_key" ON "Role"("tenantId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_uuid_uniq" ON "Permission"("uuid");

-- CreateIndex
CREATE INDEX "Permission_deleted_idx" ON "Permission"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_uuid_uniq" ON "RolePermission"("uuid");

-- CreateIndex
CREATE INDEX "RolePermission_deleted_idx" ON "RolePermission"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Hotel_taxId_key" ON "Hotel"("taxId");

-- CreateIndex
CREATE INDEX "Hotel_tenantId_idx" ON "Hotel"("tenantId");

-- CreateIndex
CREATE INDEX "Hotel_city_idx" ON "Hotel"("city");

-- CreateIndex
CREATE INDEX "Hotel_status_idx" ON "Hotel"("status");

-- CreateIndex
CREATE INDEX "Hotel_deleted_idx" ON "Hotel"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Property_uuid_uniq" ON "Property"("uuid");

-- CreateIndex
CREATE INDEX "Property_deleted_idx" ON "Property"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "User_inviteToken_key" ON "User"("inviteToken");

-- CreateIndex
CREATE UNIQUE INDEX "User_clerkUserId_key" ON "User"("clerkUserId");

-- CreateIndex
CREATE UNIQUE INDEX "User_transfer_token_uniq" ON "User"("transferToken");

-- CreateIndex
CREATE INDEX "User_sector_idx" ON "User"("sector");

-- CreateIndex
CREATE INDEX "User_tenantId_idx" ON "User"("tenantId");

-- CreateIndex
CREATE INDEX "User_hotelId_idx" ON "User"("hotelId");

-- CreateIndex
CREATE INDEX "User_supplierId_idx" ON "User"("supplierId");

-- CreateIndex
CREATE INDEX "User_departmentId_idx" ON "User"("departmentId");

-- CreateIndex
CREATE INDEX "User_roleId_idx" ON "User"("roleId");

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");

-- CreateIndex
CREATE INDEX "User_platformRole_idx" ON "User"("platformRole");

-- CreateIndex
CREATE INDEX "User_deleted_idx" ON "User"("deletedAt");

-- CreateIndex
CREATE INDEX "User_uuid_idx" ON "User"("uuid");

-- CreateIndex
CREATE INDEX "UserPermissionGrant_tenantId_userId_revokedAt_idx" ON "UserPermissionGrant"("tenantId", "userId", "revokedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserPermissionGrant_tenantId_userId_permissionId_key" ON "UserPermissionGrant"("tenantId", "userId", "permissionId");

-- CreateIndex
CREATE INDEX "Department_tenantId_deletedAt_idx" ON "Department"("tenantId", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Department_tenantId_code_key" ON "Department"("tenantId", "code");

-- CreateIndex
CREATE INDEX "DepartmentCategoryAccess_departmentId_revokedAt_idx" ON "DepartmentCategoryAccess"("departmentId", "revokedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentCategoryAccess_departmentId_category_key" ON "DepartmentCategoryAccess"("departmentId", "category");

-- CreateIndex
CREATE INDEX "ProcurementApprovalPolicy_tenantId_departmentId_isActive_idx" ON "ProcurementApprovalPolicy"("tenantId", "departmentId", "isActive");

-- CreateIndex
CREATE INDEX "OtpVerification_phone_purpose_createdAt_idx" ON "OtpVerification"("phone", "purpose", "createdAt");

-- CreateIndex
CREATE INDEX "OtpVerification_deletedAt_idx" ON "OtpVerification"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "OtpVerification_phone_key" ON "OtpVerification"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "PairingCode_code_key" ON "PairingCode"("code");

-- CreateIndex
CREATE INDEX "PairingCode_userId_idx" ON "PairingCode"("userId");

-- CreateIndex
CREATE INDEX "PairingCode_tenantId_idx" ON "PairingCode"("tenantId");

-- CreateIndex
CREATE INDEX "PairingCode_expiresAt_idx" ON "PairingCode"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_taxId_key" ON "Supplier"("taxId");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_email_key" ON "Supplier"("email");

-- CreateIndex
CREATE INDEX "Supplier_tenantId_idx" ON "Supplier"("tenantId");

-- CreateIndex
CREATE INDEX "Supplier_city_idx" ON "Supplier"("city");

-- CreateIndex
CREATE INDEX "Supplier_status_idx" ON "Supplier"("status");

-- CreateIndex
CREATE INDEX "Supplier_tier_idx" ON "Supplier"("tier");

-- CreateIndex
CREATE INDEX "Supplier_deleted_idx" ON "Supplier"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierResearchCandidate_sourceHash_key" ON "SupplierResearchCandidate"("sourceHash");

-- CreateIndex
CREATE INDEX "SupplierResearchCandidate_candidateType_idx" ON "SupplierResearchCandidate"("candidateType");

-- CreateIndex
CREATE INDEX "SupplierResearchCandidate_status_idx" ON "SupplierResearchCandidate"("status");

-- CreateIndex
CREATE INDEX "SupplierResearchCandidate_deletedAt_idx" ON "SupplierResearchCandidate"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryZone_uuid_uniq" ON "DeliveryZone"("uuid");

-- CreateIndex
CREATE INDEX "DeliveryZone_deleted_idx" ON "DeliveryZone"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Product_sku_key" ON "Product"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "Product_uuid_uniq" ON "Product"("uuid");

-- CreateIndex
CREATE INDEX "Product_tenantId_idx" ON "Product"("tenantId");

-- CreateIndex
CREATE INDEX "Product_supplierId_idx" ON "Product"("supplierId");

-- CreateIndex
CREATE INDEX "Product_category_idx" ON "Product"("category");

-- CreateIndex
CREATE INDEX "Product_status_idx" ON "Product"("status");

-- CreateIndex
CREATE INDEX "Product_createdAt_idx" ON "Product"("createdAt");

-- CreateIndex
CREATE INDEX "Product_deleted_idx" ON "Product"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DirectorySource_sourceUrl_key" ON "DirectorySource"("sourceUrl");

-- CreateIndex
CREATE INDEX "DirectorySource_refreshStatus_idx" ON "DirectorySource"("refreshStatus");

-- CreateIndex
CREATE INDEX "DirectorySource_deletedAt_idx" ON "DirectorySource"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DirectoryCandidate_sourceFingerprint_key" ON "DirectoryCandidate"("sourceFingerprint");

-- CreateIndex
CREATE INDEX "DirectoryCandidate_sourceId_idx" ON "DirectoryCandidate"("sourceId");

-- CreateIndex
CREATE INDEX "DirectoryCandidate_reviewStatus_idx" ON "DirectoryCandidate"("reviewStatus");

-- CreateIndex
CREATE INDEX "DirectoryCandidate_normalizedName_category_idx" ON "DirectoryCandidate"("normalizedName", "category");

-- CreateIndex
CREATE INDEX "DirectoryCandidate_searchText_idx" ON "DirectoryCandidate"("searchText");

-- CreateIndex
CREATE INDEX "DirectoryCandidate_duplicateOfId_idx" ON "DirectoryCandidate"("duplicateOfId");

-- CreateIndex
CREATE INDEX "DirectoryCandidate_deletedAt_idx" ON "DirectoryCandidate"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DirectoryProfile_candidateId_key" ON "DirectoryProfile"("candidateId");

-- CreateIndex
CREATE INDEX "DirectoryProfile_publicationStatus_idx" ON "DirectoryProfile"("publicationStatus");

-- CreateIndex
CREATE INDEX "DirectoryProfile_itemType_category_idx" ON "DirectoryProfile"("itemType", "category");

-- CreateIndex
CREATE INDEX "DirectoryProfile_name_idx" ON "DirectoryProfile"("name");

-- CreateIndex
CREATE INDEX "DirectoryProfile_searchText_idx" ON "DirectoryProfile"("searchText");

-- CreateIndex
CREATE INDEX "DirectoryProfile_deletedAt_idx" ON "DirectoryProfile"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProductSeasonality_uuid_uniq" ON "ProductSeasonality"("uuid");

-- CreateIndex
CREATE INDEX "ProductSeasonality_tenantId_idx" ON "ProductSeasonality"("tenantId");

-- CreateIndex
CREATE INDEX "ProductSeasonality_productId_idx" ON "ProductSeasonality"("productId");

-- CreateIndex
CREATE INDEX "ProductSeasonality_deleted_idx" ON "ProductSeasonality"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProductSeasonality_productId_month_tenantId_key" ON "ProductSeasonality"("productId", "month", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Order_etaSubmissionId_key" ON "Order"("etaSubmissionId");

-- CreateIndex
CREATE INDEX "Order_tenantId_idx" ON "Order"("tenantId");

-- CreateIndex
CREATE INDEX "Order_hotelId_idx" ON "Order"("hotelId");

-- CreateIndex
CREATE INDEX "Order_supplierId_idx" ON "Order"("supplierId");

-- CreateIndex
CREATE INDEX "Order_departmentId_idx" ON "Order"("departmentId");

-- CreateIndex
CREATE INDEX "Order_procurementApprovalPolicyId_idx" ON "Order"("procurementApprovalPolicyId");

-- CreateIndex
CREATE INDEX "Order_status_idx" ON "Order"("status");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");

-- CreateIndex
CREATE INDEX "Order_deleted_idx" ON "Order"("deletedAt");

-- CreateIndex
CREATE INDEX "POJourneyEvent_orderId_idx" ON "POJourneyEvent"("orderId");

-- CreateIndex
CREATE INDEX "POJourneyEvent_correlationId_idx" ON "POJourneyEvent"("correlationId");

-- CreateIndex
CREATE INDEX "POJourneyEvent_pillar_idx" ON "POJourneyEvent"("pillar");

-- CreateIndex
CREATE INDEX "POJourneyEvent_tenantId_idx" ON "POJourneyEvent"("tenantId");

-- CreateIndex
CREATE INDEX "POJourneyEvent_slaDeadlineAt_idx" ON "POJourneyEvent"("slaDeadlineAt");

-- CreateIndex
CREATE INDEX "POJourneyEvent_createdAt_idx" ON "POJourneyEvent"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Opportunity_uuid_key" ON "Opportunity"("uuid");

-- CreateIndex
CREATE INDEX "Opportunity_tenantId_idx" ON "Opportunity"("tenantId");

-- CreateIndex
CREATE INDEX "Opportunity_type_idx" ON "Opportunity"("type");

-- CreateIndex
CREATE INDEX "Opportunity_status_idx" ON "Opportunity"("status");

-- CreateIndex
CREATE INDEX "Opportunity_ownerId_idx" ON "Opportunity"("ownerId");

-- CreateIndex
CREATE INDEX "Opportunity_affectedSupplierId_idx" ON "Opportunity"("affectedSupplierId");

-- CreateIndex
CREATE INDEX "Opportunity_createdAt_idx" ON "Opportunity"("createdAt");

-- CreateIndex
CREATE INDEX "Opportunity_deleted_idx" ON "Opportunity"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SavingsLedger_uuid_uniq" ON "SavingsLedger"("uuid");

-- CreateIndex
CREATE INDEX "SavingsLedger_tenantId_idx" ON "SavingsLedger"("tenantId");

-- CreateIndex
CREATE INDEX "SavingsLedger_opportunityId_idx" ON "SavingsLedger"("opportunityId");

-- CreateIndex
CREATE INDEX "SavingsLedger_type_idx" ON "SavingsLedger"("type");

-- CreateIndex
CREATE INDEX "SavingsLedger_status_idx" ON "SavingsLedger"("status");

-- CreateIndex
CREATE INDEX "SavingsLedger_supplierId_idx" ON "SavingsLedger"("supplierId");

-- CreateIndex
CREATE INDEX "SavingsLedger_category_idx" ON "SavingsLedger"("category");

-- CreateIndex
CREATE INDEX "SavingsLedger_ownerId_idx" ON "SavingsLedger"("ownerId");

-- CreateIndex
CREATE INDEX "SavingsLedger_verifiedById_idx" ON "SavingsLedger"("verifiedById");

-- CreateIndex
CREATE INDEX "SavingsLedger_createdAt_idx" ON "SavingsLedger"("createdAt");

-- CreateIndex
CREATE INDEX "SavingsLedger_deleted_idx" ON "SavingsLedger"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "OrderItem_uuid_uniq" ON "OrderItem"("uuid");

-- CreateIndex
CREATE INDEX "OrderItem_deleted_idx" ON "OrderItem"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "OrderApproval_uuid_uniq" ON "OrderApproval"("uuid");

-- CreateIndex
CREATE INDEX "OrderApproval_orderId_approverId_idx" ON "OrderApproval"("orderId", "approverId");

-- CreateIndex
CREATE INDEX "OrderApproval_deleted_idx" ON "OrderApproval"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_invoiceNumber_key" ON "Invoice"("invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_etaUuid_key" ON "Invoice"("etaUuid");

-- CreateIndex
CREATE INDEX "Invoice_tenantId_idx" ON "Invoice"("tenantId");

-- CreateIndex
CREATE INDEX "Invoice_hotelId_idx" ON "Invoice"("hotelId");

-- CreateIndex
CREATE INDEX "Invoice_supplierId_idx" ON "Invoice"("supplierId");

-- CreateIndex
CREATE INDEX "Invoice_orderId_idx" ON "Invoice"("orderId");

-- CreateIndex
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");

-- CreateIndex
CREATE INDEX "Invoice_factoringStatus_idx" ON "Invoice"("factoringStatus");

-- CreateIndex
CREATE INDEX "Invoice_createdAt_idx" ON "Invoice"("createdAt");

-- CreateIndex
CREATE INDEX "Invoice_deleted_idx" ON "Invoice"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "EtaCredential_tenantId_key" ON "EtaCredential"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "EtaCredential_uuid_uniq" ON "EtaCredential"("uuid");

-- CreateIndex
CREATE INDEX "EtaCredential_deleted_idx" ON "EtaCredential"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "EtaDeadLetterJob_uuid_uniq" ON "EtaDeadLetterJob"("uuid");

-- CreateIndex
CREATE INDEX "EtaDeadLetterJob_tenantId_status_idx" ON "EtaDeadLetterJob"("tenantId", "status");

-- CreateIndex
CREATE INDEX "EtaDeadLetterJob_invoiceId_idx" ON "EtaDeadLetterJob"("invoiceId");

-- CreateIndex
CREATE INDEX "EtaDeadLetterJob_status_nextRetryAt_idx" ON "EtaDeadLetterJob"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "EtaDeadLetterJob_deleted_idx" ON "EtaDeadLetterJob"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AuthorityRule_uuid_uniq" ON "AuthorityRule"("uuid");

-- CreateIndex
CREATE INDEX "AuthorityRule_deleted_idx" ON "AuthorityRule"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SpendRecord_uuid_uniq" ON "SpendRecord"("uuid");

-- CreateIndex
CREATE INDEX "SpendRecord_deleted_idx" ON "SpendRecord"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AuditLog_uuid_uniq" ON "AuditLog"("uuid");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_tenant_entity_idx" ON "AuditLog"("tenantId", "entityName", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "NetworkTransaction_rootRfqId_key" ON "NetworkTransaction"("rootRfqId");

-- CreateIndex
CREATE UNIQUE INDEX "NetworkTransaction_orderId_key" ON "NetworkTransaction"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "NetworkTransaction_invoiceId_key" ON "NetworkTransaction"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "NetworkTransaction_uuid_key" ON "NetworkTransaction"("uuid");

-- CreateIndex
CREATE INDEX "NetworkTransaction_tenantId_status_createdAt_idx" ON "NetworkTransaction"("tenantId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "NetworkTransaction_tenantId_archivedAt_idx" ON "NetworkTransaction"("tenantId", "archivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "NetworkTransactionEvent_auditLogId_key" ON "NetworkTransactionEvent"("auditLogId");

-- CreateIndex
CREATE UNIQUE INDEX "NetworkTransactionEvent_uuid_key" ON "NetworkTransactionEvent"("uuid");

-- CreateIndex
CREATE INDEX "NetworkTransactionEvent_networkTransactionId_recordedAt_idx" ON "NetworkTransactionEvent"("networkTransactionId", "recordedAt");

-- CreateIndex
CREATE INDEX "NetworkTransactionEvent_tenantId_occurredAt_idx" ON "NetworkTransactionEvent"("tenantId", "occurredAt");

-- CreateIndex
CREATE INDEX "NetworkTransactionEvent_sourceEntityName_sourceEntityId_idx" ON "NetworkTransactionEvent"("sourceEntityName", "sourceEntityId");

-- CreateIndex
CREATE UNIQUE INDEX "FactoringCompany_taxId_key" ON "FactoringCompany"("taxId");

-- CreateIndex
CREATE UNIQUE INDEX "CreditTransaction_uuid_uniq" ON "CreditTransaction"("uuid");

-- CreateIndex
CREATE INDEX "CreditTransaction_hotelId_idx" ON "CreditTransaction"("hotelId");

-- CreateIndex
CREATE INDEX "CreditTransaction_factoringCompanyId_idx" ON "CreditTransaction"("factoringCompanyId");

-- CreateIndex
CREATE INDEX "CreditTransaction_deleted_idx" ON "CreditTransaction"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FactoringRequest_consolidatedInvoiceId_key" ON "FactoringRequest"("consolidatedInvoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "FactoringRequest_invoiceId_key" ON "FactoringRequest"("invoiceId");

-- CreateIndex
CREATE INDEX "FactoringRequest_deleted_idx" ON "FactoringRequest"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FactoringRequest_tenantId_referralIdempotencyKey_key" ON "FactoringRequest"("tenantId", "referralIdempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "InvoSubscription_supplierId_key" ON "InvoSubscription"("supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "InvoSubscription_uuid_uniq" ON "InvoSubscription"("uuid");

-- CreateIndex
CREATE INDEX "InvoSubscription_status_expiresAt_idx" ON "InvoSubscription"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "InvoSubscription_deleted_idx" ON "InvoSubscription"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentProcessing_invoiceNumber_key" ON "DocumentProcessing"("invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentProcessing_hotelInvoiceId_key" ON "DocumentProcessing"("hotelInvoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentProcessing_uuid_uniq" ON "DocumentProcessing"("uuid");

-- CreateIndex
CREATE INDEX "DocumentProcessing_supplierId_idx" ON "DocumentProcessing"("supplierId");

-- CreateIndex
CREATE INDEX "DocumentProcessing_status_idx" ON "DocumentProcessing"("status");

-- CreateIndex
CREATE INDEX "DocumentProcessing_deleted_idx" ON "DocumentProcessing"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsHub_uuid_uniq" ON "LogisticsHub"("uuid");

-- CreateIndex
CREATE INDEX "LogisticsHub_deleted_idx" ON "LogisticsHub"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Trip_tripNumber_key" ON "Trip"("tripNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Trip_uuid_uniq" ON "Trip"("uuid");

-- CreateIndex
CREATE INDEX "Trip_deleted_idx" ON "Trip"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "TripStop_uuid_uniq" ON "TripStop"("uuid");

-- CreateIndex
CREATE INDEX "TripStop_deleted_idx" ON "TripStop"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Outlet_uuid_uniq" ON "Outlet"("uuid");

-- CreateIndex
CREATE INDEX "Outlet_deleted_idx" ON "Outlet"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierAudit_uuid_uniq" ON "SupplierAudit"("uuid");

-- CreateIndex
CREATE INDEX "SupplierAudit_deleted_idx" ON "SupplierAudit"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Document_uuid_uniq" ON "Document"("uuid");

-- CreateIndex
CREATE INDEX "Document_entityType_entityId_idx" ON "Document"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "Document_tenantId_idx" ON "Document"("tenantId");

-- CreateIndex
CREATE INDEX "Document_deleted_idx" ON "Document"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_paymentNumber_key" ON "Payment"("paymentNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_uuid_uniq" ON "Payment"("uuid");

-- CreateIndex
CREATE INDEX "Payment_deleted_idx" ON "Payment"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_gatewayRef_key" ON "PaymentTransaction"("gatewayRef");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_uuid_uniq" ON "PaymentTransaction"("uuid");

-- CreateIndex
CREATE INDEX "PaymentTransaction_gatewayRef_idx" ON "PaymentTransaction"("gatewayRef");

-- CreateIndex
CREATE INDEX "PaymentTransaction_tenantId_idx" ON "PaymentTransaction"("tenantId");

-- CreateIndex
CREATE INDEX "PaymentTransaction_deleted_idx" ON "PaymentTransaction"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CreditFacility_uuid_uniq" ON "CreditFacility"("uuid");

-- CreateIndex
CREATE INDEX "CreditFacility_deleted_idx" ON "CreditFacility"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConsolidatedOrder_uuid_uniq" ON "ConsolidatedOrder"("uuid");

-- CreateIndex
CREATE INDEX "ConsolidatedOrder_deleted_idx" ON "ConsolidatedOrder"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConsolidatedInvoice_invoiceNumber_key" ON "ConsolidatedInvoice"("invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ConsolidatedInvoice_uuid_uniq" ON "ConsolidatedInvoice"("uuid");

-- CreateIndex
CREATE INDEX "ConsolidatedInvoice_deleted_idx" ON "ConsolidatedInvoice"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "HotelSupplier_uuid_uniq" ON "HotelSupplier"("uuid");

-- CreateIndex
CREATE INDEX "HotelSupplier_deleted_idx" ON "HotelSupplier"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "HotelSupplier_hotelId_supplierId_key" ON "HotelSupplier"("hotelId", "supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_entryNumber_key" ON "JournalEntry"("entryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_uuid_uniq" ON "JournalEntry"("uuid");

-- CreateIndex
CREATE INDEX "JournalEntry_deleted_idx" ON "JournalEntry"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "InventorySnapshot_uuid_uniq" ON "InventorySnapshot"("uuid");

-- CreateIndex
CREATE INDEX "InventorySnapshot_deleted_idx" ON "InventorySnapshot"("deletedAt");

-- CreateIndex
CREATE INDEX "PhysicalInventoryCount_tenantId_productId_createdAt_idx" ON "PhysicalInventoryCount"("tenantId", "productId", "createdAt");

-- CreateIndex
CREATE INDEX "PhysicalInventoryCount_hotelId_status_createdAt_idx" ON "PhysicalInventoryCount"("hotelId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "PhysicalInventoryCount_deletedAt_idx" ON "PhysicalInventoryCount"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PhysicalInventoryCount_tenantId_clientSubmissionId_key" ON "PhysicalInventoryCount"("tenantId", "clientSubmissionId");

-- CreateIndex
CREATE INDEX "SupplierStock_tenantId_supplierId_idx" ON "SupplierStock"("tenantId", "supplierId");

-- CreateIndex
CREATE INDEX "SupplierStock_tenantId_sku_idx" ON "SupplierStock"("tenantId", "sku");

-- CreateIndex
CREATE INDEX "SupplierStock_deletedAt_idx" ON "SupplierStock"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierStock_tenantId_supplierSku_key" ON "SupplierStock"("tenantId", "supplierSku");

-- CreateIndex
CREATE UNIQUE INDEX "Cart_userId_key" ON "Cart"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Cart_uuid_uniq" ON "Cart"("uuid");

-- CreateIndex
CREATE INDEX "Cart_deleted_idx" ON "Cart"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CartItem_uuid_uniq" ON "CartItem"("uuid");

-- CreateIndex
CREATE INDEX "CartItem_deleted_idx" ON "CartItem"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Competitor_name_key" ON "Competitor"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Competitor_uuid_uniq" ON "Competitor"("uuid");

-- CreateIndex
CREATE INDEX "Competitor_tenantId_idx" ON "Competitor"("tenantId");

-- CreateIndex
CREATE INDEX "Competitor_deleted_idx" ON "Competitor"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MarketInsight_uuid_uniq" ON "MarketInsight"("uuid");

-- CreateIndex
CREATE INDEX "MarketInsight_tenantId_idx" ON "MarketInsight"("tenantId");

-- CreateIndex
CREATE INDEX "MarketInsight_deleted_idx" ON "MarketInsight"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FeatureProposal_uuid_uniq" ON "FeatureProposal"("uuid");

-- CreateIndex
CREATE INDEX "FeatureProposal_tenantId_idx" ON "FeatureProposal"("tenantId");

-- CreateIndex
CREATE INDEX "FeatureProposal_deleted_idx" ON "FeatureProposal"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AgentRun_uuid_uniq" ON "AgentRun"("uuid");

-- CreateIndex
CREATE INDEX "AgentRun_tenantId_idx" ON "AgentRun"("tenantId");

-- CreateIndex
CREATE INDEX "AgentRun_status_tenantId_idx" ON "AgentRun"("status", "tenantId");

-- CreateIndex
CREATE INDEX "AgentRun_deleted_idx" ON "AgentRun"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SwarmJob_uuid_uniq" ON "SwarmJob"("uuid");

-- CreateIndex
CREATE INDEX "SwarmJob_status_squad_idx" ON "SwarmJob"("status", "squad");

-- CreateIndex
CREATE INDEX "SwarmJob_queueName_status_idx" ON "SwarmJob"("queueName", "status");

-- CreateIndex
CREATE INDEX "SwarmJob_scheduledAt_idx" ON "SwarmJob"("scheduledAt");

-- CreateIndex
CREATE INDEX "SwarmJob_jobType_idx" ON "SwarmJob"("jobType");

-- CreateIndex
CREATE INDEX "SwarmJob_tenantId_idx" ON "SwarmJob"("tenantId");

-- CreateIndex
CREATE INDEX "SwarmJob_status_tenantId_idx" ON "SwarmJob"("status", "tenantId");

-- CreateIndex
CREATE INDEX "SwarmJob_deleted_idx" ON "SwarmJob"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SwarmMemory_uuid_uniq" ON "SwarmMemory"("uuid");

-- CreateIndex
CREATE INDEX "SwarmMemory_memoryType_category_idx" ON "SwarmMemory"("memoryType", "category");

-- CreateIndex
CREATE INDEX "SwarmMemory_tenantId_memoryType_idx" ON "SwarmMemory"("tenantId", "memoryType");

-- CreateIndex
CREATE INDEX "SwarmMemory_deleted_idx" ON "SwarmMemory"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SwarmMemory_memoryType_key_tenantId_key" ON "SwarmMemory"("memoryType", "key", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Lead_uuid_uniq" ON "Lead"("uuid");

-- CreateIndex
CREATE INDEX "Lead_status_entityType_idx" ON "Lead"("status", "entityType");

-- CreateIndex
CREATE INDEX "Lead_priority_status_idx" ON "Lead"("priority", "status");

-- CreateIndex
CREATE INDEX "Lead_city_entityType_idx" ON "Lead"("city", "entityType");

-- CreateIndex
CREATE INDEX "Lead_tenantId_idx" ON "Lead"("tenantId");

-- CreateIndex
CREATE INDEX "Lead_deleted_idx" ON "Lead"("deletedAt");

-- CreateIndex
CREATE INDEX "Lead_dataClassification_idx" ON "Lead"("dataClassification");

-- CreateIndex
CREATE UNIQUE INDEX "OutreachLog_uuid_uniq" ON "OutreachLog"("uuid");

-- CreateIndex
CREATE INDEX "OutreachLog_status_channel_idx" ON "OutreachLog"("status", "channel");

-- CreateIndex
CREATE INDEX "OutreachLog_leadId_idx" ON "OutreachLog"("leadId");

-- CreateIndex
CREATE INDEX "OutreachLog_sentAt_idx" ON "OutreachLog"("sentAt");

-- CreateIndex
CREATE INDEX "OutreachLog_deleted_idx" ON "OutreachLog"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SwarmEvent_uuid_uniq" ON "SwarmEvent"("uuid");

-- CreateIndex
CREATE INDEX "SwarmEvent_eventType_severity_idx" ON "SwarmEvent"("eventType", "severity");

-- CreateIndex
CREATE INDEX "SwarmEvent_createdAt_idx" ON "SwarmEvent"("createdAt");

-- CreateIndex
CREATE INDEX "SwarmEvent_alertSent_idx" ON "SwarmEvent"("alertSent");

-- CreateIndex
CREATE INDEX "SwarmEvent_deleted_idx" ON "SwarmEvent"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ModelHealth_uuid_uniq" ON "ModelHealth"("uuid");

-- CreateIndex
CREATE INDEX "ModelHealth_deleted_idx" ON "ModelHealth"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ModelHealth_provider_model_key" ON "ModelHealth"("provider", "model");

-- CreateIndex
CREATE UNIQUE INDEX "EmailVerificationToken_token_key" ON "EmailVerificationToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "EmailVerificationToken_uuid_uniq" ON "EmailVerificationToken"("uuid");

-- CreateIndex
CREATE INDEX "EmailVerificationToken_deleted_idx" ON "EmailVerificationToken"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_token_key" ON "PasswordResetToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_uuid_uniq" ON "PasswordResetToken"("uuid");

-- CreateIndex
CREATE INDEX "PasswordResetToken_deleted_idx" ON "PasswordResetToken"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_uuid_uniq" ON "RefreshToken"("uuid");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "RefreshToken_family_idx" ON "RefreshToken"("family");

-- CreateIndex
CREATE INDEX "RefreshToken_tokenHash_idx" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_deleted_idx" ON "RefreshToken"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserAddress_uuid_uniq" ON "UserAddress"("uuid");

-- CreateIndex
CREATE INDEX "UserAddress_userId_idx" ON "UserAddress"("userId");

-- CreateIndex
CREATE INDEX "UserAddress_deleted_idx" ON "UserAddress"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_uuid_uniq" ON "Conversation"("uuid");

-- CreateIndex
CREATE INDEX "Conversation_userId_updatedAt_idx" ON "Conversation"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "Conversation_tenantId_idx" ON "Conversation"("tenantId");

-- CreateIndex
CREATE INDEX "Conversation_deleted_idx" ON "Conversation"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChatMessage_uuid_uniq" ON "ChatMessage"("uuid");

-- CreateIndex
CREATE INDEX "ChatMessage_conversationId_createdAt_idx" ON "ChatMessage"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "ChatMessage_deleted_idx" ON "ChatMessage"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AiUsage_userId_key" ON "AiUsage"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AiUsage_uuid_uniq" ON "AiUsage"("uuid");

-- CreateIndex
CREATE INDEX "AiUsage_deleted_idx" ON "AiUsage"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProductReview_uuid_uniq" ON "ProductReview"("uuid");

-- CreateIndex
CREATE INDEX "ProductReview_productId_createdAt_idx" ON "ProductReview"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "ProductReview_deleted_idx" ON "ProductReview"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProductReview_userId_productId_key" ON "ProductReview"("userId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "SampleRequest_uuid_uniq" ON "SampleRequest"("uuid");

-- CreateIndex
CREATE INDEX "SampleRequest_deleted_idx" ON "SampleRequest"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WaitingListEntry_uuid_uniq" ON "WaitingListEntry"("uuid");

-- CreateIndex
CREATE INDEX "WaitingListEntry_status_role_idx" ON "WaitingListEntry"("status", "role");

-- CreateIndex
CREATE INDEX "WaitingListEntry_createdAt_idx" ON "WaitingListEntry"("createdAt");

-- CreateIndex
CREATE INDEX "WaitingListEntry_deleted_idx" ON "WaitingListEntry"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WaitingListEntry_email_source_key" ON "WaitingListEntry"("email", "source");

-- CreateIndex
CREATE UNIQUE INDEX "SocialCampaign_uuid_uniq" ON "SocialCampaign"("uuid");

-- CreateIndex
CREATE INDEX "SocialCampaign_status_objective_idx" ON "SocialCampaign"("status", "objective");

-- CreateIndex
CREATE INDEX "SocialCampaign_startDate_idx" ON "SocialCampaign"("startDate");

-- CreateIndex
CREATE INDEX "SocialCampaign_deleted_idx" ON "SocialCampaign"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SocialPost_uuid_uniq" ON "SocialPost"("uuid");

-- CreateIndex
CREATE INDEX "SocialPost_status_scheduledAt_idx" ON "SocialPost"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "SocialPost_campaignId_idx" ON "SocialPost"("campaignId");

-- CreateIndex
CREATE INDEX "SocialPost_platform_idx" ON "SocialPost"("platform");

-- CreateIndex
CREATE INDEX "SocialPost_deleted_idx" ON "SocialPost"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SocialAudience_uuid_uniq" ON "SocialAudience"("uuid");

-- CreateIndex
CREATE INDEX "SocialAudience_deleted_idx" ON "SocialAudience"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CompassReading_date_key" ON "CompassReading"("date");

-- CreateIndex
CREATE UNIQUE INDEX "CompassReading_uuid_uniq" ON "CompassReading"("uuid");

-- CreateIndex
CREATE INDEX "CompassReading_deleted_idx" ON "CompassReading"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CreditLineApplication_uuid_uniq" ON "CreditLineApplication"("uuid");

-- CreateIndex
CREATE INDEX "CreditLineApplication_tenantId_idx" ON "CreditLineApplication"("tenantId");

-- CreateIndex
CREATE INDEX "CreditLineApplication_deleted_idx" ON "CreditLineApplication"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PromoCode_code_key" ON "PromoCode"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PromoCode_uuid_uniq" ON "PromoCode"("uuid");

-- CreateIndex
CREATE INDEX "PromoCode_deleted_idx" ON "PromoCode"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Dispute_disputeNumber_key" ON "Dispute"("disputeNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Dispute_uuid_uniq" ON "Dispute"("uuid");

-- CreateIndex
CREATE INDEX "Dispute_deleted_idx" ON "Dispute"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LeadCapture_uuid_uniq" ON "LeadCapture"("uuid");

-- CreateIndex
CREATE INDEX "LeadCapture_sector_idx" ON "LeadCapture"("sector");

-- CreateIndex
CREATE INDEX "LeadCapture_email_idx" ON "LeadCapture"("email");

-- CreateIndex
CREATE INDEX "LeadCapture_status_idx" ON "LeadCapture"("status");

-- CreateIndex
CREATE INDEX "LeadCapture_deleted_idx" ON "LeadCapture"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConsentRecord_uuid_uniq" ON "ConsentRecord"("uuid");

-- CreateIndex
CREATE INDEX "ConsentRecord_userId_status_idx" ON "ConsentRecord"("userId", "status");

-- CreateIndex
CREATE INDEX "ConsentRecord_partnerId_status_idx" ON "ConsentRecord"("partnerId", "status");

-- CreateIndex
CREATE INDEX "ConsentRecord_tenantId_idx" ON "ConsentRecord"("tenantId");

-- CreateIndex
CREATE INDEX "ConsentRecord_deleted_idx" ON "ConsentRecord"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConsentRecord_userId_consentType_partnerId_key" ON "ConsentRecord"("userId", "consentType", "partnerId");

-- CreateIndex
CREATE UNIQUE INDEX "FunderReadinessCheck_uuid_key" ON "FunderReadinessCheck"("uuid");

-- CreateIndex
CREATE INDEX "FunderReadinessCheck_tenantId_status_idx" ON "FunderReadinessCheck"("tenantId", "status");

-- CreateIndex
CREATE INDEX "FunderReadinessCheck_tenantId_platformRole_idx" ON "FunderReadinessCheck"("tenantId", "platformRole");

-- CreateIndex
CREATE INDEX "FunderReadinessCheck_userId_route_idx" ON "FunderReadinessCheck"("userId", "route");

-- CreateIndex
CREATE INDEX "FunderReadinessCheck_verifiedOnboardingAt_idx" ON "FunderReadinessCheck"("verifiedOnboardingAt");

-- CreateIndex
CREATE INDEX "FunderReadinessCheck_deleted_idx" ON "FunderReadinessCheck"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "OlivCreditFacility_olivFacilityId_key" ON "OlivCreditFacility"("olivFacilityId");

-- CreateIndex
CREATE UNIQUE INDEX "OlivCreditFacility_uuid_uniq" ON "OlivCreditFacility"("uuid");

-- CreateIndex
CREATE INDEX "OlivCreditFacility_supplierId_status_idx" ON "OlivCreditFacility"("supplierId", "status");

-- CreateIndex
CREATE INDEX "OlivCreditFacility_tenantId_idx" ON "OlivCreditFacility"("tenantId");

-- CreateIndex
CREATE INDEX "OlivCreditFacility_deleted_idx" ON "OlivCreditFacility"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "OlivSyncLog_idempotencyKey_key" ON "OlivSyncLog"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "OlivSyncLog_uuid_uniq" ON "OlivSyncLog"("uuid");

-- CreateIndex
CREATE INDEX "OlivSyncLog_direction_eventType_idx" ON "OlivSyncLog"("direction", "eventType");

-- CreateIndex
CREATE INDEX "OlivSyncLog_entityType_entityId_idx" ON "OlivSyncLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "OlivSyncLog_tenantId_idx" ON "OlivSyncLog"("tenantId");

-- CreateIndex
CREATE INDEX "OlivSyncLog_success_idx" ON "OlivSyncLog"("success");

-- CreateIndex
CREATE INDEX "OlivSyncLog_deleted_idx" ON "OlivSyncLog"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FactoringTransaction_olivTransactionId_key" ON "FactoringTransaction"("olivTransactionId");

-- CreateIndex
CREATE UNIQUE INDEX "FactoringTransaction_uuid_uniq" ON "FactoringTransaction"("uuid");

-- CreateIndex
CREATE INDEX "FactoringTransaction_tenantId_idx" ON "FactoringTransaction"("tenantId");

-- CreateIndex
CREATE INDEX "FactoringTransaction_etaUuid_idx" ON "FactoringTransaction"("etaUuid");

-- CreateIndex
CREATE INDEX "FactoringTransaction_supplierTaxId_idx" ON "FactoringTransaction"("supplierTaxId");

-- CreateIndex
CREATE INDEX "FactoringTransaction_olivTransactionId_idx" ON "FactoringTransaction"("olivTransactionId");

-- CreateIndex
CREATE INDEX "FactoringTransaction_payoutStatus_idx" ON "FactoringTransaction"("payoutStatus");

-- CreateIndex
CREATE INDEX "FactoringTransaction_referralTokenSignature_idx" ON "FactoringTransaction"("referralTokenSignature");

-- CreateIndex
CREATE INDEX "FactoringTransaction_createdAt_idx" ON "FactoringTransaction"("createdAt");

-- CreateIndex
CREATE INDEX "FactoringTransaction_deleted_idx" ON "FactoringTransaction"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "OlivOnboardingAudit_supplierTaxId_key" ON "OlivOnboardingAudit"("supplierTaxId");

-- CreateIndex
CREATE UNIQUE INDEX "OlivOnboardingAudit_uuid_uniq" ON "OlivOnboardingAudit"("uuid");

-- CreateIndex
CREATE INDEX "OlivOnboardingAudit_tenantId_idx" ON "OlivOnboardingAudit"("tenantId");

-- CreateIndex
CREATE INDEX "OlivOnboardingAudit_olivStatus_idx" ON "OlivOnboardingAudit"("olivStatus");

-- CreateIndex
CREATE INDEX "OlivOnboardingAudit_partnerId_idx" ON "OlivOnboardingAudit"("partnerId");

-- CreateIndex
CREATE INDEX "OlivOnboardingAudit_deleted_idx" ON "OlivOnboardingAudit"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AISubscription_uuid_uniq" ON "AISubscription"("uuid");

-- CreateIndex
CREATE INDEX "AISubscription_userId_tenantId_idx" ON "AISubscription"("userId", "tenantId");

-- CreateIndex
CREATE INDEX "AISubscription_status_idx" ON "AISubscription"("status");

-- CreateIndex
CREATE INDEX "AISubscription_expiresAt_idx" ON "AISubscription"("expiresAt");

-- CreateIndex
CREATE INDEX "AISubscription_deleted_idx" ON "AISubscription"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AITokenUsage_uuid_uniq" ON "AITokenUsage"("uuid");

-- CreateIndex
CREATE INDEX "AITokenUsage_userId_tenantId_idx" ON "AITokenUsage"("userId", "tenantId");

-- CreateIndex
CREATE INDEX "AITokenUsage_feature_idx" ON "AITokenUsage"("feature");

-- CreateIndex
CREATE INDEX "AITokenUsage_createdAt_idx" ON "AITokenUsage"("createdAt");

-- CreateIndex
CREATE INDEX "AITokenUsage_deleted_idx" ON "AITokenUsage"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerEntry_uuid_uniq" ON "LedgerEntry"("uuid");

-- CreateIndex
CREATE INDEX "LedgerEntry_tenantId_entityType_entityId_idx" ON "LedgerEntry"("tenantId", "entityType", "entityId");

-- CreateIndex
CREATE INDEX "LedgerEntry_account_idx" ON "LedgerEntry"("account");

-- CreateIndex
CREATE INDEX "LedgerEntry_createdAt_idx" ON "LedgerEntry"("createdAt");

-- CreateIndex
CREATE INDEX "LedgerEntry_deleted_idx" ON "LedgerEntry"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ForecastAccuracy_uuid_uniq" ON "ForecastAccuracy"("uuid");

-- CreateIndex
CREATE INDEX "ForecastAccuracy_tenantId_idx" ON "ForecastAccuracy"("tenantId");

-- CreateIndex
CREATE INDEX "ForecastAccuracy_productId_forecastDate_idx" ON "ForecastAccuracy"("productId", "forecastDate");

-- CreateIndex
CREATE INDEX "ForecastAccuracy_deleted_idx" ON "ForecastAccuracy"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CreditNote_number_key" ON "CreditNote"("number");

-- CreateIndex
CREATE INDEX "CreditNote_tenant_invoice_idx" ON "CreditNote"("tenantId", "invoiceId");

-- CreateIndex
CREATE INDEX "Message_threadId_idx" ON "Message"("threadId");

-- CreateIndex
CREATE INDEX "MessageThread_tenant_entity_idx" ON "MessageThread"("tenantId", "entityName", "entityId");

-- CreateIndex
CREATE INDEX "Notification_tenantId_type_idx" ON "Notification"("tenantId", "type");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "NotifPref_tenantId_idx" ON "NotificationPreference"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "NotifPref_user_channel_type_key" ON "NotificationPreference"("userId", "channel", "type");

-- CreateIndex
CREATE INDEX "PaymentTerm_tenantId_idx" ON "PaymentTerm"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTerm_tenant_code_key" ON "PaymentTerm"("tenantId", "code");

-- CreateIndex
CREATE INDEX "ProductTierPrice_productId_idx" ON "ProductTierPrice"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductTierPrice_product_minQty_key" ON "ProductTierPrice"("productId", "minQty");

-- CreateIndex
CREATE INDEX "ReturnRequest_orderId_idx" ON "ReturnRequest"("orderId");

-- CreateIndex
CREATE INDEX "ReturnRequest_tenant_status_idx" ON "ReturnRequest"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceiptNote_grnNumber_key" ON "GoodsReceiptNote"("grnNumber");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceiptNote_uuid_uniq" ON "GoodsReceiptNote"("uuid");

-- CreateIndex
CREATE INDEX "GoodsReceiptNote_tenantId_idx" ON "GoodsReceiptNote"("tenantId");

-- CreateIndex
CREATE INDEX "GoodsReceiptNote_orderId_idx" ON "GoodsReceiptNote"("orderId");

-- CreateIndex
CREATE INDEX "GoodsReceiptNote_hotelId_idx" ON "GoodsReceiptNote"("hotelId");

-- CreateIndex
CREATE INDEX "GoodsReceiptNote_status_idx" ON "GoodsReceiptNote"("status");

-- CreateIndex
CREATE INDEX "GRN_deleted_idx" ON "GoodsReceiptNote"("deletedAt");

-- CreateIndex
CREATE INDEX "GoodsReceiptNote_shipmentId_idx" ON "GoodsReceiptNote"("shipmentId");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceiptNote_tenantId_idempotencyKey_key" ON "GoodsReceiptNote"("tenantId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "GrnLineItem_uuid_uniq" ON "GrnLineItem"("uuid");

-- CreateIndex
CREATE INDEX "GrnLineItem_grnId_idx" ON "GrnLineItem"("grnId");

-- CreateIndex
CREATE INDEX "GrnLineItem_orderItemId_idx" ON "GrnLineItem"("orderItemId");

-- CreateIndex
CREATE INDEX "Workspace_tenantId_idx" ON "Workspace"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Workspace_tenant_slug_key" ON "Workspace"("tenantId", "slug");

-- CreateIndex
CREATE INDEX "MarketingCampaign_tenantId_idx" ON "MarketingCampaign"("tenantId");

-- CreateIndex
CREATE INDEX "MarketingCampaign_status_idx" ON "MarketingCampaign"("status");

-- CreateIndex
CREATE INDEX "ContentSchedule_tenantId_idx" ON "ContentSchedule"("tenantId");

-- CreateIndex
CREATE INDEX "ContentSchedule_scheduledAt_idx" ON "ContentSchedule"("scheduledAt");

-- CreateIndex
CREATE INDEX "ContentSchedule_type_idx" ON "ContentSchedule"("type");

-- CreateIndex
CREATE INDEX "SocialAccount_tenantId_idx" ON "SocialAccount"("tenantId");

-- CreateIndex
CREATE INDEX "SocialAccount_platform_idx" ON "SocialAccount"("platform");

-- CreateIndex
CREATE UNIQUE INDEX "InvoPartner_partnerId_key" ON "InvoPartner"("partnerId");

-- CreateIndex
CREATE INDEX "InvoPartner_tenantId_idx" ON "InvoPartner"("tenantId");

-- CreateIndex
CREATE INDEX "InvoPartner_name_idx" ON "InvoPartner"("name");

-- CreateIndex
CREATE INDEX "InvoPartner_type_idx" ON "InvoPartner"("type");

-- CreateIndex
CREATE INDEX "SupportTicket_category_idx" ON "SupportTicket"("category");

-- CreateIndex
CREATE INDEX "SupportTicket_createdAt_idx" ON "SupportTicket"("createdAt");

-- CreateIndex
CREATE INDEX "SupportTicket_priority_idx" ON "SupportTicket"("priority");

-- CreateIndex
CREATE INDEX "SupportTicket_status_idx" ON "SupportTicket"("status");

-- CreateIndex
CREATE INDEX "SupportTicket_tenantId_idx" ON "SupportTicket"("tenantId");

-- CreateIndex
CREATE INDEX "SupportTicket_userId_idx" ON "SupportTicket"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduledOrder_uuid_key" ON "ScheduledOrder"("uuid");

-- CreateIndex
CREATE INDEX "ScheduledOrder_hotelId_idx" ON "ScheduledOrder"("hotelId");

-- CreateIndex
CREATE INDEX "ScheduledOrder_nextRunAt_idx" ON "ScheduledOrder"("nextRunAt");

-- CreateIndex
CREATE INDEX "ScheduledOrder_status_idx" ON "ScheduledOrder"("status");

-- CreateIndex
CREATE INDEX "ScheduledOrder_supplierId_idx" ON "ScheduledOrder"("supplierId");

-- CreateIndex
CREATE INDEX "ScheduledOrder_tenantId_idx" ON "ScheduledOrder"("tenantId");

-- CreateIndex
CREATE INDEX "ScheduledOrderItem_productId_idx" ON "ScheduledOrderItem"("productId");

-- CreateIndex
CREATE INDEX "ScheduledOrderItem_scheduledOrderId_idx" ON "ScheduledOrderItem"("scheduledOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "PushToken_token_key" ON "PushToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "PushToken_uuid_key" ON "PushToken"("uuid");

-- CreateIndex
CREATE INDEX "PushToken_deletedAt_idx" ON "PushToken"("deletedAt");

-- CreateIndex
CREATE INDEX "PushToken_userId_idx" ON "PushToken"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PushToken_userId_platform_key" ON "PushToken"("userId", "platform");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryReconciliation_uuid_key" ON "InventoryReconciliation"("uuid");

-- CreateIndex
CREATE INDEX "InventoryReconciliation_hotelId_idx" ON "InventoryReconciliation"("hotelId");

-- CreateIndex
CREATE INDEX "InventoryReconciliation_period_idx" ON "InventoryReconciliation"("period");

-- CreateIndex
CREATE INDEX "InventoryReconciliation_status_idx" ON "InventoryReconciliation"("status");

-- CreateIndex
CREATE INDEX "InventoryReconciliation_tenantId_idx" ON "InventoryReconciliation"("tenantId");

-- CreateIndex
CREATE INDEX "ReconciliationLineItem_productId_idx" ON "ReconciliationLineItem"("productId");

-- CreateIndex
CREATE INDEX "ReconciliationLineItem_reconciliationId_idx" ON "ReconciliationLineItem"("reconciliationId");

-- CreateIndex
CREATE UNIQUE INDEX "RfqRequest_uuid_key" ON "RfqRequest"("uuid");

-- CreateIndex
CREATE INDEX "RfqRequest_buyerId_idx" ON "RfqRequest"("buyerId");

-- CreateIndex
CREATE INDEX "RfqRequest_status_idx" ON "RfqRequest"("status");

-- CreateIndex
CREATE INDEX "RfqRequest_supplierId_idx" ON "RfqRequest"("supplierId");

-- CreateIndex
CREATE INDEX "RfqRequest_tenantId_idx" ON "RfqRequest"("tenantId");

-- CreateIndex
CREATE INDEX "RfqRequest_tenantId_contractBaselineId_idx" ON "RfqRequest"("tenantId", "contractBaselineId");

-- CreateIndex
CREATE INDEX "RfqRequest_tenantId_catalogItemId_idx" ON "RfqRequest"("tenantId", "catalogItemId");

-- CreateIndex
CREATE INDEX "RfqRequest_catalogStagingItemId_idx" ON "RfqRequest"("catalogStagingItemId");

-- CreateIndex
CREATE INDEX "RfqRequest_tenantId_buyerId_status_idx" ON "RfqRequest"("tenantId", "buyerId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "RfqRequest_tenantId_buyerId_idempotencyKey_key" ON "RfqRequest"("tenantId", "buyerId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogTaxonomy_code_key" ON "CatalogTaxonomy"("code");

-- CreateIndex
CREATE INDEX "CatalogTaxonomy_parentId_sortOrder_idx" ON "CatalogTaxonomy"("parentId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogImportBatch_sourceChecksum_key" ON "CatalogImportBatch"("sourceChecksum");

-- CreateIndex
CREATE INDEX "CatalogImportBatch_status_createdAt_idx" ON "CatalogImportBatch"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CatalogStagingItem_categoryId_status_idx" ON "CatalogStagingItem"("categoryId", "status");

-- CreateIndex
CREATE INDEX "CatalogStagingItem_taxCodeScheme_egsCode_idx" ON "CatalogStagingItem"("taxCodeScheme", "egsCode");

-- CreateIndex
CREATE INDEX "CatalogStagingItem_deletedAt_idx" ON "CatalogStagingItem"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogStagingItem_normalizedKey_categoryId_importBatchId_key" ON "CatalogStagingItem"("normalizedKey", "categoryId", "importBatchId");

-- CreateIndex
CREATE INDEX "RfqSupplierAccess_supplierTenantId_supplierId_revokedAt_idx" ON "RfqSupplierAccess"("supplierTenantId", "supplierId", "revokedAt");

-- CreateIndex
CREATE INDEX "RfqSupplierAccess_hotelTenantId_rfqId_idx" ON "RfqSupplierAccess"("hotelTenantId", "rfqId");

-- CreateIndex
CREATE INDEX "RfqSupplierAccess_rfqId_respondedAt_idx" ON "RfqSupplierAccess"("rfqId", "respondedAt");

-- CreateIndex
CREATE UNIQUE INDEX "RfqSupplierAccess_rfqId_supplierId_supplierTenantId_key" ON "RfqSupplierAccess"("rfqId", "supplierId", "supplierTenantId");

-- CreateIndex
CREATE INDEX "ContractRateBaseline_tenantId_hotelId_productId_idx" ON "ContractRateBaseline"("tenantId", "hotelId", "productId");

-- CreateIndex
CREATE INDEX "ContractRateBaseline_tenantId_supplierId_idx" ON "ContractRateBaseline"("tenantId", "supplierId");

-- CreateIndex
CREATE INDEX "ContractRateBaseline_deletedAt_idx" ON "ContractRateBaseline"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProcurementQuote_uuid_key" ON "ProcurementQuote"("uuid");

-- CreateIndex
CREATE INDEX "ProcurementQuote_tenantId_rfqId_idx" ON "ProcurementQuote"("tenantId", "rfqId");

-- CreateIndex
CREATE INDEX "ProcurementQuote_supplierId_status_idx" ON "ProcurementQuote"("supplierId", "status");

-- CreateIndex
CREATE INDEX "ProcurementQuote_buyerId_status_idx" ON "ProcurementQuote"("buyerId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "OnboardingProgress_userId_key" ON "OnboardingProgress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "OnboardingProgress_uuid_key" ON "OnboardingProgress"("uuid");

-- CreateIndex
CREATE INDEX "OnboardingProgress_deletedAt_idx" ON "OnboardingProgress"("deletedAt");

-- CreateIndex
CREATE INDEX "OnboardingProgress_tenantId_idx" ON "OnboardingProgress"("tenantId");

-- CreateIndex
CREATE INDEX "OnboardingProgress_userId_idx" ON "OnboardingProgress"("userId");

-- CreateIndex
CREATE INDEX "AuthorityReceipt_tenantId_userId_idx" ON "AuthorityReceipt"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "AuthorityReceipt_userId_signedAt_idx" ON "AuthorityReceipt"("userId", "signedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CarrierProfile_userId_key" ON "CarrierProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CarrierProfile_uuid_key" ON "CarrierProfile"("uuid");

-- CreateIndex
CREATE INDEX "CarrierProfile_city_idx" ON "CarrierProfile"("city");

-- CreateIndex
CREATE INDEX "CarrierProfile_status_idx" ON "CarrierProfile"("status");

-- CreateIndex
CREATE INDEX "CarrierProfile_tenantId_idx" ON "CarrierProfile"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_uuid_key" ON "Shipment"("uuid");

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_assignmentId_key" ON "Shipment"("assignmentId");

-- CreateIndex
CREATE INDEX "Shipment_corridor_idx" ON "Shipment"("corridor");

-- CreateIndex
CREATE INDEX "Shipment_status_idx" ON "Shipment"("status");

-- CreateIndex
CREATE INDEX "Shipment_tenantId_idx" ON "Shipment"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "CarrierOrderAssignment_orderId_key" ON "CarrierOrderAssignment"("orderId");

-- CreateIndex
CREATE INDEX "CarrierOrderAssignment_carrierTenantId_status_idx" ON "CarrierOrderAssignment"("carrierTenantId", "status");

-- CreateIndex
CREATE INDEX "CarrierOrderAssignment_hotelTenantId_status_idx" ON "CarrierOrderAssignment"("hotelTenantId", "status");

-- CreateIndex
CREATE INDEX "CarrierOrderAssignment_carrierProfileId_idx" ON "CarrierOrderAssignment"("carrierProfileId");

-- CreateIndex
CREATE INDEX "CarrierOrderAssignment_deletedAt_idx" ON "CarrierOrderAssignment"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CorridorRoute_corridorName_key" ON "CorridorRoute"("corridorName");

-- CreateIndex
CREATE UNIQUE INDEX "CorridorRoute_uuid_key" ON "CorridorRoute"("uuid");

-- CreateIndex
CREATE INDEX "CorridorRoute_corridorName_idx" ON "CorridorRoute"("corridorName");

-- CreateIndex
CREATE UNIQUE INDEX "DockSlot_slotId_key" ON "DockSlot"("slotId");

-- CreateIndex
CREATE UNIQUE INDEX "DockSlot_uuid_key" ON "DockSlot"("uuid");

-- CreateIndex
CREATE INDEX "DockSlot_date_idx" ON "DockSlot"("date");

-- CreateIndex
CREATE INDEX "DockSlot_hotelId_idx" ON "DockSlot"("hotelId");

-- CreateIndex
CREATE INDEX "DockSlot_status_idx" ON "DockSlot"("status");

-- CreateIndex
CREATE INDEX "DockSlot_tenantId_idx" ON "DockSlot"("tenantId");

-- CreateIndex
CREATE INDEX "ConsumptionForecast_hotelId_idx" ON "ConsumptionForecast"("hotelId");

-- CreateIndex
CREATE INDEX "ConsumptionForecast_month_idx" ON "ConsumptionForecast"("month");

-- CreateIndex
CREATE INDEX "ConsumptionForecast_productId_idx" ON "ConsumptionForecast"("productId");

-- CreateIndex
CREATE INDEX "ConsumptionForecast_tenantId_idx" ON "ConsumptionForecast"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "ConsumptionForecast_tenantId_hotelId_productId_month_key" ON "ConsumptionForecast"("tenantId", "hotelId", "productId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariation_sku_key" ON "ProductVariation"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariation_uuid_key" ON "ProductVariation"("uuid");

-- CreateIndex
CREATE INDEX "ProductVariation_productId_idx" ON "ProductVariation"("productId");

-- CreateIndex
CREATE INDEX "ProductVariation_sku_idx" ON "ProductVariation"("sku");

-- CreateIndex
CREATE INDEX "ProductVariation_variantType_idx" ON "ProductVariation"("variantType");

-- CreateIndex
CREATE UNIQUE INDEX "EvidenceRecord_entityUuid_key" ON "EvidenceRecord"("entityUuid");

-- CreateIndex
CREATE UNIQUE INDEX "EvidenceRecord_uuid_key" ON "EvidenceRecord"("uuid");

-- CreateIndex
CREATE INDEX "EvidenceRecord_entityId_entityName_idx" ON "EvidenceRecord"("entityId", "entityName");

-- CreateIndex
CREATE INDEX "EvidenceRecord_entityUuid_idx" ON "EvidenceRecord"("entityUuid");

-- CreateIndex
CREATE INDEX "EvidenceRecord_tenantId_idx" ON "EvidenceRecord"("tenantId");

-- CreateIndex
CREATE INDEX "EvidenceRecord_status_idx" ON "EvidenceRecord"("status");

-- CreateIndex
CREATE UNIQUE INDEX "IntelligenceEdge_entityUuid_key" ON "IntelligenceEdge"("entityUuid");

-- CreateIndex
CREATE INDEX "IntelligenceEdge_entityId_relationshipType_idx" ON "IntelligenceEdge"("entityId", "relationshipType");

-- CreateIndex
CREATE INDEX "IntelligenceEdge_relatedEntityId_relationshipType_idx" ON "IntelligenceEdge"("relatedEntityId", "relationshipType");

-- CreateIndex
CREATE INDEX "IntelligenceEdge_tenantId_idx" ON "IntelligenceEdge"("tenantId");

-- CreateIndex
CREATE INDEX "IntelligenceEdge_entityUuid_idx" ON "IntelligenceEdge"("entityUuid");

-- CreateIndex
CREATE UNIQUE INDEX "SpendUploadRecord_uuid_uniq" ON "SpendUploadRecord"("uuid");

-- CreateIndex
CREATE INDEX "SpendUploadRecord_deleted_idx" ON "SpendUploadRecord"("deletedAt");

-- CreateIndex
CREATE INDEX "SpendUploadRecord_tenantId_idx" ON "SpendUploadRecord"("tenantId");

-- CreateIndex
CREATE INDEX "SpendUploadRecord_resolutionStatus_idx" ON "SpendUploadRecord"("resolutionStatus");

-- CreateIndex
CREATE INDEX "SpendUploadRecord_normalizedDate_idx" ON "SpendUploadRecord"("normalizedDate");

-- CreateIndex
CREATE INDEX "SpendUploadRecord_supplierId_idx" ON "SpendUploadRecord"("supplierId");

-- CreateIndex
CREATE INDEX "SpendUploadRecord_category_idx" ON "SpendUploadRecord"("category");

-- CreateIndex
CREATE UNIQUE INDEX "HotelEInvoiceImport_uuid_key" ON "HotelEInvoiceImport"("uuid");

-- CreateIndex
CREATE INDEX "HotelEInvoiceImport_tenantId_hotelId_idx" ON "HotelEInvoiceImport"("tenantId", "hotelId");

-- CreateIndex
CREATE INDEX "HotelEInvoiceImport_status_idx" ON "HotelEInvoiceImport"("status");

-- CreateIndex
CREATE INDEX "HotelEInvoiceImport_deletedAt_idx" ON "HotelEInvoiceImport"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierListIngestion_uuid_key" ON "SupplierListIngestion"("uuid");

-- CreateIndex
CREATE INDEX "SupplierListIngestion_tenantId_hotelEInvoiceImportId_idx" ON "SupplierListIngestion"("tenantId", "hotelEInvoiceImportId");

-- CreateIndex
CREATE INDEX "SupplierListIngestion_matchedProductId_idx" ON "SupplierListIngestion"("matchedProductId");

-- CreateIndex
CREATE INDEX "SupplierListIngestion_matchedSupplierId_idx" ON "SupplierListIngestion"("matchedSupplierId");

-- CreateIndex
CREATE INDEX "SupplierListIngestion_status_idx" ON "SupplierListIngestion"("status");

-- CreateIndex
CREATE INDEX "SupplierListIngestion_deletedAt_idx" ON "SupplierListIngestion"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectedSupplierPriceComparison_uuid_key" ON "ConnectedSupplierPriceComparison"("uuid");

-- CreateIndex
CREATE INDEX "ConnectedSupplierPriceComparison_tenantId_hotelId_productId_idx" ON "ConnectedSupplierPriceComparison"("tenantId", "hotelId", "productId");

-- CreateIndex
CREATE INDEX "ConnectedSupplierPriceComparison_tenantId_supplierId_idx" ON "ConnectedSupplierPriceComparison"("tenantId", "supplierId");

-- CreateIndex
CREATE INDEX "ConnectedSupplierPriceComparison_comparisonDate_idx" ON "ConnectedSupplierPriceComparison"("comparisonDate");

-- CreateIndex
CREATE INDEX "ConnectedSupplierPriceComparison_deletedAt_idx" ON "ConnectedSupplierPriceComparison"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "HotelConnector_uuid_key" ON "HotelConnector"("uuid");

-- CreateIndex
CREATE INDEX "HotelConnector_tenantId_hotelId_idx" ON "HotelConnector"("tenantId", "hotelId");

-- CreateIndex
CREATE INDEX "HotelConnector_status_idx" ON "HotelConnector"("status");

-- CreateIndex
CREATE INDEX "HotelConnector_deletedAt_idx" ON "HotelConnector"("deletedAt");

-- CreateIndex
CREATE INDEX "CatalogReceivingBatch_tenantId_status_receivedAt_idx" ON "CatalogReceivingBatch"("tenantId", "status", "receivedAt");

-- CreateIndex
CREATE INDEX "CatalogReceivingBatch_sourceUrl_idx" ON "CatalogReceivingBatch"("sourceUrl");

-- CreateIndex
CREATE INDEX "CatalogReceivingBatch_deletedAt_idx" ON "CatalogReceivingBatch"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogReceivingBatch_tenantId_payloadChecksum_key" ON "CatalogReceivingBatch"("tenantId", "payloadChecksum");

-- CreateIndex
CREATE INDEX "CatalogReceivingRecord_batchId_qualityStatus_taxonomyStatus_idx" ON "CatalogReceivingRecord"("batchId", "qualityStatus", "taxonomyStatus");

-- CreateIndex
CREATE INDEX "CatalogReceivingRecord_dedupeKey_receivedAt_idx" ON "CatalogReceivingRecord"("dedupeKey", "receivedAt");

-- CreateIndex
CREATE INDEX "CatalogReceivingRecord_directoryCandidateId_idx" ON "CatalogReceivingRecord"("directoryCandidateId");

-- CreateIndex
CREATE INDEX "CatalogReceivingRecord_rawSupplierName_idx" ON "CatalogReceivingRecord"("rawSupplierName");

-- CreateIndex
CREATE INDEX "CatalogReceivingRecord_deletedAt_idx" ON "CatalogReceivingRecord"("deletedAt");

-- CreateIndex
CREATE INDEX "CatalogAgentRun_batchId_stage_createdAt_idx" ON "CatalogAgentRun"("batchId", "stage", "createdAt");

-- CreateIndex
CREATE INDEX "ReceiptEvidenceFile_tenantId_createdAt_idx" ON "ReceiptEvidenceFile"("tenantId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryConfirmationCode_orderId_key" ON "DeliveryConfirmationCode"("orderId");

-- CreateIndex
CREATE INDEX "DeliveryConfirmationCode_hotelTenantId_idx" ON "DeliveryConfirmationCode"("hotelTenantId");

-- CreateIndex
CREATE INDEX "DeliveryConfirmationCode_carrierTenantId_idx" ON "DeliveryConfirmationCode"("carrierTenantId");

-- CreateIndex
CREATE INDEX "LogisticsProviderCredential_tenantId_idx" ON "LogisticsProviderCredential"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsProviderCredential_tenantId_providerId_key" ON "LogisticsProviderCredential"("tenantId", "providerId");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformCommission_orderId_key" ON "PlatformCommission"("orderId");

-- CreateIndex
CREATE INDEX "PlatformCommission_tenantId_supplierId_idx" ON "PlatformCommission"("tenantId", "supplierId");

-- CreateIndex
CREATE INDEX "HotelVendorPrice_tenantId_hotelId_idx" ON "HotelVendorPrice"("tenantId", "hotelId");

-- CreateIndex
CREATE INDEX "HotelVendorPrice_supplierId_idx" ON "HotelVendorPrice"("supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "HotelVendorPrice_hotelId_supplierId_productId_key" ON "HotelVendorPrice"("hotelId", "supplierId", "productId");

-- CreateIndex
CREATE INDEX "HotelApprovedVendor_tenantId_hotelId_idx" ON "HotelApprovedVendor"("tenantId", "hotelId");

-- CreateIndex
CREATE UNIQUE INDEX "HotelApprovedVendor_hotelId_supplierId_key" ON "HotelApprovedVendor"("hotelId", "supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "NetworkSource_name_key" ON "NetworkSource"("name");

-- CreateIndex
CREATE INDEX "NetworkSource_permissionStatus_idx" ON "NetworkSource"("permissionStatus");

-- CreateIndex
CREATE INDEX "NetworkCatalogItem_sourceId_idx" ON "NetworkCatalogItem"("sourceId");

-- CreateIndex
CREATE INDEX "NetworkCatalogItem_name_idx" ON "NetworkCatalogItem"("name");

-- CreateIndex
CREATE INDEX "NetworkCatalogItem_category_idx" ON "NetworkCatalogItem"("category");

-- CreateIndex
CREATE INDEX "ChartOfAccount_tenantId_hotelId_idx" ON "ChartOfAccount"("tenantId", "hotelId");

-- CreateIndex
CREATE INDEX "ChartOfAccount_tenantId_accountType_idx" ON "ChartOfAccount"("tenantId", "accountType");

-- CreateIndex
CREATE UNIQUE INDEX "ChartOfAccount_tenantId_hotelId_code_key" ON "ChartOfAccount"("tenantId", "hotelId", "code");

-- CreateIndex
CREATE INDEX "JournalLine_tenantId_entryId_idx" ON "JournalLine"("tenantId", "entryId");

-- CreateIndex
CREATE INDEX "JournalLine_accountId_idx" ON "JournalLine"("accountId");

-- CreateIndex
CREATE INDEX "ToleranceRule_tenantId_status_idx" ON "ToleranceRule"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ToleranceRule_tenantId_category_key" ON "ToleranceRule"("tenantId", "category");

-- CreateIndex
CREATE INDEX "CreditLine_tenantId_hotelId_idx" ON "CreditLine"("tenantId", "hotelId");

-- CreateIndex
CREATE INDEX "CreditLine_hotelId_idx" ON "CreditLine"("hotelId");

-- CreateIndex
CREATE INDEX "Schedule_tenantId_status_dueDate_idx" ON "Schedule"("tenantId", "status", "dueDate");

-- CreateIndex
CREATE INDEX "Schedule_hotelId_dueDate_idx" ON "Schedule"("hotelId", "dueDate");

-- CreateIndex
CREATE INDEX "Schedule_invoiceId_idx" ON "Schedule"("invoiceId");

-- CreateIndex
CREATE INDEX "Schedule_fundingId_idx" ON "Schedule"("fundingId");

-- CreateIndex
CREATE INDEX "PaymentAllocation_paymentId_idx" ON "PaymentAllocation"("paymentId");

-- CreateIndex
CREATE INDEX "PaymentAllocation_scheduleId_idx" ON "PaymentAllocation"("scheduleId");

-- CreateIndex
CREATE INDEX "InterestAccrual_tenantId_status_idx" ON "InterestAccrual"("tenantId", "status");

-- CreateIndex
CREATE INDEX "InterestAccrual_scheduleId_idx" ON "InterestAccrual"("scheduleId");

-- CreateIndex
CREATE INDEX "DisputeCredit_tenantId_status_idx" ON "DisputeCredit"("tenantId", "status");

-- CreateIndex
CREATE INDEX "DisputeCredit_invoiceId_idx" ON "DisputeCredit"("invoiceId");

-- CreateIndex
CREATE INDEX "AccountingEvent_tenantId_eventType_idx" ON "AccountingEvent"("tenantId", "eventType");

-- CreateIndex
CREATE INDEX "AccountingEvent_entityType_entityId_idx" ON "AccountingEvent"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AccountingEvent_timestamp_idx" ON "AccountingEvent"("timestamp");

-- CreateIndex
CREATE INDEX "InterestAccrualRule_tenantId_status_idx" ON "InterestAccrualRule"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "InterestAccrualRule_tenantId_ruleType_effectiveFrom_key" ON "InterestAccrualRule"("tenantId", "ruleType", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "TermsAndConditions_uuid_uniq" ON "TermsAndConditions"("uuid");

-- CreateIndex
CREATE INDEX "TermsAndConditions_tenantId_hotelId_status_idx" ON "TermsAndConditions"("tenantId", "hotelId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "TermsAndConditions_tenantId_hotelId_version_key" ON "TermsAndConditions"("tenantId", "hotelId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "Disclosure_uuid_uniq" ON "Disclosure"("uuid");

-- CreateIndex
CREATE INDEX "Disclosure_tenantId_type_idx" ON "Disclosure"("tenantId", "type");

-- CreateIndex
CREATE INDEX "Disclosure_tenantId_isSigned_idx" ON "Disclosure"("tenantId", "isSigned");

-- CreateIndex
CREATE UNIQUE INDEX "ConsentSignoff_uuid_uniq" ON "ConsentSignoff"("uuid");

-- CreateIndex
CREATE INDEX "ConsentSignoff_tenantId_status_idx" ON "ConsentSignoff"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ConsentSignoff_tenantId_signedBy_termsAndConditionsId_key" ON "ConsentSignoff"("tenantId", "signedBy", "termsAndConditionsId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_uuid_key" ON "PurchaseOrder"("uuid");

-- CreateIndex
CREATE INDEX "PurchaseOrder_tenantId_journeyState_idx" ON "PurchaseOrder"("tenantId", "journeyState");

-- CreateIndex
CREATE INDEX "PurchaseOrder_hotelId_idx" ON "PurchaseOrder"("hotelId");

-- CreateIndex
CREATE INDEX "PurchaseOrder_departmentId_idx" ON "PurchaseOrder"("departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrderLineItem_uuid_key" ON "PurchaseOrderLineItem"("uuid");

-- CreateIndex
CREATE INDEX "PurchaseOrderLineItem_purchaseOrderId_idx" ON "PurchaseOrderLineItem"("purchaseOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrderApproval_uuid_key" ON "PurchaseOrderApproval"("uuid");

-- CreateIndex
CREATE INDEX "PurchaseOrderApproval_purchaseOrderId_gate_idx" ON "PurchaseOrderApproval"("purchaseOrderId", "gate");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrderHistory_uuid_key" ON "PurchaseOrderHistory"("uuid");

-- CreateIndex
CREATE INDEX "PurchaseOrderHistory_purchaseOrderId_createdAt_idx" ON "PurchaseOrderHistory"("purchaseOrderId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SolverApprovalWaitPeriod_uuid_key" ON "SolverApprovalWaitPeriod"("uuid");

-- CreateIndex
CREATE INDEX "SolverApprovalWaitPeriod_tenantId_supplierId_hotelId_status_idx" ON "SolverApprovalWaitPeriod"("tenantId", "supplierId", "hotelId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOption_uuid_key" ON "PurchaseOption"("uuid");

-- CreateIndex
CREATE INDEX "PurchaseOption_purchaseOrderId_optionType_idx" ON "PurchaseOption"("purchaseOrderId", "optionType");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentBudgetEstablishment_uuid_key" ON "DepartmentBudgetEstablishment"("uuid");

-- CreateIndex
CREATE INDEX "DepartmentBudgetEstablishment_tenantId_departmentId_status_idx" ON "DepartmentBudgetEstablishment"("tenantId", "departmentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentBudgetAssignment_uuid_key" ON "DepartmentBudgetAssignment"("uuid");

-- CreateIndex
CREATE INDEX "DepartmentBudgetAssignment_establishmentId_idx" ON "DepartmentBudgetAssignment"("establishmentId");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentBudget_uuid_key" ON "DepartmentBudget"("uuid");

-- CreateIndex
CREATE INDEX "DepartmentBudget_tenantId_departmentId_status_periodStart_p_idx" ON "DepartmentBudget"("tenantId", "departmentId", "status", "periodStart", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "DimensionRecord_uuid_key" ON "DimensionRecord"("uuid");

-- CreateIndex
CREATE INDEX "DimensionRecord_storeId_topic_category_key_computedAt_idx" ON "DimensionRecord"("storeId", "topic", "category", "key", "computedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LatestPriceWinnerHeat_uuid_key" ON "LatestPriceWinnerHeat"("uuid");

-- CreateIndex
CREATE INDEX "LatestPriceWinnerHeat_storeId_topic_category_key_measuredAt_idx" ON "LatestPriceWinnerHeat"("storeId", "topic", "category", "key", "measuredAt");

-- CreateIndex
CREATE UNIQUE INDEX "TimeSpentRecord_uuid_key" ON "TimeSpentRecord"("uuid");

-- CreateIndex
CREATE INDEX "TimeSpentRecord_storeId_key_windowType_computedAt_idx" ON "TimeSpentRecord"("storeId", "key", "windowType", "computedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AiChatSession_uuid_key" ON "AiChatSession"("uuid");

-- CreateIndex
CREATE INDEX "AiChatSession_userId_tenantId_idx" ON "AiChatSession"("userId", "tenantId");

-- CreateIndex
CREATE INDEX "AiChatSession_workspaceId_status_idx" ON "AiChatSession"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DimensionStore_uuid_key" ON "DimensionStore"("uuid");

-- CreateIndex
CREATE INDEX "DimensionStore_tenantId_status_idx" ON "DimensionStore"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DimensionStoreConfig_uuid_key" ON "DimensionStoreConfig"("uuid");

-- CreateIndex
CREATE INDEX "DimensionStoreConfig_storeId_idx" ON "DimensionStoreConfig"("storeId");

-- CreateIndex
CREATE UNIQUE INDEX "DimensionStoreTopicConfig_uuid_key" ON "DimensionStoreTopicConfig"("uuid");

-- CreateIndex
CREATE UNIQUE INDEX "DimensionStoreTopicConfig_storeId_topic_key" ON "DimensionStoreTopicConfig"("storeId", "topic");

-- CreateIndex
CREATE UNIQUE INDEX "PublisherLogKey_keyHash_key" ON "PublisherLogKey"("keyHash");

-- CreateIndex
CREATE UNIQUE INDEX "PublisherLogKey_rowHash_key" ON "PublisherLogKey"("rowHash");

-- CreateIndex
CREATE UNIQUE INDEX "PublisherLogKey_uuid_key" ON "PublisherLogKey"("uuid");

-- CreateIndex
CREATE INDEX "PublisherLogKey_tenantId_category_sku_idx" ON "PublisherLogKey"("tenantId", "category", "sku");

-- CreateIndex
CREATE INDEX "PublisherLogKey_tenantId_publisherSlug_idx" ON "PublisherLogKey"("tenantId", "publisherSlug");

-- CreateIndex
CREATE UNIQUE INDEX "FunderReadinessRow_funderReadinessId_key" ON "FunderReadinessRow"("funderReadinessId");

-- CreateIndex
CREATE UNIQUE INDEX "FunderReadinessRow_uuid_key" ON "FunderReadinessRow"("uuid");

-- CreateIndex
CREATE INDEX "FunderReadinessRow_tenantId_status_idx" ON "FunderReadinessRow"("tenantId", "status");

-- CreateIndex
CREATE INDEX "FunderReadinessRow_tenantId_gateOutcome_idx" ON "FunderReadinessRow"("tenantId", "gateOutcome");

-- CreateIndex
CREATE INDEX "FunderReadinessRow_deadlineAt_idx" ON "FunderReadinessRow"("deadlineAt");

-- CreateIndex
CREATE UNIQUE INDEX "PublisherItem_rowHash_key" ON "PublisherItem"("rowHash");

-- CreateIndex
CREATE INDEX "PublisherItem_tenantId_publisherSlug_idx" ON "PublisherItem"("tenantId", "publisherSlug");

-- CreateIndex
CREATE INDEX "PublisherItem_tenantId_dnaCategory_idx" ON "PublisherItem"("tenantId", "dnaCategory");

-- CreateIndex
CREATE UNIQUE INDEX "PublisherItem_tenantId_rowHash_key" ON "PublisherItem"("tenantId", "rowHash");

-- CreateIndex
CREATE UNIQUE INDEX "PublisherItem_tenantId_dnaCategory_productKey_key" ON "PublisherItem"("tenantId", "dnaCategory", "productKey");

-- CreateIndex
CREATE UNIQUE INDEX "ErpOutbox_outboxId_key" ON "ErpOutbox"("outboxId");

-- CreateIndex
CREATE INDEX "ErpOutbox_tenantId_status_idx" ON "ErpOutbox"("tenantId", "status");

-- CreateIndex
CREATE INDEX "ErpOutbox_entity_entityId_idx" ON "ErpOutbox"("entity", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "FunderConnectorConfig_tenantId_funderId_key" ON "FunderConnectorConfig"("tenantId", "funderId");

-- CreateIndex
CREATE INDEX "FunderOnboardingSession_tenantId_funderId_status_idx" ON "FunderOnboardingSession"("tenantId", "funderId", "status");

-- CreateIndex
CREATE INDEX "FunderOnboardingSession_userId_idx" ON "FunderOnboardingSession"("userId");

-- CreateIndex
CREATE INDEX "FinancingRequest_tenantId_funderId_status_idx" ON "FinancingRequest"("tenantId", "funderId", "status");

-- CreateIndex
CREATE INDEX "FinancingRequest_userId_idx" ON "FinancingRequest"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancingRequest_tenantId_idempotencyKey_key" ON "FinancingRequest"("tenantId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "ProcurementRequisition_tenantId_status_idx" ON "ProcurementRequisition"("tenantId", "status");

-- CreateIndex
CREATE INDEX "ProcurementRequisition_requestedById_idx" ON "ProcurementRequisition"("requestedById");

-- CreateIndex
CREATE INDEX "_PermissionToRole_B_index" ON "_PermissionToRole"("B");

-- AddForeignKey
ALTER TABLE "Tenant" ADD CONSTRAINT "Tenant_parent_fkey" FOREIGN KEY ("parentTenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Role" ADD CONSTRAINT "Role_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hotel" ADD CONSTRAINT "Hotel_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_factoringCompanyId_fkey" FOREIGN KEY ("factoringCompanyId") REFERENCES "FactoringCompany"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionGrant" ADD CONSTRAINT "UserPermissionGrant_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionGrant" ADD CONSTRAINT "UserPermissionGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionGrant" ADD CONSTRAINT "UserPermissionGrant_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPermissionGrant" ADD CONSTRAINT "UserPermissionGrant_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentCategoryAccess" ADD CONSTRAINT "DepartmentCategoryAccess_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentCategoryAccess" ADD CONSTRAINT "DepartmentCategoryAccess_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_primaryApproverId_fkey" FOREIGN KEY ("primaryApproverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_secondaryApproverId_fkey" FOREIGN KEY ("secondaryApproverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PairingCode" ADD CONSTRAINT "PairingCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryZone" ADD CONSTRAINT "DeliveryZone_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryZone" ADD CONSTRAINT "DeliveryZone_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectoryCandidate" ADD CONSTRAINT "DirectoryCandidate_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DirectorySource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectoryProfile" ADD CONSTRAINT "DirectoryProfile_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "DirectoryCandidate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductSeasonality" ADD CONSTRAINT "ProductSeasonality_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductSeasonality" ADD CONSTRAINT "ProductSeasonality_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_procurementApprovalPolicyId_fkey" FOREIGN KEY ("procurementApprovalPolicyId") REFERENCES "ProcurementApprovalPolicy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_scheduledOrderId_fkey" FOREIGN KEY ("scheduledOrderId") REFERENCES "ScheduledOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_affectedSupplierId_fkey" FOREIGN KEY ("affectedSupplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_affectedProductId_fkey" FOREIGN KEY ("affectedProductId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsLedger" ADD CONSTRAINT "SavingsLedger_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsLedger" ADD CONSTRAINT "SavingsLedger_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsLedger" ADD CONSTRAINT "SavingsLedger_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsLedger" ADD CONSTRAINT "SavingsLedger_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsLedger" ADD CONSTRAINT "SavingsLedger_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsLedger" ADD CONSTRAINT "SavingsLedger_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderApproval" ADD CONSTRAINT "OrderApproval_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderApproval" ADD CONSTRAINT "OrderApproval_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_consolidatedInvoiceId_fkey" FOREIGN KEY ("consolidatedInvoiceId") REFERENCES "ConsolidatedInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_factoringCompanyId_fkey" FOREIGN KEY ("factoringCompanyId") REFERENCES "FactoringCompany"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EtaCredential" ADD CONSTRAINT "EtaCredential_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EtaDeadLetterJob" ADD CONSTRAINT "EtaDeadLetterJob_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EtaDeadLetterJob" ADD CONSTRAINT "EtaDeadLetterJob_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpendRecord" ADD CONSTRAINT "SpendRecord_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpendRecord" ADD CONSTRAINT "SpendRecord_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NetworkTransaction" ADD CONSTRAINT "NetworkTransaction_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NetworkTransactionEvent" ADD CONSTRAINT "NetworkTransactionEvent_networkTransactionId_fkey" FOREIGN KEY ("networkTransactionId") REFERENCES "NetworkTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NetworkTransactionEvent" ADD CONSTRAINT "NetworkTransactionEvent_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NetworkTransactionEvent" ADD CONSTRAINT "NetworkTransactionEvent_auditLogId_fkey" FOREIGN KEY ("auditLogId") REFERENCES "AuditLog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NetworkTransactionEvent" ADD CONSTRAINT "NetworkTransactionEvent_supersedesEventId_fkey" FOREIGN KEY ("supersedesEventId") REFERENCES "NetworkTransactionEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactoringCompany" ADD CONSTRAINT "FactoringCompany_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_factoringCompanyId_fkey" FOREIGN KEY ("factoringCompanyId") REFERENCES "FactoringCompany"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactoringRequest" ADD CONSTRAINT "FactoringRequest_consolidatedInvoiceId_fkey" FOREIGN KEY ("consolidatedInvoiceId") REFERENCES "ConsolidatedInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactoringRequest" ADD CONSTRAINT "FactoringRequest_factoringCompanyId_fkey" FOREIGN KEY ("factoringCompanyId") REFERENCES "FactoringCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactoringRequest" ADD CONSTRAINT "FactoringRequest_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactoringRequest" ADD CONSTRAINT "FactoringRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoSubscription" ADD CONSTRAINT "InvoSubscription_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoSubscription" ADD CONSTRAINT "InvoSubscription_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentProcessing" ADD CONSTRAINT "DocumentProcessing_hotelInvoiceId_fkey" FOREIGN KEY ("hotelInvoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentProcessing" ADD CONSTRAINT "DocumentProcessing_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentProcessing" ADD CONSTRAINT "DocumentProcessing_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogisticsHub" ADD CONSTRAINT "LogisticsHub_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_hubId_fkey" FOREIGN KEY ("hubId") REFERENCES "LogisticsHub"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripStop" ADD CONSTRAINT "TripStop_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripStop" ADD CONSTRAINT "TripStop_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripStop" ADD CONSTRAINT "TripStop_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripStop" ADD CONSTRAINT "TripStop_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Outlet" ADD CONSTRAINT "Outlet_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Outlet" ADD CONSTRAINT "Outlet_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierAudit" ADD CONSTRAINT "SupplierAudit_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierAudit" ADD CONSTRAINT "SupplierAudit_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditFacility" ADD CONSTRAINT "CreditFacility_factoringCompanyId_fkey" FOREIGN KEY ("factoringCompanyId") REFERENCES "FactoringCompany"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditFacility" ADD CONSTRAINT "CreditFacility_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditFacility" ADD CONSTRAINT "CreditFacility_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidatedOrder" ADD CONSTRAINT "ConsolidatedOrder_hubId_fkey" FOREIGN KEY ("hubId") REFERENCES "LogisticsHub"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidatedOrder" ADD CONSTRAINT "ConsolidatedOrder_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidatedOrder" ADD CONSTRAINT "ConsolidatedOrder_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidatedInvoice" ADD CONSTRAINT "ConsolidatedInvoice_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidatedInvoice" ADD CONSTRAINT "ConsolidatedInvoice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelSupplier" ADD CONSTRAINT "HotelSupplier_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelSupplier" ADD CONSTRAINT "HotelSupplier_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelSupplier" ADD CONSTRAINT "HotelSupplier_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventorySnapshot" ADD CONSTRAINT "InventorySnapshot_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventorySnapshot" ADD CONSTRAINT "InventorySnapshot_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalInventoryCount" ADD CONSTRAINT "PhysicalInventoryCount_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalInventoryCount" ADD CONSTRAINT "PhysicalInventoryCount_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalInventoryCount" ADD CONSTRAINT "PhysicalInventoryCount_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierStock" ADD CONSTRAINT "SupplierStock_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierStock" ADD CONSTRAINT "SupplierStock_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierStock" ADD CONSTRAINT "SupplierStock_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cart" ADD CONSTRAINT "Cart_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cart" ADD CONSTRAINT "Cart_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cart" ADD CONSTRAINT "Cart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "Cart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Competitor" ADD CONSTRAINT "Competitor_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketInsight" ADD CONSTRAINT "MarketInsight_competitorId_fkey" FOREIGN KEY ("competitorId") REFERENCES "Competitor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketInsight" ADD CONSTRAINT "MarketInsight_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeatureProposal" ADD CONSTRAINT "FeatureProposal_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SwarmJob" ADD CONSTRAINT "SwarmJob_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SwarmMemory" ADD CONSTRAINT "SwarmMemory_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutreachLog" ADD CONSTRAINT "OutreachLog_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAddress" ADD CONSTRAINT "UserAddress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiUsage" ADD CONSTRAINT "AiUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SampleRequest" ADD CONSTRAINT "SampleRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "SocialCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditLineApplication" ADD CONSTRAINT "CreditLineApplication_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunderReadinessCheck" ADD CONSTRAINT "FunderReadinessCheck_consentRecordId_fkey" FOREIGN KEY ("consentRecordId") REFERENCES "ConsentRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunderReadinessCheck" ADD CONSTRAINT "FunderReadinessCheck_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunderReadinessCheck" ADD CONSTRAINT "FunderReadinessCheck_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OlivCreditFacility" ADD CONSTRAINT "OlivCreditFacility_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OlivCreditFacility" ADD CONSTRAINT "OlivCreditFacility_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OlivSyncLog" ADD CONSTRAINT "OlivSyncLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactoringTransaction" ADD CONSTRAINT "FactoringTransaction_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OlivOnboardingAudit" ADD CONSTRAINT "OlivOnboardingAudit_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AISubscription" ADD CONSTRAINT "AISubscription_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForecastAccuracy" ADD CONSTRAINT "ForecastAccuracy_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_thread_fkey" FOREIGN KEY ("threadId") REFERENCES "MessageThread"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_user_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotifPref_user_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "PaymentTerm" ADD CONSTRAINT "PaymentTerm_tenant_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ProductTierPrice" ADD CONSTRAINT "ProductTierPrice_product_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_order_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "GoodsReceiptNote" ADD CONSTRAINT "GoodsReceiptNote_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptNote" ADD CONSTRAINT "GoodsReceiptNote_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptNote" ADD CONSTRAINT "GoodsReceiptNote_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptNote" ADD CONSTRAINT "GoodsReceiptNote_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptNote" ADD CONSTRAINT "GoodsReceiptNote_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrnLineItem" ADD CONSTRAINT "GrnLineItem_grnId_fkey" FOREIGN KEY ("grnId") REFERENCES "GoodsReceiptNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrnLineItem" ADD CONSTRAINT "GrnLineItem_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrnLineItem" ADD CONSTRAINT "GrnLineItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workspace" ADD CONSTRAINT "Workspace_tenant_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "InvoPartner" ADD CONSTRAINT "InvoPartner_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledOrder" ADD CONSTRAINT "ScheduledOrder_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledOrder" ADD CONSTRAINT "ScheduledOrder_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledOrder" ADD CONSTRAINT "ScheduledOrder_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledOrderItem" ADD CONSTRAINT "ScheduledOrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledOrderItem" ADD CONSTRAINT "ScheduledOrderItem_scheduledOrderId_fkey" FOREIGN KEY ("scheduledOrderId") REFERENCES "ScheduledOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushToken" ADD CONSTRAINT "PushToken_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushToken" ADD CONSTRAINT "PushToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryReconciliation" ADD CONSTRAINT "InventoryReconciliation_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryReconciliation" ADD CONSTRAINT "InventoryReconciliation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationLineItem" ADD CONSTRAINT "ReconciliationLineItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationLineItem" ADD CONSTRAINT "ReconciliationLineItem_reconciliationId_fkey" FOREIGN KEY ("reconciliationId") REFERENCES "InventoryReconciliation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RfqRequest" ADD CONSTRAINT "RfqRequest_contractBaselineId_fkey" FOREIGN KEY ("contractBaselineId") REFERENCES "ContractRateBaseline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContractRateBaseline" ADD CONSTRAINT "ContractRateBaseline_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContractRateBaseline" ADD CONSTRAINT "ContractRateBaseline_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContractRateBaseline" ADD CONSTRAINT "ContractRateBaseline_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContractRateBaseline" ADD CONSTRAINT "ContractRateBaseline_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementQuote" ADD CONSTRAINT "ProcurementQuote_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "RfqRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementQuote" ADD CONSTRAINT "ProcurementQuote_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementQuote" ADD CONSTRAINT "ProcurementQuote_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementQuote" ADD CONSTRAINT "ProcurementQuote_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnboardingProgress" ADD CONSTRAINT "OnboardingProgress_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnboardingProgress" ADD CONSTRAINT "OnboardingProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthorityReceipt" ADD CONSTRAINT "AuthorityReceipt_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthorityReceipt" ADD CONSTRAINT "AuthorityReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarrierProfile" ADD CONSTRAINT "CarrierProfile_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarrierProfile" ADD CONSTRAINT "CarrierProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "CarrierOrderAssignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarrierOrderAssignment" ADD CONSTRAINT "CarrierOrderAssignment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarrierOrderAssignment" ADD CONSTRAINT "CarrierOrderAssignment_carrierProfileId_fkey" FOREIGN KEY ("carrierProfileId") REFERENCES "CarrierProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsumptionForecast" ADD CONSTRAINT "ConsumptionForecast_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsumptionForecast" ADD CONSTRAINT "ConsumptionForecast_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsumptionForecast" ADD CONSTRAINT "ConsumptionForecast_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariation" ADD CONSTRAINT "ProductVariation_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceRecord" ADD CONSTRAINT "EvidenceRecord_auditLogId_fkey" FOREIGN KEY ("auditLogId") REFERENCES "AuditLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelligenceEdge" ADD CONSTRAINT "IntelligenceEdge_auditLogId_fkey" FOREIGN KEY ("auditLogId") REFERENCES "AuditLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpendUploadRecord" ADD CONSTRAINT "SpendUploadRecord_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpendUploadRecord" ADD CONSTRAINT "SpendUploadRecord_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpendUploadRecord" ADD CONSTRAINT "SpendUploadRecord_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelEInvoiceImport" ADD CONSTRAINT "HotelEInvoiceImport_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelEInvoiceImport" ADD CONSTRAINT "HotelEInvoiceImport_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierListIngestion" ADD CONSTRAINT "SupplierListIngestion_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierListIngestion" ADD CONSTRAINT "SupplierListIngestion_hotelEInvoiceImportId_fkey" FOREIGN KEY ("hotelEInvoiceImportId") REFERENCES "HotelEInvoiceImport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectedSupplierPriceComparison" ADD CONSTRAINT "ConnectedSupplierPriceComparison_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectedSupplierPriceComparison" ADD CONSTRAINT "ConnectedSupplierPriceComparison_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectedSupplierPriceComparison" ADD CONSTRAINT "ConnectedSupplierPriceComparison_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectedSupplierPriceComparison" ADD CONSTRAINT "ConnectedSupplierPriceComparison_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelConnector" ADD CONSTRAINT "HotelConnector_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelConnector" ADD CONSTRAINT "HotelConnector_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogReceivingBatch" ADD CONSTRAINT "CatalogReceivingBatch_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogReceivingRecord" ADD CONSTRAINT "CatalogReceivingRecord_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "CatalogReceivingBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogReceivingRecord" ADD CONSTRAINT "CatalogReceivingRecord_directoryCandidateId_fkey" FOREIGN KEY ("directoryCandidateId") REFERENCES "DirectoryCandidate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogAgentRun" ADD CONSTRAINT "CatalogAgentRun_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "CatalogReceivingBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NetworkCatalogItem" ADD CONSTRAINT "NetworkCatalogItem_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "NetworkSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ChartOfAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TermsAndConditions" ADD CONSTRAINT "TermsAndConditions_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TermsAndConditions" ADD CONSTRAINT "TermsAndConditions_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Disclosure" ADD CONSTRAINT "Disclosure_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Disclosure" ADD CONSTRAINT "Disclosure_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentSignoff" ADD CONSTRAINT "ConsentSignoff_termsAndConditionsId_fkey" FOREIGN KEY ("termsAndConditionsId") REFERENCES "TermsAndConditions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentSignoff" ADD CONSTRAINT "ConsentSignoff_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentSignoff" ADD CONSTRAINT "ConsentSignoff_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderLineItem" ADD CONSTRAINT "PurchaseOrderLineItem_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderApproval" ADD CONSTRAINT "PurchaseOrderApproval_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderHistory" ADD CONSTRAINT "PurchaseOrderHistory_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOption" ADD CONSTRAINT "PurchaseOption_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublisherLogKey" ADD CONSTRAINT "PublisherLogKey_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunderReadinessRow" ADD CONSTRAINT "FunderReadinessRow_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublisherItem" ADD CONSTRAINT "PublisherItem_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ErpOutbox" ADD CONSTRAINT "ErpOutbox_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunderConnectorConfig" ADD CONSTRAINT "FunderConnectorConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunderOnboardingSession" ADD CONSTRAINT "FunderOnboardingSession_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FunderOnboardingSession" ADD CONSTRAINT "FunderOnboardingSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancingRequest" ADD CONSTRAINT "FinancingRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancingRequest" ADD CONSTRAINT "FinancingRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementRequisition" ADD CONSTRAINT "ProcurementRequisition_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcurementRequisition" ADD CONSTRAINT "ProcurementRequisition_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PermissionToRole" ADD CONSTRAINT "_PermissionToRole_A_fkey" FOREIGN KEY ("A") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PermissionToRole" ADD CONSTRAINT "_PermissionToRole_B_fkey" FOREIGN KEY ("B") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

