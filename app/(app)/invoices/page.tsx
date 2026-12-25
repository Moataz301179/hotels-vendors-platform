import { requireActorRole } from "@/lib/v2-auth";
import { InvoicesClient } from "@/components/v2/invoices-client";

export default async function InvoicesPage() {
  const actor = await requireActorRole(['HOTEL', 'SUPPLIER', 'FACTORING', 'ADMIN']);
  return <InvoicesClient role={actor.platformRole} />;
}
