import Link from "next/link";
import { notFound } from "next/navigation";
import { OpsHeader, OpsSection } from "@/components/ops/primitives";
import { PropertySenseForm } from "@/components/v2/property-sense-form";
import { requireActorRole } from "@/lib/v2-auth";
import { propertySenseContext } from "@/lib/requirements/sense";

export default async function PropertySensePage({ params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  const context = await propertySenseContext(actor, (await params).propertyId);
  if (!context) notFound();
  return <>
    <OpsHeader
      eyebrow={`${context.propertyName} · Sense`}
      title="What the property knows"
      lead="Occupancy or guests, the norm per product, opening stock and the period budget. The requirement plan reads these values on its next run."
      actions={<Link className="btn btn-ghost" href={`/properties/${encodeURIComponent(context.propertyId)}/requirements`}>Open requirement plan</Link>}
    />
    <OpsSection title="Planning inputs" hint={`Today is ${context.today} (UTC).`}>
      <PropertySenseForm context={context} />
    </OpsSection>
  </>;
}
