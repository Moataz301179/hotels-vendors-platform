-- PostgreSQL-only schema controls that Prisma's schema language cannot express.
-- Extracted from the historical migration files (whose bytes are preserved and
-- checksummed) so a clean PostgreSQL baseline built from prisma/schema.prisma
-- carries the same indexes, CHECK constraints and triggers as the production
-- estate. Idempotent: safe to re-run.

-- 1. Partial unique indexes (from 20261002170000 / 20261002173000).
CREATE UNIQUE INDEX IF NOT EXISTS "ProcurementQuote_uuid_key" ON "ProcurementQuote"("uuid") WHERE "uuid" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "Opportunity_uuid_key" ON "Opportunity"("uuid") WHERE "uuid" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "SavingsLedger_uuid_key" ON "SavingsLedger"("uuid") WHERE "uuid" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "IntelligenceEdge_entityUuid_key" ON "IntelligenceEdge"("entityUuid") WHERE "entityUuid" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "SpendUploadRecord_uuid_key" ON "SpendUploadRecord"("uuid") WHERE "uuid" IS NOT NULL;

-- 2. Governance tenant-integrity trigger (latest OID-dispatch version from 20261013150000).
CREATE OR REPLACE FUNCTION hv_assert_governance_tenant_integrity()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  expected_tenant_id TEXT;
BEGIN
  IF TG_RELID = 'public."User"'::regclass THEN
    IF NEW."departmentId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "Department" d
      WHERE d.id = NEW."departmentId" AND d."tenantId" = NEW."tenantId"
        AND d."isActive" = true AND d."deletedAt" IS NULL
    ) THEN
      RAISE EXCEPTION 'Department must be active and belong to the user tenant';
    END IF;
  ELSIF TG_RELID = 'public."DepartmentCategoryAccess"'::regclass THEN
    IF NEW."createdById" IS NOT NULL THEN
      SELECT d."tenantId" INTO expected_tenant_id
      FROM "Department" d WHERE d.id = NEW."departmentId";
      IF expected_tenant_id IS NULL OR NOT EXISTS (
        SELECT 1 FROM "User" u
        WHERE u.id = NEW."createdById" AND u."tenantId" = expected_tenant_id
          AND u.status = 'ACTIVE' AND u."deletedAt" IS NULL
      ) THEN
        RAISE EXCEPTION 'Category-access grant creator must be active in the department tenant';
      END IF;
    END IF;
  ELSIF TG_RELID = 'public."ProcurementApprovalPolicy"'::regclass THEN
    IF NEW."departmentId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "Department" d
      WHERE d.id = NEW."departmentId" AND d."tenantId" = NEW."tenantId"
        AND d."isActive" = true AND d."deletedAt" IS NULL
    ) THEN
      RAISE EXCEPTION 'Approval-policy department must be active and belong to the policy tenant';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM "User" u
      WHERE u.id = NEW."primaryApproverId" AND u."tenantId" = NEW."tenantId"
        AND u.status IN ('ACTIVE', 'PENDING_VERIFICATION') AND u."deletedAt" IS NULL
    ) THEN
      RAISE EXCEPTION 'Primary approver must belong to the policy tenant';
    END IF;
    IF NEW."secondaryApproverId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "User" u
      WHERE u.id = NEW."secondaryApproverId" AND u."tenantId" = NEW."tenantId"
        AND u.status IN ('ACTIVE', 'PENDING_VERIFICATION') AND u."deletedAt" IS NULL
    ) THEN
      RAISE EXCEPTION 'Secondary approver must belong to the policy tenant';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM "User" u
      WHERE u.id = NEW."createdById" AND u."tenantId" = NEW."tenantId"
        AND u.status IN ('ACTIVE', 'PENDING_VERIFICATION') AND u."deletedAt" IS NULL
    ) THEN
      RAISE EXCEPTION 'Approval-policy creator must belong to the policy tenant';
    END IF;
  ELSIF TG_RELID = 'public."Order"'::regclass THEN
    IF NEW."departmentId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "Department" d
      WHERE d.id = NEW."departmentId" AND d."tenantId" = NEW."tenantId"
    ) THEN
      RAISE EXCEPTION 'Order department must belong to the order tenant';
    END IF;
    IF NEW."procurementApprovalPolicyId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "ProcurementApprovalPolicy" p
      WHERE p.id = NEW."procurementApprovalPolicyId" AND p."tenantId" = NEW."tenantId"
    ) THEN
      RAISE EXCEPTION 'Order approval policy must belong to the order tenant';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hv_user_department_tenant_guard ON "User";
