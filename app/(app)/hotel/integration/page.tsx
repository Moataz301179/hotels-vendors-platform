import { requireActorRole } from "@/lib/v2-auth";
import { HotelIntegrationClient } from "@/components/v2/hotel-integration-client";

export default async function HotelIntegrationPage() {
  await requireActorRole(['HOTEL', 'ADMIN']);
  return <HotelIntegrationClient />;
}