'use client';
import { useEffect, useState } from 'react';
import { MobileFlowPanel } from '@/components/dashboard/oc/mobile-flow-panel';
export default function RequisitionsPage() {
  const [items,setItems]=useState<any[]>([]); const [err,setErr]=useState(''); const [form,setForm]=useState({department:'Housekeeping',costCenter:'CC-001',name:'Towels',qty:10,unit:'pcs',notes:''});
  async function load(){ const r=await fetch('/api/v2/hovin/requisitions'); const d=await r.json().catch(()=>null); if(!r.ok){setErr(d?.error||'Failed'); return;} setItems(d.items||[]); }
  useEffect(()=>{load();},[]);
  async function submit(e:React.FormEvent){ e.preventDefault(); setErr('');
    const r=await fetch('/api/v2/hovin/requisitions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({department:form.department,costCenter:form.costCenter,items:[{name:form.name,qty:Number(form.qty),unit:form.unit}],notes:form.notes||undefined})});
    const d=await r.json().catch(()=>null); if(!r.ok){setErr(d?.error||'Failed'); return;} setForm(f=>({...f,notes:''})); load();
  }
  return <main className="p-6 max-w-4xl mx-auto"><div className="mb-4"><MobileFlowPanel role="HOTEL" title="Hotel mobile flow" /></div><h1 className="text-2xl font-semibold">Requisitions</h1><p className="text-sm text-gray-600 mb-4">Hotel procurement requisitions (HOVIN).</p>
    <form onSubmit={submit} className="grid gap-3 border rounded p-4 mb-6">
      <label>Department<input className="border p-2 w-full" value={form.department} onChange={e=>setForm({...form,department:e.target.value})}/></label>
      <label>Cost center<input className="border p-2 w-full" value={form.costCenter} onChange={e=>setForm({...form,costCenter:e.target.value})}/></label>
      <label>Item name<input className="border p-2 w-full" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label>Qty<input type="number" className="border p-2 w-full" value={form.qty} onChange={e=>setForm({...form,qty:Number(e.target.value)})}/></label>
      <label>Unit<input className="border p-2 w-full" value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}/></label>
      <label>Notes<input className="border p-2 w-full" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      <button className="btn btn-blue" type="submit">Create requisition</button>
    </form>
    {err && <pre className="mb-4 p-3 bg-red-50 text-red-700">{err}</pre>}
    <h2 className="font-medium mb-2">Recent requisitions</h2>
    <pre className="p-3 bg-gray-50 overflow-auto text-xs">{JSON.stringify(items,null,2)}</pre>
  </main>;
}
