'use client';

import Link from 'next/link';
import { ArrowRight, Building2, ClipboardCheck, FileText, PackageCheck, ShieldCheck, Truck, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { requestJson } from '@/lib/v2-http';
import { RoleAuditWidget } from '@/components/v2/role-audit-widget';
import { ActionQueue } from '@/components/v2/action-queue';
import { Sparkline } from '@/components/v2/sparkline';
import { HotelSelectionTray } from '@/components/v2/hotel-selection-tray';
import { roleDisplayName, type WorkspaceRole, workspaceRole } from '@/lib/dashboard/role-navigation';
import { roleWorkspace } from '@/lib/dashboard/role-workspace';
import { useLanguage } from '@/lib/i18n/language-context';

type Metrics={potentialSavings:number|string;verifiedSavings:number|string;rfqs:number;opportunities:number;orders:number;activeProducts:number;shipments:number;fundingRequests:number};
type Data={role:string;organizationRole:string;metrics:Metrics;hotel?:HotelOps|null};
type UrgentItem={title:string;detail:string;href:string};
type SignalTop={kind:string;headline:string;detail:string;confidence:string;basis:string};
type HotelOps={stages:{awaitingApproval:number;inMotion:number;delivered30:number;exceptions:number};spend:{current:number|string;series:{label:string;amount:number|string}[]};eta:{issues:number;inFlight:number};credit:{limit:number|string;used:number|string;available:number|string;source?:string}|null;signals:{count:number;top?:SignalTop};urgent:UrgentItem[]};
type IconName='catalogue'|'orders'|'receipt'|'funding'|'carrier'|'controls';
type DashboardAction={title:string;detail:string;href:string;icon:IconName};
type RoleMetric={label:string;value:number|string;href:string;detail:string;trend?:'orders'|'rfqs'};
type DashboardModel={eyebrow:string;title:string;detail:string;sectionTitle:string;primary:DashboardAction;actions:DashboardAction[];journey:string[]};

const models:Record<WorkspaceRole,DashboardModel>={
 HOTEL:{eyebrow:'Hotel purchasing workspace',title:'Run purchasing from the requirement—not from disconnected messages.',detail:'Hotel teams frame demand, compare controlled responses, retain approval authority and follow receiving evidence without exposing private Vendor relationships.',sectionTitle:'Today’s purchasing control',primary:{title:'Frame a requirement',detail:'Browse reviewed references or create a controlled sourcing need.',href:'/workspace/marketplace',icon:'catalogue'},actions:[{title:'Review approval queue',detail:'Open purchase records that are waiting for an accountable decision.',href:'/orders?view=approval',icon:'orders'},{title:'Prepare receiving',detail:'Follow delivery and goods-receipt status on approved purchase records.',href:'/orders?view=receiving',icon:'receipt'},{title:'Plan recurring demand',detail:'Review recorded portfolio demand before the next sourcing cycle.',href:'/demand-aggregation',icon:'controls'}],journey:['Frame a requirement','Issue sealed sourcing request','Compare authorized responses','Approve purchase order','Record receipt and exception evidence']},
 SUPPLIER:{eyebrow:'Vendor workspace',title:'Make your operating capacity visible only where it is authorized.',detail:'Vendors maintain owned catalogue evidence, receive allocated RFQs, submit terms and follow awarded fulfilment—without access to hotel-private demand or peer data.',sectionTitle:'Today’s commercial work',primary:{title:'Review catalogue readiness',detail:'Maintain your own product evidence and publication status.',href:'/suppliers',icon:'catalogue'},actions:[{title:'Respond to allocated RFQs',detail:'Prepare complete terms only for sourcing events allocated to your organization.',href:'/suppliers',icon:'orders'},{title:'Confirm awarded fulfilment',detail:'Follow confirmed purchase orders and delivery requirements.',href:'/orders',icon:'receipt'},{title:'Review invoice records',detail:'Prepare regulated invoice records where the authorized workflow requires them.',href:'/eta-compliance',icon:'controls'}],journey:['Maintain catalogue evidence','Receive allocated RFQ','Submit protected commercial terms','Confirm awarded order','Dispatch and resolve exceptions']},
 SHIPPING:{eyebrow:'Carrier workspace',title:'Record the physical handoff against the assignment—not against a blank order.',detail:'Carriers see only assigned movements, capture pickup and delivery evidence, and escalate an exception from the controlled shipment record.',sectionTitle:'Today’s assigned handoffs',primary:{title:'Open delivery tasks',detail:'Review the movement and delivery instructions assigned to your organization.',href:'/carrier',icon:'carrier'},actions:[{title:'Confirm controlled handoff',detail:'Open the authorized shipment record before recording a milestone.',href:'/carrier/handoff',icon:'receipt'},{title:'Manage carrier access',detail:'Review the people authorized to record carrier activity.',href:'/security',icon:'controls'}],journey:['Receive assignment','Confirm pickup','Record delivery milestone','Attach evidence','Escalate exception']},
 FACTORING:{eyebrow:'Funder workspace',title:'Review released evidence. Keep the funding decision independent.',detail:'External funders evaluate only records released to them, record their own decision and reconciliation status, and never alter the commercial source record.',sectionTitle:'Today’s referral review',primary:{title:'Review funding referrals',detail:'Open authorized receivable and invoice evidence for assessment.',href:'/funding',icon:'funding'},actions:[{title:'Inspect protected evidence',detail:'Review the authorized purchase, receipt and invoice context.',href:'/funding/evidence',icon:'receipt'},{title:'Manage funder access',detail:'Review your organization’s controlled access.',href:'/security',icon:'controls'}],journey:['Receive authorized referral','Review evidence packet','Record independent decision','Record reconciliation status']},
 ADMIN:{eyebrow:'Network controls',title:'Protect the operating network. Do not become the transaction.',detail:'Network administration governs access, provenance, policy and audit evidence. Hotels own buying, Vendors own their terms, carriers own handoffs and funders own decisions.',sectionTitle:'Today’s network controls',primary:{title:'Open network health',detail:'Review operational queues and release identity before acting.',href:'/admin?mode=health',icon:'controls'},actions:[{title:'Review trust & access',detail:'Review organization onboarding, Vendor verification and scoped access.',href:'/admin?mode=trust',icon:'orders'},{title:'Govern catalogue evidence',detail:'Review source permissions, candidates and unmatched requirements.',href:'/admin?mode=catalogue',icon:'catalogue'},{title:'Set auditable policy',detail:'Open explicit policy controls only for a deliberate governed change.',href:'/admin?mode=governance',icon:'controls'}],journey:['Review network health','Protect identity and access','Govern provenance','Inspect auditable policy changes']}
};
const iconFor=(icon:IconName)=>({catalogue:PackageCheck,orders:ClipboardCheck,receipt:FileText,funding:WalletCards,carrier:Truck,controls:ShieldCheck})[icon];
const fmtCount=(value:number|string)=>Number(value).toLocaleString('en-EG');
function HotelOpsBand({ ops }: { ops: HotelOps }) {
 const { t, tx }=useLanguage();
 const stages=[
  {count:ops.stages.awaitingApproval,label:'Awaiting approval',href:'/orders?view=approval',note:'Purchase records at the authority gate.'},
  {count:ops.stages.inMotion,label:'In motion',href:'/orders?view=receiving',note:'Approved, confirmed or arriving.'},
  {count:ops.stages.delivered30,label:'Received · 30 days',href:'/orders',note:'Delivered with recorded receipt evidence.'},
  {count:ops.stages.exceptions,label:'Disputes',href:'/orders?view=receiving',note:'Receipts under dispute, resolve before settlement.'},
 ];
 const spendSeries=ops.spend.series.map(point=>Number(point.amount));
 const hasActivity=ops.stages.awaitingApproval+ops.stages.inMotion+ops.stages.delivered30+ops.stages.exceptions>0||spendSeries.some(amount=>amount>0)||ops.urgent.length>0;
 const creditPercent=ops.credit&&Number(ops.credit.limit)>0?Math.min(100,Math.max(0,(Number(ops.credit.used)/Number(ops.credit.limit))*100)):0;
 return <section className="card ops-band" aria-label={tx('Hotel operations today')}>
  <div className="ops-band-head">
   <div><span className="eyebrow">{tx('Today’s operating picture')}</span><h2>{tx('Where the hotel’s work stands')}</h2></div>
   <Link href="/orders" className="ops-band-link">{tx('All records')} <ArrowRight size={14} aria-hidden="true"/></Link>
  </div>
  {hasActivity?<>
   <div className="ops-stage-rail">{stages.map(stage=><Link key={stage.label} href={stage.href} className={`ops-stage${stage.count?' has-count':''}`}><strong>{fmtCount(stage.count)}</strong><span>{tx(stage.label)}</span><small>{tx(stage.note)}</small></Link>)}</div>
   <div className="ops-info-grid ops-info-grid-4">
    <div className="card ops-info"><span>{tx('Recorded spend · this month')}</span><strong>{spendSeries.some(amount=>amount>0)?`${fmtCount(ops.spend.current)} EGP`:tx('Not recorded')}</strong>{spendSeries.length>0?<Sparkline values={spendSeries} label="Recorded spend trend" ariaLabel={t('dash.spendTrend',{n:spendSeries.length})}/>:<small>{tx('The monthly series appears once spend records begin.')}</small>}</div>
    <div className="card ops-info"><span>{tx('ETA invoice state')}</span><strong>{ops.eta.issues?t('dash.etaNeedResolution',{n:ops.eta.issues}):(ops.eta.inFlight?t('dash.etaInSubmission',{n:ops.eta.inFlight}):tx('No invoices on record'))}</strong><small>{ops.eta.issues?`${ops.eta.inFlight?`${t('dash.etaStillSubmitting',{n:ops.eta.inFlight})} · `:''}${t('dash.etaRejected',{n:ops.eta.issues})}`:(ops.eta.inFlight?tx('In submission to the tax authority.'):tx('Regulated invoices appear as they are issued against orders.'))}</small></div>
    <div className="card ops-info"><span>{tx('Requested credit line')}</span>{ops.credit?<>
     <strong>{fmtCount(ops.credit.available)} EGP available</strong>
     <span className="ops-credit-bar" aria-hidden="true"><i style={{width:`${creditPercent}%`}}/></span>
     <small>{fmtCount(ops.credit.used)} of {fmtCount(ops.credit.limit)} committed · {Math.round(creditPercent)}%</small>
    </>:<>
     <strong>{tx('Not recorded')}</strong>
     <small>{tx('Any credit line is set by an independent funder, not by HotelsVendors. It appears here once recorded.')}</small>
    </>}</div>
    <div className="card ops-info"><span>{tx('Procurement signals')}</span><strong>{ops.signals.count?t('dash.signalsWorth',{n:ops.signals.count}):tx('None yet')}</strong>{ops.signals.top?<>
     <small className="ops-signal-headline">{ops.signals.top.headline}</small>
     <small className="ops-signal-basis">{ops.signals.top.basis}</small>
     <Link href="/intelligence" className="ops-band-link">{tx('Open signals')} <ArrowRight size={13}/></Link>
    </>:<small>{tx('Signals appear with two or more recorded months behind them. Nothing is estimated before that.')}</small>}</div>
   </div>
   {ops.urgent.length>0?<ul className="action-queue-list ops-urgent">{ops.urgent.map(item=><li key={item.title}><Link href={item.href} className="action-queue-item is-urgent"><ArrowRight aria-hidden="true" style={{transform:'rotate(90deg)'}}/><span className="action-queue-text"><strong>{item.title}</strong><small>{item.detail}</small></span><ArrowRight aria-hidden="true"/></Link></li>)}</ul>:null}
   <p className="ops-disclaimer">{tx('HOTELSVENDORS records procurement workflow evidence. External parties retain their own decision, contracting and settlement obligations.')}</p>
  </>:<div className="ops-band-empty">
   <div><strong>{tx('Your operating rail is clear.')}</strong><p>{tx('Approvals, deliveries and disputes appear here only as recorded events, nothing is estimated or invented.')}</p></div>
   <div className="ops-band-empty-actions"><Link href="/workspace/marketplace" className="btn btn-blue">{tx('Frame a requirement')}</Link><Link href="/demand-aggregation" className="btn btn-ghost">{tx('Plan recurring demand')}</Link></div>
  </div>}
 </section>;
}
function RoleGlyph({ name }: { name: IconName }) {
  if (name === 'catalogue') return <PackageCheck aria-hidden="true" />;
  if (name === 'orders') return <ClipboardCheck aria-hidden="true" />;
  if (name === 'receipt') return <FileText aria-hidden="true" />;
  if (name === 'funding') return <WalletCards aria-hidden="true" />;
  if (name === 'carrier') return <Truck aria-hidden="true" />;
  return <ShieldCheck aria-hidden="true" />;
}
const iconForWorkspaceHref=(href:string):IconName=>href.includes('marketplace')?'catalogue':href.includes('carrier')?'carrier':href.includes('funding')?'funding':href.includes('orders')?'receipt':'controls';
function roleMetrics(role:WorkspaceRole,metrics:Metrics):RoleMetric[]{
 if(role==='HOTEL')return[{label:'Open sourcing requests',value:metrics.rfqs,href:'/workspace/marketplace',detail:'Requests moving through the sealed sourcing workflow.',trend:'rfqs'},{label:'Orders to follow',value:metrics.orders,href:'/orders',detail:'Authorized purchase records and receipt status.',trend:'orders'},{label:'Recorded opportunity signals',value:metrics.opportunities,href:'/intelligence',detail:'Signals require review before a commercial action.'}];
 if(role==='SUPPLIER')return[{label:'Open assigned RFQs',value:metrics.rfqs,href:'/suppliers#vendor-rfq-title',detail:'Allocated to your organization and still open. Includes ones you have already answered.',trend:'rfqs'},{label:'Active catalogue records',value:metrics.activeProducts,href:'/suppliers',detail:'Vendor-owned records with their own publication status.'},{label:'Orders to fulfil',value:metrics.orders,href:'/orders',detail:'Confirmed work requiring a controlled handoff.',trend:'orders'}];
 if(role==='SHIPPING')return[{label:'Delivery tasks',value:metrics.shipments,href:'/carrier',detail:'Assigned movements and recorded handoffs.'},{label:'Order handoffs',value:metrics.orders,href:'/orders',detail:'Authorized order context for carrier actions.',trend:'orders'}];
 if(role==='FACTORING')return[{label:'Funding records',value:metrics.fundingRequests,href:'/funding',detail:'Records released for your independent review.'},{label:'Authorized orders',value:metrics.orders,href:'/orders',detail:'Commercial evidence available to your organization.',trend:'orders'}];
 return[{label:'Review queue',value:metrics.rfqs,href:'/admin',detail:'Governance indicators, not marketplace tasks.',trend:'rfqs'},{label:'Audit-ready orders',value:metrics.orders,href:'/audit',detail:'Recorded transaction lifecycle activity.',trend:'orders'}];
}
export default function Dashboard(){
 const { isSignedIn }=useAuth();
 const { t, tx }=useLanguage();
 const[data,setData]=useState<Data|null>(null),[error,setError]=useState(''),[profile,setProfile]=useState<{complete:boolean}|null>(null),[trends,setTrends]=useState<{orders:{month:string;count:number}[];rfqs:{month:string;count:number}[]}|null>(null);
 useEffect(()=>{let active=true;Promise.all([requestJson<Data>('/api/v2/dashboard'),requestJson<{complete:boolean;pendingVerification?:boolean}>('/api/v2/onboarding')]).then(([dashboard,onboarding])=>{if(active){setData(dashboard);setProfile(onboarding)}}).catch(async cause=>{if(!active)return;if(cause instanceof Error&&cause.message==='UNAUTHENTICATED'){const onboarding=await requestJson<{pendingVerification?:boolean;complete?:boolean}>('/api/v2/onboarding').catch(()=>null);if(onboarding){window.location.assign('/onboarding');return;}}if(active)setError(cause instanceof Error?cause.message:'Unable to load your workspace.')});return()=>{active=false}},[]);
 useEffect(()=>{let active=true;requestJson<{orders:{month:string;count:number}[];rfqs:{month:string;count:number}[]}>('/api/v2/dashboard/trends').then(series=>{if(active)setTrends(series)}).catch(()=>{if(active)setTrends(null)});return()=>{active=false}},[]);
 if(error==='UNAUTHENTICATED')return <div className="workspace-status" role="alert"><strong>{tx(isSignedIn?'This sign-in is not linked to a workspace yet.':'Sign in to open your workspace.')}</strong><p>{tx(isSignedIn?'Choose the hotel or vendor organization that owns this account. Purchasing stays closed until that organization is verified.':'Your organization records are available after sign in.')}</p>{isSignedIn?<Link className="btn btn-blue" href="/auth/complete">{tx('Open workspace setup')}</Link>:<Link className="btn btn-blue" href="/login?redirect_url=%2Fauth%2Fcontinue">{tx('Sign in')}</Link>}</div>;
 if(error)return <div className="workspace-status" role="alert">{tx(error)} <button className="btn btn-ghost" onClick={()=>window.location.reload()}>{tx('Retry')}</button></div>;
 if(!data)return <p role="status" className="workspace-empty">{tx('Loading your role workspace…')}</p>;
 const role=workspaceRole(data.role)??'HOTEL',model=models[role],metrics=roleMetrics(role,data.metrics),scopedWorkspace=roleWorkspace(data.role,data.organizationRole),scopedActions=scopedWorkspace?.actions.map(action=>({title:action.title,detail:action.description,href:action.href,icon:iconForWorkspaceHref(action.href)})),primary=scopedActions?.[0]??model.primary,actions=scopedActions?.slice(1)??model.actions,journey=scopedActions?.map(action=>action.title)??model.journey;
 const workboard = role === 'HOTEL'
  ? [{ href: '/marketplace?category=Restaurants%20%26%20bars', label: 'Restaurants & bars' }, { href: '/marketplace?category=Housekeeping%20%26%20laundry', label: 'Housekeeping' }, { href: '/marketplace?category=Guest%20rooms%20%26%20amenities', label: 'Guest rooms' }, { href: '/marketplace?category=Engineering%20%26%20maintenance', label: 'Engineering' }, { href: '/marketplace?category=Furniture%2C%20fixtures%20%26%20outdoor', label: 'Furniture' }, { href: '/marketplace?category=Hotel%20services', label: 'Services' }, { href: '/workspace/marketplace', label: 'Start a requirement' }]
  : role === 'ADMIN'
    ? [{ href: '/admin?mode=register', label: 'Contracting register' }, { href: '/admin?mode=catalogue', label: 'Catalogue review' }, { href: '/marketplace', label: 'Public directory' }, { href: '/audit', label: 'Audit trail' }]
    : role === 'SUPPLIER'
      ? [{ href: '/suppliers', label: 'Catalogue readiness' }, { href: '/orders', label: 'Fulfilment' }, { href: '/eta-compliance', label: 'ETA records' }]
      : role === 'SHIPPING'
        ? [{ href: '/carrier', label: 'Delivery tasks' }, { href: '/carrier/handoff', label: 'Handoff records' }]
        : [{ href: '/funding', label: 'Funding records' }, { href: '/funding/evidence', label: 'Evidence' }];
 return <div className="role-dashboard ops-console" data-role={role.toLowerCase()}>
  {!profile?.complete?<section className="workspace-status role-dashboard-profile"><div><strong>{tx('Complete your organization profile.')}</strong><p>{tx('Your role workspace activates after the required organization details are recorded.')}</p></div><Link href="/onboarding" className="btn btn-blue">{tx('Complete profile')}</Link></section>:null}
  <header className="role-dashboard-hero"><div><span className="eyebrow">{tx(`${roleDisplayName(data.role)} workspace`)}</span><h1>{tx(scopedWorkspace?.title ?? model.title)}</h1><p>{tx(scopedWorkspace?.description ?? model.detail)}</p></div><Link href={primary.href} className="role-dashboard-primary"><RoleGlyph name={primary.icon}/><span><small>{tx('Next action')}</small><strong>{tx(primary.title)}</strong><em>{tx(primary.detail)}</em></span><ArrowRight aria-hidden="true"/></Link></header>
  <nav className="ops-workboard" aria-label={tx('Role workboard')}>{workboard.map((item) => <Link key={item.href} href={item.href}>{tx(item.label)}</Link>)}</nav>
  {role === 'HOTEL' ? <HotelSelectionTray /> : null}
  {role === 'HOTEL' && data.hotel ? <HotelOpsBand ops={data.hotel} /> : null}
  <section className="role-dashboard-metrics" aria-label={t('dash.workspaceStatus',{role:tx(roleDisplayName(data.role))})}>{metrics.map(metric=><Link href={metric.href} className="card role-dashboard-metric" key={metric.label}><span>{tx(metric.label)}</span><strong>{metric.value}</strong><small>{tx(metric.detail)}</small>{metric.trend&&trends&&<Sparkline values={(trends[metric.trend]??[]).map(point=>point.count)} label={metric.label}/>}<ArrowRight aria-hidden="true"/></Link>)}</section>
  <ActionQueue />
 <section className="role-dashboard-main"><div className="role-dashboard-actions"><div className="workspace-section-heading"><div><span className="eyebrow">{tx('Role-owned action queue')}</span><h2>{tx(model.sectionTitle)}</h2></div></div><div className="role-dashboard-action-grid">{actions.map(action=>{const Icon=iconFor(action.icon);return <Link href={action.href} className="card role-dashboard-action" key={action.title}><Icon aria-hidden="true"/><h3>{tx(action.title)}</h3><p>{tx(action.detail)}</p><span>{tx('Open')} <ArrowRight aria-hidden="true"/></span></Link>})}</div></div><aside className="card role-dashboard-journey" aria-label={tx('How work moves')}><span className="eyebrow">{tx('Controlled sequence')}</span><ol>{journey.map((step,index)=><li key={step}><span>{String(index+1).padStart(2,'0')}</span><strong>{tx(step)}</strong></li>)}</ol><p><Building2 aria-hidden="true"/> {tx('Each stage preserves its own organization-scoped evidence.')}</p></aside></section>
  <RoleAuditWidget />
 </div>;
}
