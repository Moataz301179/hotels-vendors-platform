import Link from "next/link";
import { OpsEmpty, OpsHeader, OpsSection, OpsTable } from "@/components/ops/primitives";
import { requireActorRole } from "@/lib/v2-auth";
import { propertiesForActor } from "@/lib/requirements/plan";

export default async function PropertiesPage() {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  const properties = await propertiesForActor(actor);
  return <>
    <OpsHeader
      eyebrow="Hotel properties"
      title="Properties"
      lead="Each property keeps its own plan inputs: occupancy or guests, product norms, opening stock and the period budget."
    />
    <OpsSection title="Your properties" count={properties.length} hint="Open a property to record its inputs or read its requirement plan.">
      <OpsTable
        columns={[
          { key: "name", label: "Property" },
          { key: "city", label: "City" },
          { key: "rooms", label: "Rooms", align: "right" },
          { key: "sense", label: "Inputs" },
          { key: "plan", label: "Requirement plan" },
        ]}
        rows={properties.map((property) => ({
          key: property.id,
          cells: {
            name: property.name,
            city: property.city,
            rooms: property.roomCount === null ? "Not recorded" : String(property.roomCount),
            sense: <Link className="btn btn-ghost" href={`/properties/${property.id}/sense`}>Record inputs</Link>,
            plan: <Link className="btn btn-ghost" href={`/properties/${property.id}/requirements`}>Open plan</Link>,
          },
        }))}
        empty={<OpsEmpty title="No property is linked to this account" hint="A property must belong to your organisation before its plan can be recorded." />}
      />
    </OpsSection>
  </>;
}
