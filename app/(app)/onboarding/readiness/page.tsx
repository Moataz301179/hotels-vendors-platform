import { requireActorRole } from "@/lib/v2-auth";
import { ReadinessWizard } from "@/components/v2/readiness-wizard";

export default async function ReadinessPage() {
  const actor = await requireActorRole(["HOTEL", "SUPPLIER", "ADMIN"]);
  return <ReadinessWizard role={actor.platformRole as "HOTEL" | "SUPPLIER" | "ADMIN"} />;
}