CREATE TRIGGER hv_user_department_tenant_guard
BEFORE INSERT OR UPDATE OF "departmentId", "tenantId" ON "User"
FOR EACH ROW EXECUTE FUNCTION hv_assert_governance_tenant_integrity();
DROP TRIGGER IF EXISTS hv_department_category_access_tenant_guard ON "DepartmentCategoryAccess";
CREATE TRIGGER hv_department_category_access_tenant_guard
BEFORE INSERT OR UPDATE OF "departmentId", "createdById" ON "DepartmentCategoryAccess"
FOR EACH ROW EXECUTE FUNCTION hv_assert_governance_tenant_integrity();
DROP TRIGGER IF EXISTS hv_procurement_policy_tenant_guard ON "ProcurementApprovalPolicy";
CREATE TRIGGER hv_procurement_policy_tenant_guard
BEFORE INSERT OR UPDATE OF "tenantId", "departmentId", "primaryApproverId", "secondaryApproverId", "createdById" ON "ProcurementApprovalPolicy"
FOR EACH ROW EXECUTE FUNCTION hv_assert_governance_tenant_integrity();
DROP TRIGGER IF EXISTS hv_order_governance_tenant_guard ON "Order";
CREATE TRIGGER hv_order_governance_tenant_guard
BEFORE INSERT OR UPDATE OF "tenantId", "departmentId", "procurementApprovalPolicyId" ON "Order"
FOR EACH ROW EXECUTE FUNCTION hv_assert_governance_tenant_integrity();

