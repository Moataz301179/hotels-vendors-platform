import Link from "next/link";
import { OpsEmpty, OpsHeader, OpsMetric, OpsSection, OpsTable } from "@/components/ops/primitives";
import { PropertyManager } from "@/components/v2/property-manager";
import { requireActorRole } from "@/lib/v2-auth";
import { groupPlan } from "@/lib/requirements/group";
import { loadPilotScorecard } from "@/lib/pilot/weekly";
import { hasHotelScope } from "@/lib/tenant/property-scope";

const met = (value: boolean) => (value ? "met" : "not met");

/**
 * Group view — one organisation plans for many properties in one place, and
 * reads the pilot scorecard verdict from the weekly metrics recorded on each
 * property's close pack.
 */
export default async function PropertiesPage() {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  const group = await groupPlan(actor);
  const scorecard = await loadPilotScorecard(actor);
  const canManageProperties = actor.platformRole === "HOTEL" && hasHotelScope(actor);
  const needsPropertyBinding = actor.platformRole === "HOTEL" && !hasHotelScope(actor);
  const nameById = new Map(scorecard.properties.map((property) => [property.id, property.name]));
  const committed = Object.entries(group.totals.spendByCurrency)
    .map(([currency, amount]) => `${Number(amount).toLocaleString("en-EG")} ${currency}`)
    .join(" · ") || "None";

  return <>
    <OpsHeader
      eyebrow="Hotel properties"
      title="Group plan"
      lead={`${group.from} through ${group.through} (UTC). Every property's requirement plan preview and estimated planned spend in one place.`}
    />
    <div className="ops-metrics" aria-label="Group plan summary">
      <OpsMetric label="Properties" value={group.totals.properties} detail="In this organisation" />
      <OpsMetric label="Dated lines" value={group.totals.rows} detail="Across all properties" />
      <OpsMetric label="Budget-covered lines" value={group.totals.fund} detail={`${group.totals.defer} deferred · ${group.totals.flag} flagged`} />
      <OpsMetric label="Estimated planned spend" value={committed} detail="Budget-covered requirement spend, by budget currency" />
    </div>
    <OpsSection title="Properties" count={group.properties.length} hint="Each property keeps its own inputs; open one to record them, read its dated plan or run its pilot close pack.">
      {needsPropertyBinding ? (
        <p className="workspace-status" role="status" data-testid="property-scope-required">
          Your account is not bound to a property. Ask an administrator to link your account to a property before adding one.
        </p>
      ) : canManageProperties ? (
        <PropertyManager properties={group.properties.map((property) => ({ id: property.propertyId, name: property.property, roomCount: property.roomCount }))} />
      ) : null}
      <OpsTable
        columns={[
          { key: "name", label: "Property" },
          { key: "city", label: "City" },
          { key: "rooms", label: "Rooms", align: "right" },
          { key: "lines", label: "Lines", align: "right" },
          { key: "fund", label: "Budget covered", align: "right" },
          { key: "defer", label: "Deferred", align: "right" },
          { key: "flag", label: "Flagged", align: "right" },
          { key: "committed", label: "Estimated planned spend" },
          { key: "sense", label: "Inputs" },
          { key: "plan", label: "Requirement plan" },
          { key: "pilot", label: "Pilot close pack" },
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
            pilot: <Link className="btn btn-ghost" href={`/properties/${property.propertyId}/pilot`}>Open close pack</Link>,
          },
        }))}
        empty={<OpsEmpty title="No property is linked to this account" hint="A property must belong to your organisation before its plan can be recorded." />}
      />
    </OpsSection>

    <OpsSection title="Pilot scorecard" count={scorecard.verdict ? scorecard.verdict.properties.length : undefined}
      hint="Six success criteria and ten kill criteria (docs/pilot/PILOT-2026-12.md), recorded weekly on each property's close pack.">
      {scorecard.verdict === null ? (
        <OpsEmpty title="No weekly pilot metrics recorded yet"
          hint="Open a property's close pack and record week 1 to start the scorecard." />
      ) : (
        <>
          <div className="ops-metrics" aria-label="Pilot scorecard verdict">
            <OpsMetric label="Week" value={scorecard.verdict.currentWeek} detail={`${scorecard.verdict.properties.length} propert${scorecard.verdict.properties.length === 1 ? "y" : "ies"} measured`} />
            <OpsMetric label="Passing all six" value={scorecard.verdict.passing} detail="2 of 3 required for success" />
            <OpsMetric label="Verdict" value={scorecard.verdict.stop ? "Stop — kill criterion fired" : scorecard.verdict.success ? "On track" : "Not yet passing"}
              detail={scorecard.verdict.stop ? `${scorecard.verdict.killHits.length} kill hit(s)` : "No kill criterion fired"} />
          </div>
          {scorecard.verdict.killHits.length > 0 ? (
            <ul className="ops-lead" style={{ margin: 0, paddingInlineStart: 20 }}>
              {scorecard.verdict.killHits.map((hit, index) => <li key={`${hit.id}-${index}`}>Week {hit.week} · {hit.id.replaceAll("-", " ")} — {hit.detail}</li>)}
            </ul>
          ) : null}
          <OpsTable
            columns={[
              { key: "property", label: "Property" },
              { key: "week", label: "Last week", align: "right" },
              { key: "invoiceCapture", label: "Invoice capture" },
              { key: "reconciliationIntegrity", label: "Reconciliation" },
              { key: "exceptionQuality", label: "Exception quality" },
              { key: "habit", label: "Habit" },
              { key: "repeatBehaviour", label: "Repeat orders" },
              { key: "value", label: "Value" },
              { key: "allSix", label: "All six" },
            ]}
            rows={scorecard.verdict.properties.map((property) => ({
              key: property.propertyId,
              cells: {
                property: nameById.get(property.propertyId) ?? property.propertyId,
                week: String(property.lastWeek),
                invoiceCapture: met(property.criteria.invoiceCapture),
                reconciliationIntegrity: met(property.criteria.reconciliationIntegrity),
                exceptionQuality: met(property.criteria.exceptionQuality),
                habit: met(property.criteria.habit),
                repeatBehaviour: met(property.criteria.repeatBehaviour),
                value: met(property.criteria.value),
                allSix: property.allSix ? "passing" : "not yet",
              },
            }))}
          />
        </>
      )}
    </OpsSection>
  </>;
}
