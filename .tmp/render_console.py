import json, os, subprocess, base64
from pathlib import Path
ROOT=Path('/home/ocagent/work/hv-s1')
sample=json.loads((ROOT/'.tmp/run-artifact.sample.json').read_text())
# reproduce projection in python for rendering only
from hashlib import sha256
def project(sample):
    a=sample['artifact']; cert=a.get('certificate',{}); diag=a.get('diagnostics',{}); meta=sample.get('meta',{}); rt=meta.get('runtime_pin',{}); fx=meta.get('fixture',{}); exp=a.get('explanation',{})
    families=[]
    for name,f in sorted((cert.get('families') or {}).items()):
        families.append({'name':name,'min_slack':f.get('min_slack',0),'checked':f.get('checked',0),'violations':f.get('violations',0)})
    tight=[f for f in families if float(f['min_slack'])==0]
    head=[f for f in families if float(f['min_slack'])>0]
    head.sort(key=lambda f:-float(f['min_slack']))
    last={}
    for r in diag.get('rounds',[]):
        if isinstance(r,dict) and 'candidate' in r and 'objective_p' in r:
            last[r['candidate']]=r['objective_p']
    chosen=a.get('objective_p')
    best=None; delta=None
    cands=[{'candidate':k,'objective_p':v} for k,v in last.items()]
    rej=[c for c in cands if c['objective_p']!=chosen]
    rej.sort(key=lambda c:c['objective_p'])
    if rej: best=rej[0]; delta=rej[0]['objective_p']-chosen
    payload={
      'objective_egp':a.get('objective_egp'),'objective_p':chosen,'status':a.get('status'),
      'certificate':{'verdict':cert.get('verdict'),'gap':cert.get('gap'),'bound_p':cert.get('bound_p'),'violation_count':cert.get('violation_count'),'objective_match':cert.get('objective_match')},
      'artifactHash':sample.get('artifactHash').lower(),'artifactHashShort':sample.get('artifactHash').lower()[:12]+'…',
      'candidateGap':{'bestAlternative':best,'deltaP':delta,'label':'best alternative strategy the engine ran'},
      'tightFamilies':tight,'headroomFamilies':head,
      'refusals':{'notes':diag.get('notes',[]),'explanation':exp.get('prose'),'label':"engine's own report"},
      'runtimePin':{'python':rt.get('python'),'highspy':rt.get('highspy'),'threads':rt.get('threads'),'random_seed':rt.get('random_seed'),'exact_subproblem_gap':rt.get('exact_subproblem_gap')},
      'fixture':{'hotels':fx.get('n_hotels'),'skus':fx.get('n_skus'),'periods':fx.get('T'),'seed':fx.get('seed')}
    }
    return payload
pld=project(sample)
css=Path('/tmp/console.css').read_text()
def fmtP(v):
    if v is None: return '—'
    try: n=int(v); return f"{n:,} p".replace(',','\u202f')
    except: return str(v)
def fmtP2(v):
    if v is None: return '—'
    try:
        n=int(float(v)); return format(n,',').replace(',',' ')+' p'
    except: return str(v)
# simpler formatting
from decimal import Decimal
import locale
def fmt(v):
    if v is None: return '—'
    try: return '{:,}'.format(int(v)).replace(',',' ') + ' p'
    except: return str(v)
