'use client';
import { useState } from 'react';
export default function SolverPage() {
  const [sku,setSku]=useState(''); const [qty,setQty]=useState(10); const [max,setMax]=useState(''); const [out,setOut]=useState<any>(null); const [err,setErr]=useState('');
  async function run(e:React.FormEvent){ e.preventDefault(); setErr(''); setOut(null);
    const res = await fetch('/api/v2/hotel/solver',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sku:sku||undefined,quantity:Number(qty),maxUnitPrice:max?Number(max):undefined})});
    const data = await res.json().catch(()=>null); if(!res.ok){setErr(data?.error||'Request failed'); return;} setOut(data);
  }
  return <main className="p-6 max-w-3xl mx-auto"><h1 className="text-2xl font-semibold">Solver</h1><p className="text-sm text-gray-600 mb-4">MLP allocation for a hotel procurement request.</p>
    <form onSubmit={run} className="space-y-3 border rounded p-4">
      <label className="block">SKU / product name<input className="border p-2 w-full" value={sku} onChange={e=>setSku(e.target.value)} /></label>
      <label className="block">Quantity<input type="number" min={1} className="border p-2 w-full" value={qty} onChange={e=>setQty(Number(e.target.value))} /></label>
      <label className="block">Max unit price (optional)<input type="number" className="border p-2 w-full" value={max} onChange={e=>setMax(e.target.value)} /></label>
      <button className="btn btn-blue" type="submit">Run solver</button>
    </form>
    {err && <pre className="mt-4 p-3 bg-red-50 text-red-700">{err}</pre>}
    {out && <pre className="mt-4 p-3 bg-gray-50 overflow-auto text-xs">{JSON.stringify(out,null,2)}</pre>}
  </main>;
}
