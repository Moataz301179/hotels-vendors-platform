"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Chip, OpsEmpty, OpsMetric, OpsSection, OpsTable, type OpsColumn } from "@/components/ops/primitives";

type Opportunity = {
  sku: string; productName: string; category: string; unitOfMeasure: string; hotelCount: number;
  requestedQuantity: number; pricedQuantity: number; unpricedQuantity: number; currency: string; currentSpend: number; weightedUnitPrice: number | null; deliveryFrom: string | null; deliveryTo: string | null;
  volumeDealSignal: "HIGH" | "MEDIUM" | "LOW";
};
type Payload = {
  data?: { demand: Opportunity[]; summary: { opportunities: number; aggregatedQuantity: number; spendByCurrency: Array<{currency:string;amount:number}>; highSignal: number } };
  error?: string;
};

export function DemandClient() {
  const [data, setData] = useState<Payload["data"]>();
  const [error, setError] = useState<string>();

  const [days,setDays]=useState(30),[minHotels,setMinHotels]=useState(2),[loading,setLoading]=useState(true);
  async function refresh(event:FormEvent){event.preventDefault();setLoading(true);setError(undefined);try{const response=await fetch(`/api/v2/demand?days=${days}&minHotels=${minHotels}`);const body=await response.json() as Payload;if(!response.ok||body.error)throw new Error(body.error||"Unable to load demand");setData(body.data)}catch(e){setError(e instanceof Error?e.message:"Unable to load demand")}finally{setLoading(false)}}
  useEffect(() => {
    fetch("/api/v2/demand?days=30&minHotels=2")
      .then(async (response) => {
        const body = (await response.json()) as Payload;
        if (!response.ok || body.error) throw new Error(body.error || "Unable to load demand");
        setData(body.data);
      })
      .catch((exception: Error) => setError(exception.message)).finally(()=>setLoading(false));
  }, []);

  return (
    <section className="demand-workspace">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] muted">HV Volume Deals / Organization demand</p>
        <h1 className="text-3xl font-semibold tracking-tight">Prepare your next volume negotiation.</h1>
        <p className="mt-2 max-w-3xl text-sm muted">
          Review recurring purchases across hotels in your organization. Use recorded volume to prepare supplier negotiations. A signal is not a quoted deal or verified saving.
        </p>
      </div>
      <form className="workspace-form" onSubmit={refresh} style={{margin:'24px 0'}}><label>Purchase history window<select value={days} onChange={e=>setDays(Number(e.target.value))}><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={180}>Last 180 days</option></select></label><label>Minimum hotels<input type="number" min={1} max={100} required value={minHotels} onChange={e=>setMinHotels(Number(e.target.value))}/></label><button className="btn btn-blue" disabled={loading}>{loading?'Loading…':'Refresh combined demand'}</button></form><p className="muted">These are historical purchasing volumes, not future commitments or published group deals. Independent organizations’ demand is not pooled by this screen.</p>
      {error && <div className="rounded-lg border p-4 text-sm text-destructive">{error}</div>}
      {!data && !error && <div className="h-32 animate-pulse rounded-lg border bg-muted/30" />}
      {data && (
        <>
          <div className="ops-metrics">
            <OpsMetric label="Comparable products" value={data.summary.opportunities} />
            <OpsMetric label="Recorded units" value={data.summary.aggregatedQuantity.toLocaleString()} />
            <OpsMetric label="Recorded spend" value={formatSpend(data.summary.spendByCurrency)} />
            <OpsMetric label="High-volume signals" value={data.summary.highSignal} />
          </div>
          <OpsSection
            title="Demand signals ready for supplier negotiation"
            count={data.demand.length}
            hint="Recorded purchasing volumes across your organization, not future commitments."
          >
            <OpsTable
              columns={demandColumns}
              rows={data.demand.map((item) => ({
                key: item.sku + item.currency,
                cells: {
                  product: (<><strong>{item.productName}</strong><br /><small className="muted">{item.sku} · {item.category}</small></>),
                  hotels: item.hotelCount,
                  volume: `${item.requestedQuantity.toLocaleString()} ${item.unitOfMeasure}`,
                  price: item.weightedUnitPrice === null
                    ? <span className="muted">Price unavailable</span>
                    : (<>{`${item.currency} ${item.weightedUnitPrice.toLocaleString()}`}{item.unpricedQuantity > 0 ? <><br /><small className="muted">Based on {item.pricedQuantity.toLocaleString()} priced units</small></> : null}</>),
                  window: `${formatDate(item.deliveryFrom)}${item.deliveryTo ? ` → ${formatDate(item.deliveryTo)}` : ''}`,
                  signal: <Chip label={item.volumeDealSignal} />,
                  next: <Link className="btn btn-ghost" href={`/workspace/marketplace?product=${encodeURIComponent(item.productName)}`}>Compare supplier quotes</Link>,
                },
              }))}
              empty={
                <OpsEmpty
                  title="No shared demand signal yet"
                  hint="At least two hotels in your organization need recorded purchases of the same product. Other organizations’ demand remains private."
                />
              }
            />
          </OpsSection>
        </>
      )}
    </section>
  );
}

const demandColumns: OpsColumn[] = [
  { key: "product", label: "Product" },
  { key: "hotels", label: "Hotels", align: "right" },
  { key: "volume", label: "Volume", align: "right" },
  { key: "price", label: "Average price", align: "right" },
  { key: "window", label: "Demand window" },
  { key: "signal", label: "Signal" },
  { key: "next", label: "Next action" },
];

function formatSpend(entries: Array<{currency:string;amount:number}>) { if (!entries.length) return "—"; return entries.map(({currency,amount}) => currency + " " + amount.toLocaleString()).join(" · "); }
function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString("en-EG", { day: "2-digit", month: "short" }) : "Flexible";
}