def page(state):
    status={'recorded':'Recorded, requires review','blocked':'Blocked','error':'Error'}[state['kind']]
    stateBlock=''
    if state['kind']=='error': stateBlock=f'''<section class="sc-state sc-state-error" role="alert"><p class="sc-state-title">{state['message']}</p><p class="sc-state-detail">{state.get('detail','')}</p></section>'''
    if state['kind']=='blocked': stateBlock=f'''<section class="sc-state sc-state-blocked" role="status"><p class="sc-state-title">{state['message']}</p><p class="sc-state-detail">{state.get('detail','')}</p></section>'''
    hero=''; support=''
    if state['kind']=='recorded':
        p=pld
        best=p['candidateGap']['bestAlternative']
        cand = f'''<div class="sc-lines"><p class="sc-line"><span>{best['candidate']}</span><span>{fmt(best['objective_p'])}</span></p><p class="sc-line sc-line-accent"><span>Delta from chosen plan</span><span>{fmt(p['candidateGap']['deltaP'])}</span></p></div>''' if best else '<p class="sc-quiet">No alternative strategy was recorded in this run.</p>'
        tight=''.join([f"<p class='sc-line'><span>{f['name']}</span><span>min slack {f['min_slack']}</span></p>" for f in p['tightFamilies'][:4]])
        head=''.join([f"<p class='sc-line sc-line-muted'><span>{f['name']}</span><span>min slack {f['min_slack']}</span></p>" for f in p['headroomFamilies'][:2]])
        notes=''.join([f"<p class='sc-line'><span>{n.get('code','note')}</span><span>{' · '.join([f'{k}: {v}' for k,v in n.items() if k!='code']) or '—'}</span></p>" for n in p['refusals']['notes']]) or '<p class="sc-quiet">No refusal notes were reported by the engine.</p>'
        hero=f'''<article class="sc-hero"><div class="sc-hero-main"><p class="sc-kicker">Certified objective</p><p class="sc-number"><span class="sc-egp">EGP</span> {p['objective_egp']}</p><div class="sc-hero-meta"><div><span class="sc-meta-k">Certificate verdict</span><span class="sc-meta-v">{p['certificate']['verdict']}</span></div><div><span class="sc-meta-k">Gap</span><span class="sc-meta-v">{p['certificate']['gap']}</span></div><div><span class="sc-meta-k">Bound</span><span class="sc-meta-v">{fmt(p['certificate']['bound_p'])}</span></div></div><p class="sc-hash"><span>Artifact hash</span> <code title="{p['artifactHash']}">{p['artifactHashShort']}</code></p></div><aside class="sc-hero-side"><p class="sc-side-line"><span>Status</span><strong>{p['status']}</strong></p><p class="sc-side-line"><span>Objective (p)</span><strong>{fmt(p['objective_p'])}</strong></p><p class="sc-side-line"><span>Violations</span><strong>{p['certificate']['violation_count']}</strong></p><p class="sc-side-line"><span>Objective match</span><strong>{str(p['certificate']['objective_match']).lower()}</strong></p></aside></article>'''
        support=f'''<section class="sc-support"><div class="sc-support-col"><p class="sc-section-k">Best alternative strategy the engine ran</p>{cand}<p class="sc-section-k sc-gap-top">What squeezed the plan</p><div class="sc-lines">{tight}{head}</div></div><div class="sc-support-col"><p class="sc-section-k">Engine's own report</p><p class="sc-quiet sc-label-small">{p['refusals']['label']}</p><div class="sc-lines">{notes}</div><p class="sc-section-k sc-gap-top">Runtime pin</p><div class="sc-lines sc-lines-small"><p class="sc-line"><span>python</span><span>{p['runtimePin']['python']}</span></p><p class="sc-line"><span>highspy</span><span>{p['runtimePin']['highspy']}</span></p><p class="sc-line"><span>threads / seed</span><span>{p['runtimePin']['threads']} / {p['runtimePin']['random_seed']}</span></p><p class="sc-line"><span>exact gap</span><span>{p['runtimePin']['exact_subproblem_gap']}</span></p><p class="sc-line"><span>fixture</span><span>{p['fixture']['hotels']}h · {p['fixture']['skus']}s · {p['fixture']['periods']}p · seed {p['fixture']['seed']}</span></p></div></div></section>'''
    return f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><main class="solver-console" data-state="{state['kind']}"><section class="sc-shell"><header class="sc-head"><p class="sc-eyebrow">Solver console</p><h1 class="sc-title">The certified plan, before any action is taken.</h1><p class="sc-lede">This screen records a buyer-safe projection of the solver result. It shows the certified number and the evidence behind it. It does not show supplier identities or private commercial data.</p><div class="sc-form"><label class="sc-label"><span>Approved input snapshot ID</span><input class="sc-input" value="snapshot-1" /></label><button class="sc-run">Run and record</button></div><p class="sc-status sc-status-{state['kind']}">{status}</p></header>{stateBlock}{hero}{support}</section></main></body></html>'''

shots=[
 ('console-recorded-desktop',1280,1500,{'kind':'recorded'}),
 ('console-recorded-mobile',390,1700,{'kind':'recorded'}),
 ('console-blocked-desktop',1280,900,{'kind':'blocked','message':'CCP_APPROVED_INPUT_REQUIRED','detail':'SNAPSHOT_PROFILE_DIFFERS_FROM_TENANT'}),
 ('console-blocked-mobile',390,900,{'kind':'blocked','message':'CCP_APPROVED_INPUT_REQUIRED','detail':'SNAPSHOT_PROFILE_DIFFERS_FROM_TENANT'}),
 ('console-error-desktop',1280,900,{'kind':'error','message':'Missing result. Nothing is shown until a recorded projection exists.','detail':'CCP_PROJECTION_MISSING'}),
 ('console-error-mobile',390,900,{'kind':'error','message':'Missing result. Nothing is shown until a recorded projection exists.','detail':'CCP_PROJECTION_MISSING'}),
]
out=ROOT/'.tmp/console-shots'; out.mkdir(parents=True, exist_ok=True)
for name,w,h,state in shots:
    html=out/f'{name}.html'
    html.write_text(page(state))
    png=out/f'{name}.png'
    cmd=['/usr/bin/chromium-browser','--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',f'--window-size={w},{h}',f'--screenshot={png}',f'file://{html}']
    r=subprocess.run(cmd,capture_output=True,text=True)
    print(name,r.returncode, len(r.stderr))
