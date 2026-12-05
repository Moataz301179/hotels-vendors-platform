import { requireActorRole } from "@/lib/v2-auth";
import { FundingClient, type FundingRole } from "@/components/v2/funding-client";
import { OrderFunderWorkflow } from '@/components/v2/order-funder-workflow';

export default async function FundingPage() {
  const actor = await requireActorRole(['HOTEL', 'SUPPLIER', 'FACTORING', 'ADMIN']);
  const role=actor.platformRole as FundingRole;
  return <><FundingClient role={role} />{role !== 'SUPPLIER' ? <OrderFunderWorkflow role={role} /> : null}</>;
}
