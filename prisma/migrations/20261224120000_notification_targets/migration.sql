-- Additive, nullable deep-link target columns for in-app notifications.
-- Existing rows keep NULL and simply do not deep-link. No data rewrite,
-- no constraint change, and no production application is performed here.

ALTER TABLE "Notification"
  ADD COLUMN IF NOT EXISTS "targetType" TEXT,
  ADD COLUMN IF NOT EXISTS "targetId" TEXT;
