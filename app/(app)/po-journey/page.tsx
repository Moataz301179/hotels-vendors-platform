import { requireActorRole } from "@/lib/v2-auth";
import { PoJourneyClient } from "@/components/v2/po-journey-client";

export default async function PoJourneyPage({ searchParams }: { searchParams: Promise<{ correlationId?: string }> }) {
  await requireActorRole(['HOTEL', 'SUPPLIER', 'FACTORING', 'ADMIN']);
  const { correlationId } = await searchParams;
  return <PoJourneyClient initialCorrelationId={correlationId ?? null} />;
}