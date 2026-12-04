'use client';
import { useEffect, useState } from 'react';

type Evidence={
  fraLegalNameAr:string;fraLegalNameEn:string|null;fraLicenceNumber:number|null;fraLicensedActivity:string;
  fraLicenceDate:string|null;fraCompanyNumber:string|null;fraSourceUrl:string|null;
  fraDecisionNumber:string|null;fraDecisionYear:number|null;
  hvVerifiedBy:string|null;hvVerifiedOn:string|null;hvRecheckDue:string|null;hvStatus:string;updatedAt:string;
};
type Funder={id:string;name:string;eligibility:{selectable:boolean;reason:string|null;hvVerifiedOn:string|null};evidence?:Evidence|null};
const reasons:Record<string,string>={LICENCE_EVIDENCE_MISSING:'No FRA evidence has been recorded.',FRA_LICENCE_NUMBER_MISSING:'The FRA licence number is missing or invalid.',LICENCE_UNVERIFIED:'HV has not verified this evidence.',HV_VERIFICATION_REVOKED:'HV revoked this verification.',LICENCE_RECHECK_OVERDUE:'The HV evidence recheck is overdue.',LICENCE_EVIDENCE_INCOMPLETE:'Required FRA evidence or an official FRA source link is missing.',LICENCE_EVIDENCE_DATE_INVALID:'HV verification dates require correction.'};

const fraFields = [
  ['fraLegalNameAr','Legal name (Arabic)'],
  ['fraLegalNameEn','Legal name (English, where available)'],
  ['fraLicenceNumber','FRA licence number (integer)'],
  ['fraLicenceDate','Licence date'],
  ['fraCompanyNumber','Company number (where posted)'],
  ['fraSourceUrl','Official FRA source URL'],
  ['fraDecisionNumber','FRA decision number (where posted)'],
  ['fraDecisionYear','FRA decision year (where posted)'],
] as const;

export function NetworkLicenceRegister({administrator}:{administrator:boolean}) {
  const [funders,setFunders]=useState<Funder[]>([]);
  const [state,setState]=useState('Loading register…');
  const [busy,setBusy]=useState(false);
  async function load() {
    try {
      const response=await fetch('/api/v2/funding/network-register',{cache:'no-store'});
      const data=await response.json();
      if(!response.ok) throw Error(data.error || 'Unable to load the register.');
      setFunders(data.funders);setState(data.funders.length ? '' : 'No network funders are registered.');
    } catch(error) {setState(error instanceof Error ? error.message : 'Unable to load the register.');}
  }
  useEffect(()=>{void load();},[]);
  async function save(event:React.FormEvent<HTMLFormElement>,funder:Funder) {
    event.preventDefault();setBusy(true);setState('Saving evidence…');
    const form=new FormData(event.currentTarget);
    const value=(key:string)=>String(form.get(key)||'').trim()||null;
    const date=(key:string)=>value(key) ? new Date(value(key)+'T00:00:00Z').toISOString() : null;
    try {
      const response=await fetch('/api/v2/funding/network-register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        funderId:funder.id,expectedUpdatedAt:funder.evidence?.updatedAt??null,fraLegalNameAr:value('fraLegalNameAr'),fraLegalNameEn:value('fraLegalNameEn'),
        fraLicenceNumber:value('fraLicenceNumber') ? Number(value('fraLicenceNumber')) : null,fraLicensedActivity:'FACTORING',
        fraLicenceDate:date('fraLicenceDate'),fraCompanyNumber:value('fraCompanyNumber'),fraSourceUrl:value('fraSourceUrl'),
        fraDecisionNumber:value('fraDecisionNumber'),fraDecisionYear:value('fraDecisionYear') ? Number(value('fraDecisionYear')) : null,
        hvRecheckDue:date('hvRecheckDue'),hvStatus:value('hvStatus'),
      })});
      const data=await response.json();if(!response.ok)throw Error(data.error||'Evidence was not saved.');
      await load();setState('Evidence saved and audit entry recorded.');
    } catch(error) {setState(error instanceof Error ? error.message : 'Evidence was not saved.');}
    finally {setBusy(false);}
  }
  const storedValue=(evidence:Evidence| null|undefined,key:typeof fraFields[number][0]) => {
    const value=evidence?.[key];
    return value === null || value === undefined ? '' : String(value);
  };
  return <section><header className="workspace-page-header"><div><h1>Network funder register</h1><p>Eligibility is based on recorded licence evidence. Evidence verification does not assign a funder to an order.</p></div></header>
    <p role="status" aria-live="polite">{state}</p>
    {funders.map(funder=><article key={funder.id} className="card" style={{padding:20,marginBlock:16}}>
      <h2>{funder.name}</h2>
      <p>{funder.eligibility.selectable && funder.eligibility.hvVerifiedOn
        ? <>Verified by HV on {new Date(funder.eligibility.hvVerifiedOn).toLocaleDateString('en-GB',{timeZone:'UTC'})} · <a href={funder.evidence?.fraSourceUrl ?? undefined} target="_blank" rel="noreferrer">FRA source</a></>
        : `Selection blocked: ${reasons[funder.eligibility.reason||''] || 'Evidence requires review.'}`}</p>
      {administrator && <form onSubmit={event=>void save(event,funder)} style={{display:'grid',gap:12,maxWidth:640}}>
        <fieldset><legend>FRA register evidence</legend><p>Authority: Egypt’s Financial Regulatory Authority · Licensed activity: factoring</p>
        {fraFields.map(([key,label])=><label key={key} style={{display:'grid',gap:4}}>
          {label}
          <input name={key} required={key==='fraLegalNameAr'} type={key.endsWith('Date')?'date':'text'} defaultValue={key.endsWith('Date')?storedValue(funder.evidence,key).slice(0,10):storedValue(funder.evidence,key)||(key==='fraLegalNameAr'?funder.name:'')} />
        </label>)}</fieldset>
        <fieldset><legend>HV internal control — not FRA data</legend>
        <label style={{display:'grid',gap:4}}>HV recheck due date<input name="hvRecheckDue" type="date" defaultValue={funder.evidence?.hvRecheckDue?.slice(0,10)||''} /></label>
        <label style={{display:'grid',gap:4}}>HV verification status<select name="hvStatus" defaultValue={funder.evidence?.hvStatus||'UNVERIFIED'}><option value="UNVERIFIED">Unverified</option><option value="VERIFIED">Verified by HV — I checked the FRA evidence</option><option value="REVOKED_BY_HV">Revoked by HV</option></select></label>
        <p>Saving “Verified by HV” records your identity and current date. It requires complete FRA fields, an official FRA link, and a future HV recheck date.</p>
        </fieldset>
        <button type="submit" disabled={busy}>Save evidence</button>
      </form>}
    </article>)}
  </section>;
}
