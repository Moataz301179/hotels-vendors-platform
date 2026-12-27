import { requireActorRole } from "@/lib/v2-auth";
import { TenantActivity } from "@/components/v2/tenant-activity";

/**
 * An account's own history. Hotels and suppliers reach it here; administrators
 * use /audit for a wider view.
 */
export default async function ActivityPage() {
  await requireActorRole(["HOTEL", "SUPPLIER", "ADMIN"]);
  return <TenantActivity />;
}
