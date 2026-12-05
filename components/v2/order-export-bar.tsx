'use client';
import {useMemo,useState} from 'react';

const isoDay=(date:Date)=>date.toISOString().slice(0,10);

const messageFor=(code:string|undefined,status:number):string=>{
 if(code==='ORDER_EXPORT_RANGE_TOO_LARGE')return 'That range holds too many orders. Narrow the dates and try again.';
 if(code==='INVALID_DATE_RANGE')return 'Choose a valid date range.';
 if(code==='ORDER_EXPORT_TOTALS_DO_NOT_RECONCILE')return 'The export totals did not reconcile, so no file was produced. This is reported.';
 if(code==='ORDER_EXPORT_HOTEL_ONLY')return 'This export belongs to the hotel organization.';
 return code?`Export failed: ${code}`:`Export failed (${status}).`;
};

/**
 * ERP and accounting export control.
 *
 * Produces one file for the chosen date range: order reference, supplier,
 * item lines with quantity and unit price, cost code, department, VAT split
 * and the ETA invoice UUID. CSV and XLSX, both opened by Excel without
 * reformatting. The file is built server-side at
 * /api/v2/orders/export and audited on every download.
 */
export function OrderExportBar({tenantId}:{tenantId?:string}){
 const today=useMemo(()=>isoDay(new Date()),[]);
 const monthStart=useMemo(()=>{const d=new Date();d.setUTCDate(1);return isoDay(d)},[]);
 const [from,setFrom]=useState(monthStart),[to,setTo]=useState(today);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');

 async function download(format:'csv'|'xlsx'){
  setBusy(true);setError('');
  try{
   const params=new URLSearchParams({from,to,format});
   if(tenantId)params.set('tenantId',tenantId);
   const response=await fetch(`/api/v2/orders/export?${params.toString()}`);
   if(!response.ok){
    const body=await response.json().catch(()=>null) as {error?:string}|null;
    setError(messageFor(body?.error,response.status));
    return;
   }
   const blob=await response.blob();
   const url=URL.createObjectURL(blob);
   const link=document.createElement('a');
   link.href=url;
   link.download=`hotelsvendors-orders-${from}-to-${to}.${format}`;
   document.body.appendChild(link);
   link.click();
   link.remove();
   URL.revokeObjectURL(url);
  }catch(error){
   setError((error as Error).message||'Export failed.');
  }finally{setBusy(false)}
 }

 return (
  <div className="queue-filters" style={{marginTop:12,alignItems:'end',flexWrap:'wrap',gap:10}}>
   <label style={{display:'grid',gap:4}}><span className="eyebrow">Export from</span><input type="date" value={from} max={to} onChange={event=>setFrom(event.target.value)} aria-label="Export start date"/></label>
   <label style={{display:'grid',gap:4}}><span className="eyebrow">Export to</span><input type="date" value={to} min={from} onChange={event=>setTo(event.target.value)} aria-label="Export end date"/></label>
   <button type="button" className="btn btn-ghost" disabled={busy||!from||!to} onClick={()=>download('csv')}>{busy?'Preparing…':'Export CSV'}</button>
   <button type="button" className="btn btn-ghost" disabled={busy||!from||!to} onClick={()=>download('xlsx')}>{busy?'Preparing…':'Export Excel'}</button>
   <small className="muted">Approved orders only, one row per line, with the VAT split and the ETA invoice reference.</small>
   {error&&<div className="workspace-status" role="alert" style={{flexBasis:'100%'}}>{error}</div>}
  </div>
 );
}
