-- Supplier verification review.
-- The decision, the reviewer and the reason live on the supplier record so the
-- supplier can read the outcome of its own review. Additive and nullable:
-- existing rows keep working and no data is rewritten.
-- Not applied to production by this branch.

BEGIN;

ALTER TABLE "Supplier"
  ADD COLUMN IF NOT EXISTS "verificationNote"      text,
  ADD COLUMN IF NOT EXISTS "verificationDecidedAt" timestamp(3),
  ADD COLUMN IF NOT EXISTS "verificationDecidedBy" text;

COMMENT ON COLUMN "Supplier"."verificationNote" IS 'Reviewer rationale, shown to the supplier. Required for a rejection.';
COMMENT ON COLUMN "Supplier"."verificationDecidedAt" IS 'When the last verification decision was recorded.';
COMMENT ON COLUMN "Supplier"."verificationDecidedBy" IS 'User id of the reviewer who recorded the last decision.';

COMMIT;
