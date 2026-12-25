import { requireActorRole } from "@/lib/v2-auth";
import { PayablesClient } from "@/components/v2/payables-client";

export default async function PayablesPage({ searchParams }: { searchParams: Promise<{ invoiceId?: string | string[] }> }) {
  await requireActorRole(["HOTEL", "ADMIN"]);
  const { invoiceId } = await searchParams;
  const initialInvoiceId = Array.isArray(invoiceId) ? invoiceId[0] : invoiceId;
  return <PayablesClient initialInvoiceId={initialInvoiceId} />;
}
