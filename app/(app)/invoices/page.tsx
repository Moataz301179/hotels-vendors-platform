import { getActor, requireActorRole } from "@/lib/v2-auth";
import { InvoicesClient } from "@/components/v2/invoices-client";
import { HotelFeePanel } from "@/components/v2/hotel-fee-panel";

export default async function InvoicesPage() {
  await requireActorRole(['HOTEL', 'SUPPLIER', 'FACTORING', 'ADMIN']);
  const actor = await getActor();
  return <>{actor?.platformRole === 'HOTEL' ? <HotelFeePanel /> : null}<InvoicesClient /></>;
}