import Link from "next/link";
import { notFound } from "next/navigation";
import { OpsEmpty, OpsHeader, OpsSection, OpsTable } from "@/components/ops/primitives";
import { requireActorRole } from "@/lib/v2-auth";
import { propertyPlan } from "@/lib/requirements/plan";

export default async function RequirementsPage({ params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  const propertyId = (await params).propertyId;
  const plan = await propertyPlan(actor, propertyId);
  if (!plan) notFound();
  return <>
    <OpsHeader
      eyebrow={plan.property}
      title="Requirement plan"
      lead={`${plan.from} through ${plan.through} (UTC)`}
      actions={<Link className="btn btn-ghost" href={`/properties/${encodeURIComponent(propertyId)}/sense`}>Record inputs</Link>}
    />
    <OpsSection title="Dated requirements" count={plan.rows.length} hint="Ordered by delivery date, then product ID.">
      <OpsTable columns={[{ key: "date", label: "Delivery date" }, { key: "orderBy", label: "Order by" }, { key: "product", label: "Product" },
        { key: "quantity", label: "Required", align: "right" }, { key: "orderQuantity", label: "Order qty", align: "right" },
        { key: "decision", label: "Budget decision" }, { key: "impact", label: "Service impact" }]} rows={plan.rows.map(row => ({
          key: row.date + row.productId, cells: { date: row.date, orderBy: row.orderBy, product: row.product, decision: row.decision, impact: row.impact,
            quantity: row.quantity === null ? "Unknown" : `${row.quantity} ${row.unit}`,
            orderQuantity: row.orderQuantity === null ? "Unknown" : `${row.orderQuantity} ${row.unit}` },
        }))} empty={<OpsEmpty title="No forecast for this period" hint="Record occupancy or guests, product norms, opening stock and the period budget — the plan reads them on the next run."
          action={<Link className="btn btn-blue" href={`/properties/${encodeURIComponent(propertyId)}/sense`}>Record inputs</Link>} />} />
    </OpsSection>
  </>;
}
