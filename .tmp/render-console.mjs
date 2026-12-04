import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const ROOT = '/home/ocagent/work/hv-s1';
const sample = JSON.parse(fs.readFileSync(path.join(ROOT,'.tmp/run-artifact.sample.json'),'utf8'));
const { projectCcpArtifact, hashProjectionPayload } = await import(path.join(ROOT,'hv-ccp/contracts/console_projection.ts'));
const p = projectCcpArtifact(sample);
if(!p.ok) throw new Error(p.error);
const rec = { kind:'CCP_SUMMARY_SHOWN', solverRunId:'run-sample', hotelId:'h1', shownTo:'u1', summaryShownAt:new Date().toISOString(), summarySha256: hashProjectionPayload(p.value), profile:'hv_plan_v2', payload:p.value };

const shots = [
  { name:'console-recorded-desktop', w:1280, h:1400, state:'recorded' },
  { name:'console-recorded-mobile', w:390, h:1400, state:'recorded' },
  { name:'console-blocked-desktop', w:1280, h:900, state:'blocked' },
  { name:'console-blocked-mobile', w:390, h:900, state:'blocked' },
  { name:'console-error-desktop', w:1280, h:900, state:'error' },
  { name:'console-error-mobile', w:390, h:900, state:'error' },
];

const css = fs.readFileSync('/tmp/console.css','utf8');
function renderBody(state){
  const t={recorded:'Recorded, requires review',blocked:'Blocked',error:'Error',loading:'Recording the projection…'};
  const fmtP=(v)=>{ if(v==null) return '—'; const n=typeof v==='number'?v:Number(v); return Number.isFinite(n)?new Intl.NumberFormat('en-EG').format(n)+' p':String(v); };
  let status=`<p class="sc-status sc-status-${state.kind}">${t[state.kind]||''}</p>`;
  let stateBlock='';
  if(state.kind==='error') stateBlock=`<section class="sc-state sc-state-error" role="alert"><p class="sc-state-title">${state.message}</p>${state.detail?`<p class="sc-state-detail">${state.detail}</p>`:''}</section>`;
  if(state.kind==='blocked') stateBlock=`<section class="sc-state sc-state-blocked" role="status"><p class="sc-state-title">${state.message}</p>${state.detail?`<p class="sc-state-detail">${state.detail}</p>`:''}</section>`;
  const pld=state.kind==='recorded'?state.record.payload:null;
  const hero=pld?`<article class="sc-hero"><div class="sc-hero-main"><p class="sc-kicker">Certified objective</p><p class="sc-number"><span class="sc-egp">EGP</span> ${pld.objective_egp}</p><div class="sc-hero-meta"><div><span class="sc-meta-k">Certificate verdict</span><span class="sc-meta-v">${pld.certificate.verdict??'—'}</span></div><div><span class="sc-meta-k">Gap</span><span class="sc-meta-v">${pld.certificate.gap??'—'}</span></div><div><span class="sc-meta-k">Bound</span><span class="sc-meta-v">${fmtP(pld.certificate.bound_p)}</span></div></div><p class="sc-hash"><span>Artifact hash</span> <code title="${pld.artifactHash}">${pld.artifactHashShort}</code></p></div><aside class="sc-hero-side"><p class="sc-side-line"><span>Status</span><strong>${pld.status??'—'}</strong></p><p class="sc-side-line"><span>Objective (p)</span><strong>${fmtP(pld.objective_p)}</strong></p><p class="sc-side-line"><span>Violations</span><strong>${pld.certificate.violation_count??'—'}</strong></p><p class="sc-side-line"><span>Objective match</span><strong>${pld.certificate.objective_match==null?'—':String(pld.certificate.objective_match)}</strong></p></aside></article>`:'';
  const support=pld?`<section class="sc-support"><div class="sc-support-col"><p class="sc-section-k">Best alternative strategy the engine ran</p>${pld.candidateGap.bestAlternative?`<div class="sc-lines"><p class="sc-line"><span>${pld.candidateGap.bestAlternative.candidate}</span><span>${fmtP(pld.candidateGap.bestAlternative.objective_p)}</span></p><p class="sc-line sc-line-accent"><span>Delta from chosen plan</span><span>${fmtP(pld.candidateGap.deltaP)}</span></p></div>`:`<p class="sc-quiet">No alternative strategy was recorded in this run.</p>`}<p class="sc-section-k sc-gap-top">What squeezed the plan</p><div class="sc-lines">${pld.tightFamilies.slice(0,4).map(f=>`<p class="sc-line"><span>${f.name}</span><span>min slack ${f.min_slack}</span></p>`).join('')}${pld.headroomFamilies.slice(0,2).map(f=>`<p class="sc-line sc-line-muted"><span>${f.name}</span><span>min slack ${f.min_slack}</span></p>`).join('')}</div></div><div class="sc-support-col"><p class="sc-section-k">Engine's own report</p><p class="sc-quiet sc-label-small">${pld.refusals.label}</p><div class="sc-lines">${pld.refusals.notes.map(n=>`<p class="sc-line"><span>${n.code||'note'}</span><span>${Object.entries(n).filter(([k])=>k!=='code').map(([k,v])=>`${k}: ${String(v)}`).join(' · ')||'—'}</span></p>`).join('')||`<p class="sc-quiet">No refusal notes were reported by the engine.</p>`}</div><p class="sc-section-k sc-gap-top">Runtime pin</p><div class="sc-lines sc-lines-small"><p class="sc-line"><span>python</span><span>${pld.runtimePin.python??'—'}</span></p><p class="sc-line"><span>highspy</span><span>${pld.runtimePin.highspy??'—'}</span></p><p class="sc-line"><span>threads / seed</span><span>${pld.runtimePin.threads??'—'} / ${pld.runtimePin.random_seed??'—'}</span></p><p class="sc-line"><span>exact gap</span><span>${String(pld.runtimePin.exact_subproblem_gap??'—')}</span></p><p class="sc-line"><span>fixture</span><span>${pld.fixture.hotels??'—'}h · ${pld.fixture.skus??'—'}s · ${pld.fixture.periods??'—'}p · seed ${pld.fixture.seed??'—'}</span></p></div></div></section>`:'';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><main class="solver-console" data-state="${state.kind}"><section class="sc-shell"><header class="sc-head"><p class="sc-eyebrow">Solver console</p><h1 class="sc-title">The certified plan, before any action is taken.</h1><p class="sc-lede">This screen records a buyer-safe projection of the solver result. It shows the certified number and the evidence behind it. It does not show supplier identities or private commercial data.</p><div class="sc-form"><label class="sc-label"><span>Approved input snapshot ID</span><input class="sc-input" value="snapshot-1" /></label><button class="sc-run">Run and record</button></div>${status}</header>${stateBlock}${hero}${support}</section></main></body></html>`;
}

const browser = await chromium.launch({ executablePath:'/usr/bin/chromium-browser', args:['--headless=new','--no-sandbox'] });
for(const s of shots){
  const page = await browser.newPage({ viewport:{width:s.w,height:s.h}, deviceScaleFactor:1 });
  const state = s.state==='recorded' ? {kind:'recorded', record:rec} : s.state==='blocked' ? {kind:'blocked', message:'CCP_APPROVED_INPUT_REQUIRED', detail:'SNAPSHOT_PROFILE_DIFFERS_FROM_TENANT'} : {kind:'error', message:'Missing result. Nothing is shown until a recorded projection exists.', detail:'CCP_PROJECTION_MISSING'};
  await page.setContent(renderBody(state), { waitUntil:'load' });
  await page.screenshot({ path:path.join(ROOT,'.tmp/console-shots',`${s.name}.png`), fullPage:true });
  await page.close();
  console.log('shot',s.name);
}
await browser.close();
