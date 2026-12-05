'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { requestJson } from '@/lib/v2-http';
import type { FundingRole } from '@/components/v2/funding-client';

type Assignment = {
  id: string; status: string; selectedAt: string; funderReference: string | null; declineReason: string | null;
  factoringCompany: { name: string };
  order: { orderNumber: string; status: string; paymentGuaranteed: boolean; paymentGuaranteeReference: string | null };
};
type Order = { id: string; orderNumber: string; status: string; paymentGuaranteed: boolean };
type Funder = { id: string; name: string; eligibility: { selectable: boolean; reason: string | null; hvVerifiedOn: string | null } };

export function OrderFunderWorkflow({ role }: { role: FundingRole }) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [funders, setFunders] = useState<Funder[]>([]);
  const [selected, setSelected] = useState<Record<string,string>>({});
  const [decisionFor, setDecisionFor] = useState<string | null>(null);
  const [decision, setDecision] = useState<'ACCEPT'|'DECLINE'>('ACCEPT');
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState('');
  const [correctionFor, setCorrectionFor] = useState<string | null>(null);
  const [correctionReference, setCorrectionReference] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionNote, setCorrectionNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const assignmentData = await requestJson<{assignments:Assignment[]}>('/api/v2/funding/order-assignment');
      setAssignments(assignmentData.assignments);
      if (role === 'HOTEL') {
        const [orderData, funderData] = await Promise.all([
          requestJson<{orders:Order[]}>('/api/v2/orders'),
          requestJson<{funders:Funder[]}>('/api/v2/funding/network-register'),
        ]);
        setOrders(orderData.orders.filter(order => order.status === 'SUPPLIER_ACCEPTED' && !order.paymentGuaranteed));
        setFunders(funderData.funders.filter(funder => funder.eligibility.selectable));
      }
      setStatus('');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to load order guarantee records.'); }
  }, [role]);
  useEffect(() => { void load(); }, [load]);

  async function assign(event: FormEvent, orderId: string) {
    event.preventDefault(); const funderId = selected[orderId]; if (!funderId) return;
    setBusy(true); setStatus('Recording funder assignment…');
    try {
      await requestJson('/api/v2/funding/order-assignment', { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({orderId,funderId}) });
      await load(); setStatus('Funder assignment recorded. The funder must accept or decline.');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to assign funder.'); }
    finally { setBusy(false); }
  }

  async function decide(event: FormEvent) {
    event.preventDefault(); if (!decisionFor) return;
    setBusy(true); setStatus('Recording funder decision…');
    try {
      await requestJson('/api/v2/funding/order-assignment', { method:'PATCH', headers:{'content-type':'application/json'}, body:JSON.stringify({
        assignmentId:decisionFor,decision,...(reference.trim()?{reference:reference.trim()}:{}),...(reason.trim()?{reason:reason.trim()}:{}),
      })});
      setDecisionFor(null); setReference(''); setReason(''); await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to record funder decision.'); }
    finally { setBusy(false); }
  }

  async function correct(event: FormEvent) {
    event.preventDefault(); if (!correctionFor) return;
    setBusy(true); setStatus('Recording audited correction…');
    try {
      await requestJson('/api/v2/funding/order-assignment', { method:'PATCH', headers:{'content-type':'application/json'}, body:JSON.stringify({
        assignmentId:correctionFor,correctionNote,...(correctionReference.trim()?{reference:correctionReference.trim()}:{}),
        ...(correctionReason !== ''?{reason:correctionReason}:{}),
      })});
      setCorrectionFor(null); setCorrectionReference(''); setCorrectionReason(''); setCorrectionNote(''); await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to correct assignment record.'); }
    finally { setBusy(false); }
  }

  return <section className="workspace-section" aria-labelledby="order-guarantee-title">
    <div className="workspace-section-heading"><div><span className="eyebrow">{role === 'FACTORING' ? 'Assigned order decisions' : 'Order guarantee workflow'}</span><h2 id="order-guarantee-title">{role === 'FACTORING' ? 'Record only your own decision' : 'Supplier acceptance before funder selection'}</h2><p>{role === 'FACTORING' ? 'A reference is required to accept. A decline returns the order to the hotel for selection from the eligible network.' : 'Only a named hotel approver can select a funder. HotelsVendors administrators cannot assign or approve a funder.'}</p></div></div>
    {status ? <p role="status">{status}</p> : null}
    {role === 'HOTEL' ? orders.length ? <div className="funding-request-list">{orders.map(order => <article className="card funding-request-card" key={order.id}><div><strong>{order.orderNumber}</strong><p>Supplier accepted · awaiting eligible funder</p></div>{funders.length ? <form onSubmit={event => void assign(event,order.id)} className="workspace-form"><label>Licensed network funder<select required value={selected[order.id]||''} onChange={event=>setSelected(current=>({...current,[order.id]:event.target.value}))}><option value="">Select a verified funder</option>{funders.map(funder=><option key={funder.id} value={funder.id}>{funder.name}</option>)}</select></label><button className="btn btn-blue" disabled={busy||!selected[order.id]}>Select funder</button></form> : <p>No funder has complete verified licence evidence.</p>}</article>)}</div> : <p className="workspace-empty">No supplier-accepted order is awaiting funder selection.</p> : null}
    {assignments.length ? <div className="funding-request-list">{assignments.map(assignment => <article className="card" key={assignment.id} style={{ padding:20, display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(155px,1fr))', gap:16, alignItems:'start' }}>
      <div><small className="muted">Order</small><strong style={{display:'block',marginTop:5}}>{assignment.order.orderNumber}</strong><span className="muted">{assignment.order.status.replaceAll('_',' ')}</span></div>
      <div><small className="muted">Funder</small><strong style={{display:'block',marginTop:5}}>{assignment.factoringCompany.name}</strong></div>
      <div><small className="muted">Status</small><strong style={{display:'block',marginTop:5}}>{assignment.status}</strong></div>
      <div><small className="muted">Guarantee reference</small><strong style={{display:'block',marginTop:5,overflowWrap:'anywhere'}}>{assignment.order.paymentGuaranteeReference||assignment.funderReference||'Pending decision'}</strong></div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>{role==='FACTORING'&&assignment.status==='PENDING'?<><button className="btn btn-blue" onClick={()=>{setDecisionFor(assignment.id);setDecision('ACCEPT')}}>Accept</button><button className="btn btn-ghost" onClick={()=>{setDecisionFor(assignment.id);setDecision('DECLINE')}}>Decline</button></>:role==='ADMIN'?<button className="btn btn-ghost" onClick={()=>{setCorrectionFor(assignment.id);setCorrectionReference(assignment.funderReference||'');setCorrectionReason(assignment.declineReason||'')}}>Correct data error</button>:<span className="pill">{assignment.status}</span>}</div>
    </article>)}</div> : null}
    {decisionFor ? <form className="card workspace-form" onSubmit={decide}><h3>Funder decision</h3><label>Decision<select value={decision} onChange={event=>setDecision(event.target.value as 'ACCEPT'|'DECLINE')}><option value="ACCEPT">Accept</option><option value="DECLINE">Decline</option></select></label>{decision==='ACCEPT'?<label>Funder reference<input required minLength={4} maxLength={120} value={reference} onChange={event=>setReference(event.target.value)} /></label>:<label>Decline reason<textarea required minLength={3} maxLength={500} value={reason} onChange={event=>setReason(event.target.value)} /></label>}<div className="workspace-form-actions"><button type="button" className="btn btn-ghost" onClick={()=>setDecisionFor(null)}>Cancel</button><button className="btn btn-blue" disabled={busy}>{busy?'Recording…':'Record decision'}</button></div></form>:null}
    {correctionFor ? <form className="card workspace-form" onSubmit={correct}><h3>Correct assignment data</h3><p>This changes record text only. It cannot assign a funder, change a decision, or approve an order.</p><label>Funder reference<input minLength={4} maxLength={120} value={correctionReference} onChange={event=>setCorrectionReference(event.target.value)} /></label><label>Decline reason<textarea maxLength={500} value={correctionReason} onChange={event=>setCorrectionReason(event.target.value)} /></label><label>Audit correction note<textarea required minLength={10} maxLength={500} value={correctionNote} onChange={event=>setCorrectionNote(event.target.value)} /></label><div className="workspace-form-actions"><button type="button" className="btn btn-ghost" onClick={()=>setCorrectionFor(null)}>Cancel</button><button className="btn btn-blue" disabled={busy||correctionNote.trim().length<10}>{busy?'Recording…':'Save correction'}</button></div></form>:null}
  </section>;
}
