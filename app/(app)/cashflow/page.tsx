import { requireActorRole } from "@/lib/v2-auth";
import { CashflowClient } from "@/components/v2/cashflow-client";

export default async function CashflowPage() {
  await requireActorRole(['HOTEL', 'SUPPLIER', 'FACTORING', 'ADMIN']);
  return <CashflowClient />;
}