-- 3. CHECK constraints defined by historical migrations.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProcurementApprovalPolicy_amount_range_check') THEN
    ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_amount_range_check" CHECK ("minAmount" IS NULL OR "minAmount" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProcurementApprovalPolicy_max_amount_range_check') THEN
    ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_max_amount_range_check" CHECK ("maxAmount" IS NULL OR "maxAmount" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProcurementApprovalPolicy_ordered_amount_range_check') THEN
    ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_ordered_amount_range_check" CHECK ("minAmount" IS NULL OR "maxAmount" IS NULL OR "maxAmount" >= "minAmount");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProcurementApprovalPolicy_distinct_approvers_check') THEN
    ALTER TABLE "ProcurementApprovalPolicy" ADD CONSTRAINT "ProcurementApprovalPolicy_distinct_approvers_check" CHECK ("secondaryApproverId" IS NULL OR "secondaryApproverId" <> "primaryApproverId");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogTaxonomy_depth_check') THEN
    ALTER TABLE "CatalogTaxonomy" ADD CONSTRAINT "CatalogTaxonomy_depth_check" CHECK ("depth" >= 0 AND "depth" <= 4);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogImportBatch_counts_check') THEN
    ALTER TABLE "CatalogImportBatch" ADD CONSTRAINT "CatalogImportBatch_counts_check" CHECK ("rowCount" >= 0 AND "acceptedCount" >= 0 AND "rejectedCount" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogStagingItem_moq_check') THEN
    ALTER TABLE "CatalogStagingItem" ADD CONSTRAINT "CatalogStagingItem_moq_check" CHECK ("defaultMoq" > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogStagingItem_price_check') THEN
    ALTER TABLE "CatalogStagingItem" ADD CONSTRAINT "CatalogStagingItem_price_check" CHECK ("estimatedPriceEgp" IS NULL OR "estimatedPriceEgp" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogStagingItem_code_format_check') THEN
    ALTER TABLE "CatalogStagingItem" ADD CONSTRAINT "CatalogStagingItem_code_format_check" CHECK (
      ("taxCodeScheme" = 'GS1' AND "egsCode" ~ '^[0-9]{8,14}$') OR
      ("taxCodeScheme" = 'EGS' AND length(trim("egsCode")) >= 3) OR
      ("taxCodeScheme" = 'HV_INTERNAL' AND "egsCode" ~ '^HV-[A-Z0-9][A-Z0-9-]{4,63}$')
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogReceivingBatch_counts_check') THEN
    ALTER TABLE "CatalogReceivingBatch" ADD CONSTRAINT "CatalogReceivingBatch_counts_check" CHECK (
      "recordCount" >= 0 AND "acceptedCount" >= 0 AND "rejectedCount" >= 0 AND "exportedCount" >= 0
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogReceivingRecord_price_check') THEN
    ALTER TABLE "CatalogReceivingRecord" ADD CONSTRAINT "CatalogReceivingRecord_price_check" CHECK ("observedPrice" IS NULL OR "observedPrice" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CatalogAgentRun_counts_check') THEN
    ALTER TABLE "CatalogAgentRun" ADD CONSTRAINT "CatalogAgentRun_counts_check" CHECK (
      "inputCount" >= 0 AND "acceptedCount" >= 0 AND "rejectedCount" >= 0 AND "reviewCount" >= 0
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'contract_rate_baseline_cash_le_credit') THEN
    ALTER TABLE "ContractRateBaseline" ADD CONSTRAINT "contract_rate_baseline_cash_le_credit" CHECK ("cashPrice" IS NULL OR "creditPrice" IS NULL OR "cashPrice" <= "creditPrice");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid WHERE t.relname = 'FunderNetworkLicence' AND c.conname = 'verified_requires_evidence') THEN
    ALTER TABLE "FunderNetworkLicence" ADD CONSTRAINT "verified_requires_evidence" CHECK (
      "hvStatus" <> 'VERIFIED' OR (
        NULLIF(TRIM("fraLegalNameAr"), '') IS NOT NULL AND
        "fraLicenceNumber" IS NOT NULL AND "fraLicenceNumber" > 0 AND
        "fraLicensedActivity" = 'FACTORING' AND
        "fraLicenceDate" IS NOT NULL AND NULLIF(TRIM("fraSourceUrl"), '') IS NOT NULL AND
        NULLIF(TRIM("hvVerifiedBy"), '') IS NOT NULL AND "hvVerifiedOn" IS NOT NULL AND
        "hvRecheckDue" IS NOT NULL AND "fraLicenceDate" <= "hvVerifiedOn" AND
        "hvRecheckDue" > "hvVerifiedOn"
      )
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid WHERE t.relname = 'OrderFunderAssignment' AND c.conname = 'funder_reference_required_on_accept') THEN
    ALTER TABLE "OrderFunderAssignment" ADD CONSTRAINT "funder_reference_required_on_accept" CHECK (
      "status" <> 'ACCEPTED' OR NULLIF(TRIM("funderReference"), '') IS NOT NULL
    );
  END IF;
END $$;

-- 4. Append-only AuditLog (from 20261121020000).
CREATE OR REPLACE FUNCTION hv_reject_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog is append-only: % is forbidden', TG_OP;
END;
$$;
DROP TRIGGER IF EXISTS hv_audit_log_immutable ON "AuditLog";
CREATE TRIGGER hv_audit_log_immutable
BEFORE UPDATE OR DELETE ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION hv_reject_audit_mutation();

-- 5. Append-only NetworkTransactionEvent (from 20261020050000).
CREATE OR REPLACE FUNCTION hv_reject_network_transaction_event_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'NetworkTransactionEvent is append-only: % is forbidden', TG_OP;
END;
$$;
DROP TRIGGER IF EXISTS hv_network_transaction_event_immutable ON "NetworkTransactionEvent";
CREATE TRIGGER hv_network_transaction_event_immutable
BEFORE UPDATE OR DELETE ON "NetworkTransactionEvent"
FOR EACH ROW EXECUTE FUNCTION hv_reject_network_transaction_event_mutation();
