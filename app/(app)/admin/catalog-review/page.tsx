'use client';
import { useEffect, useState } from 'react';
export default function CatalogReviewPage() {
  const [items,setItems]=useState<any[]>([]); const [err,setErr]=useState(''); const [note,setNote]=useState('Reviewed for publication evidence and ownership.');
  async function load(){ const r=await fetch('/api/v2/admin/catalog-reviews'); const d=await r.json().catch(()=>null); if(!r.ok){setErr(d?.error||'Failed'); return;} setItems(d.reviews||[]); }
  useEffect(()=>{load();},[]);
  async function decide(productId:string, decision:'APPROVE'|'REJECT'){ setErr('');
    const r=await fetch('/api/v2/admin/catalog-reviews',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({productId,decision,reviewNote:note})});
    const d=await r.json().catch(()=>null); if(!r.ok){setErr(d?.error||'Failed'); return;} load();
  }
  return <main className="p-6 max-w-5xl mx-auto"><h1 className="text-2xl font-semibold">Catalog Review</h1><p className="text-sm text-gray-600 mb-4">Admin review for supplier-submitted catalog products.</p>
    <label className="block mb-4">Review note<input className="border p-2 w-full" value={note} onChange={e=>setNote(e.target.value)} /></label>
    {err && <pre className="mb-4 p-3 bg-red-50 text-red-700">{err}</pre>}
    <div className="space-y-3">{items.map((it:any)=>(<div key={it.id} className="border rounded p-3"><div className="font-medium">{it.name} <span className="text-xs text-gray-500">{it.sku}</span></div><div className="text-xs text-gray-600">Supplier: {it.supplier?.name} · Status: {it.status}</div><div className="mt-2 flex gap-2"><button className="btn btn-blue" onClick={()=>decide(it.id,'APPROVE')}>Approve</button><button className="btn" onClick={()=>decide(it.id,'REJECT')}>Reject</button></div></div>))}{items.length===0 && <div className="text-sm text-gray-500">No pending catalog reviews.</div>}</div>
  </main>;
}
