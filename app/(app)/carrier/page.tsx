import { requireActorRole } from "@/lib/v2-auth";
import { CarrierPageClient } from "@/components/v2/carrier-page-client";

export default async function CarrierPage() {
  await requireActorRole(['SHIPPING', 'ADMIN']);
  return <CarrierPageClient />;
}