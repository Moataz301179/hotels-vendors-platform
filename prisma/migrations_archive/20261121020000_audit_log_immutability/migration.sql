-- HotelsVendors compliance control: AuditLog is append-only (Authority Matrix G3).
-- Idempotent by design: mirrors the reviewed manual control at
-- prisma/manual/001_audit_immutability.sql so the repository itself carries the
-- deployable evidence, not just an out-of-band file. Safe to re-run.
CREATE OR REPLACE FUNCTION hv_reject_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog is append-only: % is forbidden', TG_OP;
END;
$$;

DROP TRIGGER IF EXISTS hv_audit_log_immutable ON "AuditLog";
CREATE TRIGGER hv_audit_log_immutable
BEFORE UPDATE OR DELETE ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION hv_reject_audit_mutation();
