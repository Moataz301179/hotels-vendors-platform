import { requireActorRole } from "@/lib/v2-auth";
import { AiWizardClient } from "@/components/v2/ai-wizard-client";

export default async function AiWizardPage() {
  await requireActorRole(['HOTEL', 'SUPPLIER', 'FACTORING', 'ADMIN']);
  return <AiWizardClient />;
}