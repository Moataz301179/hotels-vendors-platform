import Link from "next/link";
import { OpsEmpty, OpsHeader, OpsMetric, OpsSection, OpsTable } from "@/components/ops/primitives";
import { requireActorRole } from "@/lib/v2-auth";
import { groupPlan } from "@/lib/requirements/group";

/**
 * Group view — one organisation plans for many properties in one place.
 * Replaces the per-property-only view; the property scope rule is the shared
 * one, so a bound hotel actor still sees only its property.
 */
export default async function PropertiesPage() {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  const group = await groupPlan(actor);
  const committed = Object.entries(group.totals.spendByCurrency)
    .map(([currency, amount]) => `${Number(amount).toLocaleString("en-EG")} ${currency}`)
    .join(" · ") || "None";

  return <>
    <OpsHeader
      eyebrow="Hotel properties"
      title="Group plan"
      lead={`${group.from} through ${group.through} (UTC). Every property's requirement plan and committed spend in one place.`}
    />
    <div className="ops-metrics" aria-label="Group plan summary">
      <OpsMetric label="Properties" value={group.totals.properties} detail="In this organisation" />
      <OpsMetric label="Dated lines" value={group.totals.rows} detail="Across all properties" />
      <OpsMetric label="Funded lines" value={group.totals.fund} detail={`${group.totals.defer} deferred · ${group.totals.flag} flagged`} />
      <OpsMetric label="Committed spend" value={committed} detail="Funded requirement cost, by budget currency" />
    </div>
    <OpsSection title="Properties" count={group.properties.length} hint="Each property keeps its own inputs; open one to record them or read its dated plan.">
      <OpsTable
        columns={[
          { key: "name", label: "Property" },
          { key: "city", label: "City" },
          { key: "rooms", label: "Rooms", align: "right" },
          { key: "lines", label: "Lines", align: "right" },
          { key: "fund", label: "Funded", align: "right" },
          { key: "defer", label: "Deferred", align: "right" },
          { key: "flag", label: "Flagged", align: "right" },
          { key: "committed", label: "Committed" },
          { key: "sense", label: "Inputs" },
          { key: "plan", label: "Requirement plan" },
        ]}
        rows={group.properties.map((property) => ({
          key: property.propertyId,
          cells: {
            name: property.property,
            city: property.city,
            rooms: property.roomCount === null ? "Not recorded" : String(property.roomCount),
            lines: String(property.rows),
            fund: String(property.fund),
            defer: String(property.defer),
            flag: String(property.flag),
            committed: Object.entries(property.spendByCurrency).map(([currency, amount]) => `${Number(amount).toLocaleString("en-EG")} ${currency}`).join(" · ") || "—",
            sense: <Link className="btn btn-ghost" href={`/properties/${property.propertyId}/sense`}>Record inputs</Link>,
            plan: <Link className="btn btn-ghost" href={`/properties/${property.propertyId}/requirements`}>Open plan</Link>,
          },
        }))}
        empty={<OpsEmpty title="No property is linked to this account" hint="A property must belong to your organisation before its plan can be recorded." />}
      />
    </OpsSection>
  </>;
}
