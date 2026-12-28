import Link from "next/link";
import { notFound } from "next/navigation";
import { OpsEmpty, OpsHeader, OpsMetric, OpsSection, OpsTable } from "@/components/ops/primitives";
import { requireActorRole } from "@/lib/v2-auth";
import { PilotError, isoDay } from "@/lib/pilot/access";
import { buildClosePack, closePackQuerySchema } from "@/lib/pilot/close-pack";
import { readPilotExceptions } from "@/lib/pilot/exceptions";
import { getWeeklyMetrics } from "@/lib/pilot/weekly";
import { PilotExceptionQueue, type PilotExceptionView } from "@/components/v2/pilot-exception-queue";
import { PilotInvoiceIntake } from "@/components/v2/pilot-invoice-intake";
import { PilotWeeklyForm } from "@/components/v2/pilot-weekly-form";
import { PilotPrintButton } from "@/components/v2/pilot-print-button";
import { PilotVisitSync } from "@/components/v2/pilot-visit-sync";

const pct = (value: number | null) => (value === null ? "—" : `${(value * 100).toFixed(1)}%`);
const money = (value: number, currency = "EGP") => `${Number(value).toLocaleString("en-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
const pick = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default async function PropertyPilotPage({ params, searchParams }: {
  params: Promise<{ propertyId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  const propertyId = (await params).propertyId;
  const raw = await searchParams;
  const parsedQuery = closePackQuerySchema.safeParse({ from: pick(raw.from), to: pick(raw.to), category: pick(raw.category) });
  const query = parsedQuery.success ? parsedQuery.data : {};

  let pack: Awaited<ReturnType<typeof buildClosePack>>;
  let storedExceptions: Awaited<ReturnType<typeof readPilotExceptions>>;
  try {
    // The page is read-only: exceptions are merged with stored verdicts and synced
    // by the client's explicit POST after mount (also records eligible habit).
    pack = await buildClosePack(actor, propertyId, query);
    storedExceptions = await readPilotExceptions({ id: pack.propertyId, tenantId: pack.tenantId }, pack.exceptions);
  } catch (error) {
    if (error instanceof PilotError) notFound();
    throw error;
  }
  const today = isoDay(new Date());
  const weekly = await getWeeklyMetrics(actor, propertyId);

  const storedByFingerprint = new Map(storedExceptions.map((row) => [row.fingerprint, row]));
  const exceptionViews: PilotExceptionView[] = pack.exceptions.map((exception) => {
    const stored = storedByFingerprint.get(exception.fingerprint);
    return {
      id: stored?.id ?? null, kind: exception.kind, title: exception.title, detail: exception.detail,
      amount: exception.amount === null ? null : String(exception.amount), currency: exception.currency,
      verdict: stored?.verdict ?? "OPEN", verdictNote: stored?.verdictNote ?? null,
    };
  });
  const openCount = exceptionViews.filter((exception) => exception.verdict === "OPEN").length;
  const tpCount = exceptionViews.filter((exception) => exception.verdict === "TRUE_POSITIVE").length;
  const fpCount = exceptionViews.filter((exception) => exception.verdict === "FALSE_POSITIVE").length;

  return <>
    <PilotVisitSync propertyId={propertyId} from={pack.from} to={pack.to} category={pack.category} />
    <OpsHeader
      eyebrow={`${pack.propertyName} · Pilot close pack`}
      title="Reconciliation close pack"
      lead={`${pack.from} through ${pack.to} · ${pack.category === "ALL" ? "all categories" : pack.category.toLowerCase()}. Match rates are measured on PO-backed invoices; external invoices are the price baseline.`}
      actions={<>
        <Link className="btn btn-ghost" href={`/properties/${encodeURIComponent(propertyId)}/requirements`}>Requirement plan</Link>
        <Link className="btn btn-ghost" href={`/properties/${encodeURIComponent(propertyId)}/sense`}>Record inputs</Link>
        <PilotPrintButton />
      </>}
    />

    <form method="get" action={`/properties/${encodeURIComponent(propertyId)}/pilot`} className="ops-toolbar">
      <div className="ops-toolbar-controls">
        <label className="ops-field">From <input type="date" name="from" defaultValue={pack.from} /></label>
        <label className="ops-field">To <input type="date" name="to" defaultValue={pack.to} /></label>
        <label className="ops-field">Category
          <select name="category" defaultValue={pack.category}>
            <option value="ALL">all</option>
            <option value="LINEN">linen</option>
            <option value="CHEMICALS">chemicals</option>
            <option value="OTHER">other</option>
          </select>
        </label>
        <button type="submit" className="btn btn-ghost">Refresh pack</button>
      </div>
      <span className="ops-toolbar-summary">Generated {pack.generatedAt.slice(0, 16).replace("T", " ")} UTC</span>
    </form>

    <div className="ops-metrics" aria-label="Close pack summary">
      <OpsMetric label="Invoices" value={pack.summary.invoiceCount} detail={`${pack.summary.hvInvoiceCount} PO-backed · ${pack.summary.externalInvoiceCount} external baseline`} />
      <OpsMetric label="Matched ≤48h" value={pct(pack.summary.matchedWithin48hRate)} detail={`${pack.summary.matchedWithin48hCount} of ${pack.summary.hvInvoiceCount} PO-backed`} />
      <OpsMetric label="Unmatched PO-backed" value={pack.summary.unmatchedCount} detail={`${pack.summary.varianceCount} amount variance · ${pack.summary.receiptGapCount} receipt gaps`} />
      <OpsMetric label="Exceptions" value={openCount} detail={`${tpCount} true positive · ${fpCount} false positive · ${exceptionViews.length} derived`} />
      <OpsMetric label="Calculated opportunities" value={money(pack.summary.opportunityTotal)} detail={`${pack.opportunities.length} item(s) with a published method`} />
      <OpsMetric label="Payments" value={`${pack.summary.paymentStatus.paid} paid`} detail={`${pack.summary.paymentStatus.partial} partial · ${pack.summary.paymentStatus.unpaid} unpaid · ${pack.summary.paymentStatus.unrecorded} external unrecorded`} />
    </div>

    <OpsSection title="Reconciliation" count={pack.invoices.length} hint="PO ↔ accepted receipt ↔ invoice ↔ payment status for the period.">
      <OpsTable
        columns={[
          { key: "invoice", label: "Invoice" },
          { key: "source", label: "Source" },
          { key: "supplier", label: "Supplier" },
          { key: "date", label: "Date" },
          { key: "order", label: "PO / receipt" },
          { key: "total", label: "Total", align: "right" },
          { key: "paid", label: "Paid", align: "right" },
          { key: "status", label: "Match" },
          { key: "within", label: "≤48h" },
        ]}
        rows={pack.invoices.map((invoice) => ({
          key: invoice.id,
          cells: {
            invoice: invoice.invoiceNumber,
            source: invoice.source === "HV" ? "record PO" : "external",
            supplier: invoice.supplierName,
            date: invoice.invoiceDate,
            order: invoice.orderNumber ? `${invoice.orderNumber}${invoice.grnNumbers.length ? ` · ${invoice.grnNumbers.join(", ")}` : " · no receipt"}` : "no PO (baseline)",
            total: money(invoice.total, invoice.currency),
            paid: money(invoice.paidAmount, invoice.currency),
            status: invoice.status.replaceAll("_", " ").toLowerCase(),
            within: invoice.matchedWithin48h === null ? "—" : invoice.matchedWithin48h ? "yes" : "no",
          },
        }))}
        empty={<OpsEmpty title="No invoices in this period" hint="Record an external supplier invoice below, or place an order through the record; the pack reads both." />}
      />
      {pack.invoices.some((invoice) => invoice.notes.length > 0) ? (
        <p className="ops-lead">{pack.invoices.flatMap((invoice) => invoice.notes.map((note) => `${invoice.invoiceNumber}: ${note}`)).join(" ")}</p>
      ) : null}
    </OpsSection>

    {pack.disputed.length > 0 || pack.creditNotes.length > 0 ? (
      <OpsSection title="Disputed invoices and credit notes" count={pack.disputed.length + pack.creditNotes.length}
        hint="Reported separately from the clean invoice universe (ISSUED, SUBMITTED, VALIDATED) and never included in matched or payable totals.">
        {pack.disputed.length > 0 ? (
          <OpsTable columns={[{ key: "invoice", label: "Disputed invoice" }, { key: "supplier", label: "Supplier" }, { key: "date", label: "Date" }, { key: "total", label: "Total", align: "right" }]}
            rows={pack.disputed.map((invoice) => ({ key: invoice.id, cells: { invoice: invoice.invoiceNumber, supplier: invoice.supplierName, date: invoice.invoiceDate, total: money(invoice.total, invoice.currency) } }))} />
        ) : null}
        {pack.creditNotes.length > 0 ? (
          <OpsTable columns={[{ key: "invoice", label: "Credit note" }, { key: "supplier", label: "Supplier" }, { key: "date", label: "Date" }, { key: "adjustment", label: "Adjustment", align: "right" }]}
            rows={pack.creditNotes.map((invoice) => ({ key: invoice.id, cells: { invoice: invoice.invoiceNumber, supplier: invoice.supplierName, date: invoice.invoiceDate, adjustment: money(invoice.returnedAmount ?? invoice.total, invoice.currency) } }))} />
        ) : null}
      </OpsSection>
    ) : null}

    <OpsSection title="Exception queue" count={exceptionViews.length} hint="Mark each derived exception true or false positive; the share of true positives is the signal-to-noise measure.">
      <PilotExceptionQueue propertyId={propertyId} exceptions={exceptionViews} />
    </OpsSection>

    <OpsSection title="Calculated opportunities" count={pack.opportunities.length} hint="Each figure carries its method; nothing is extrapolated beyond recorded lines.">
      {pack.opportunities.length === 0 ? (
        <OpsEmpty title="No calculated opportunity in this period" hint="A price variance of 3% or more on the same item, or an accepted quantity below the ordered quantity, produces one." />
      ) : (
        <OpsTable
          columns={[
            { key: "kind", label: "Kind" },
            { key: "title", label: "Item" },
            { key: "detail", label: "Detail" },
            { key: "amount", label: "Amount", align: "right" },
          ]}
          rows={pack.opportunities.map((opportunity, index) => ({
            key: `${opportunity.kind}-${index}`,
            cells: {
              kind: opportunity.kind.replaceAll("_", " ").toLowerCase(),
              title: opportunity.title,
              detail: opportunity.detail,
              amount: money(opportunity.amount, opportunity.currency),
            },
          }))}
        />
      )}
      {pack.opportunities.length > 0 ? (
        <details>
          <summary className="ops-lead">Published methodology</summary>
          <p className="ops-lead">{pack.opportunities[0].methodology}</p>
          <p className="ops-lead">{pack.opportunities.find((item) => item.kind === "RECEIPT_GAP")?.methodology ?? ""}</p>
        </details>
      ) : null}
    </OpsSection>

    <OpsSection title="Record invoice" hint="External supplier invoices relayed by photo/PDF; nothing saves until you review the fields.">
      <PilotInvoiceIntake propertyId={propertyId} today={today} />
    </OpsSection>

    <OpsSection title="Weekly scorecard" hint="Week 1–8 inputs for the pilot scorecard; the automated figures are suggested from this pack, the rest are the field operator's counts.">
      <PilotWeeklyForm propertyId={propertyId} existing={weekly} suggested={{ matchRate48h: pack.summary.matchedWithin48hRate, calculatedOpportunities: pack.opportunities.length, alerts: exceptionViews.length }} />
    </OpsSection>
  </>;
}
