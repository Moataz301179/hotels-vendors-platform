import { getOnboardingActor, requireActorRole } from "@/lib/v2-auth";
import { HotelReadinessStep } from '@/components/v2/hotel-readiness-step';
import { OrdersClient } from "@/components/v2/orders-client";
import { parseOrderWorkspaceView } from "@/lib/procurement/order-workspace-view";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const onboardingActor = await getOnboardingActor();
  if (onboardingActor?.platformRole === 'HOTEL' && onboardingActor.status === 'PENDING_VERIFICATION') {
    return <><h1>Orders</h1><HotelReadinessStep orders /></>;
  }
  await requireActorRole(['HOTEL', 'SUPPLIER', 'ADMIN']);
  const { view, order } = await searchParams;
  return <OrdersClient orderId={typeof order === "string" ? order : undefined} initialView={parseOrderWorkspaceView(view)} />;
}
