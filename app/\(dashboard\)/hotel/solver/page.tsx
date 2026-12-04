"use client";
import { useState } from "react";
import { ModulePage } from "@/components/dashboard/module-page";
export default function SolverPage() {
  const [qty, setQty] = useState(100);
  const [name, setName] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const run = async () => { setLoading(true); setError(null); try { const res = await fetch('/api/v1/hotel/solver', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ productName: name||undefined, quantity: qty })}); const data = await res.json(); if(!res.ok) throw new Error(data.error||'Solver failed'); setResult(data.data); } catch(e:any){ setError(e.message);} finally{ setLoading(false);} };
  return <ModulePage title="Solver" description="MLP-inspired allocation model for supplier split recommendations.">
    <div className="grid gap-4 md:grid-cols-3"><input className="rounded-lg bg-white/[0.03] border border-white/[0.08] px-3 py-2" placeholder="Product name/SKU" value={name} onChange={e=>setName(e.target.value)} /><input type="number" className="rounded-lg bg-white/[0.03] border border-white/[0.08] px-3 py-2" value={qty} onChange={e=>setQty(Number(e.target.value||0))} /><button onClick={run} className="rounded-lg bg-accent px-3 py-2 text-white">Run Solver</button></div>
    {loading && <div className="text-sm text-foreground-muted mt-4">Running allocation…</div>}
    {error && <div className="text-sm text-red-300 mt-4">{error}</div>}
    {result && <div className="mt-4 rounded-xl border border-white/[0.08] p-4"><div className="text-sm mb-2">Candidates: {result.candidates} • Unmet qty: {result.unmetQty}</div><div className="space-y-2">{result.allocations?.map((a:any,i:number)=><div key={i} className="text-sm border border-white/[0.06] rounded p-2">{a.supplierName} — {a.allocatedQty} @ {a.unitPrice} ({a.rationale})</div>)}{(!result.allocations?.length) && <div className="text-sm text-foreground-muted">No allocations. Check active/public stock.</div>}</div></div>}
  </ModulePage>;
}
