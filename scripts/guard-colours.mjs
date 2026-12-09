#!/usr/bin/env node
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, relative, basename, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import postcss from 'postcss';
const args=process.argv.slice(2);
const root=resolve(args.includes('--root')?args[args.indexOf('--root')+1]:'.');
const built=args.includes('--built')?resolve(root,args[args.indexOf('--built')+1]):null;
const TOKENS='app/palette.css';
const SURFACES=[
'components/marketing/home-hero-portfolio.module.css','components/marketing/home-scroll-story.module.css',
'components/marketing/homepage-editorial.module.css','components/marketing/home-hovin-screens.module.css',
'components/marketing/home-hovin-camera.module.css','components/marketing/hovin-hero-phones.module.css',
'components/marketing/public-nav.module.css','components/marketing/site-footer.module.css',
'components/marketing/stacked-feature-carousel.module.css','components/marketing/marketplace-directory.module.css',
'components/marketing/procurement-flow-visualizer.module.css','components/marketing/hovin-receiving-preview.module.css',
'components/marketing/home-integration.module.css','components/marketing/home-solver-motion.module.css',
'app/(marketing)/home.css','app/(marketing)/public-home-hero.module.css',
'components/marketing/home-workspace.module.css','components/marketing/home-advantage-panels.module.css','components/marketing/home-hovin.module.css','components/marketing/cinema-plate.module.css',
];
const bad=[];const digest=createHash('sha256');
const literal=/(?:#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(|\b(?:white|black|blue|red|green|purple|navy|teal|cyan|gold|indigo|lavender|plum)\b)/i;
const stems=SURFACES.filter(f=>f.endsWith('.module.css')).map(f=>basename(f,'.module.css'));
const globalSelectors=new Set();
const PALETTE={};try{for(const m of readFileSync(resolve(root,TOKENS),'utf8').matchAll(/--(pal-[\w-]+):\s*(#[0-9a-fA-F]{6})/g))PALETTE[m[1]]=m[2];}catch{}
function bgOf(rule){
  let out=null;
  rule.walkDecls((d)=>{
    if(!/^(background|background-color)$/.test(d.prop))return;
    if(/var\(--pal-gold\)/.test(d.value))return;
    const vm=d.value.match(/var\(--(pal-[\w-]+)\)/);
    if(vm&&PALETTE[vm[1]])out=PALETTE[vm[1]].toUpperCase();
    else{const hm=d.value.match(/#([0-9a-fA-F]{6})\b/);if(hm)out='#'+hm[1].toUpperCase();}
  });
  return out;
}
function resolveBg(rule,siblings){
  const own=bgOf(rule);if(own)return own;
  const sel=rule.selector||'';
  let best=null;
  for(const cand of siblings){
    if(cand===rule)continue;
    const cs=cand.selector||'';
    if(cs&&sel.startsWith(cs)&&cs.length<sel.length){const b=bgOf(cand);if(b&&(!best||cs.length>best.len))best={hex:b,len:cs.length};}
  }
  if(best)return best.hex;
  const firstTok=(sel.match(/^[^\s>+~]+/)||[''])[0];
  const mod=firstTok.includes('__')?firstTok.split('__').slice(0,2).join('__'):'';
  const pool=siblings.filter((cand)=>{const cs=cand.selector||'';return !mod||cs.includes(mod);});
  for(const cand of pool){const cs=cand.selector||'';if(/__root(?![\w-])|^\.root(?![\w-])/.test(cs)){const b=bgOf(cand);if(b)return b;}}
  let shortest=null;
  for(const cand of pool){const cs=cand.selector||'';const b=bgOf(cand);if(b&&(!shortest||cs.length<shortest.len))shortest={hex:b,len:cs.length};}
  if(shortest)return shortest.hex;
  return null;
}
function inspect(rule,file,siblings=[]) {
 rule.walkDecls(d=>{
  if(literal.test(d.value.replace(/var\(--[\w-]+\)/g,'').replace(/#0{4}(?:0{4})?\b/gi,'')))bad.push(`${file}:${d.source?.start?.line??'?'} ${d.prop}: colour literal`);
  if(/(?:linear|radial|conic)-gradient\(/i.test(d.value))bad.push(`${file}: gradient`);
  if(/^(?:box-shadow|text-shadow|backdrop-filter)$/.test(d.prop)&&d.value!=='none')bad.push(`${file}: ${d.prop}`);
  if(/var\(--pal-gold\)/.test(d.value)){
    const sel=rule.selector||'';
    if(/(^|[\s>+~.,#])[\w-]*brand[\w-]*::?before/i.test(sel))bad.push(`${file}: gold wordmark square`);
    else if(d.prop==='color')bad.push(`${file}: gold as text colour`);
    else if(/gradient\(/i.test(d.value))bad.push(`${file}: gold gradient stop`);
    else if(/button|btn|cta|toggle/i.test(sel)&&/^(background|border)/.test(d.prop))bad.push(`${file}: gold button fill or border`);
    else if(/^border/.test(d.prop))bad.push(`${file}: gold hairline`);
    else if(/height\s*:\s*1px/.test(rule.toString()))bad.push(`${file}: gold hairline`);
    else{
      const bg=resolveBg(rule,siblings);
      if(bg==='#F2EEE8'||bg==='#B4ACA1')bad.push(`${file}: gold on a light surface (${bg})`);
      else if(bg!=='#111111'&&bg!=='#232323')bad.push(`${file}: gold without a resolved dark surface (${bg||'unresolved'})`);
    }
  }
 });
}
let sha='unknown',dirty=false;
try {sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();dirty=!!execFileSync('git',['status','--porcelain','--',TOKENS,...SURFACES],{cwd:root,encoding:'utf8'}).trim();}catch{bad.push('Git source identity unavailable');}
if(!existsSync(resolve(root,TOKENS)))bad.push(`${TOKENS}: missing`);
else {const src=readFileSync(resolve(root,TOKENS),'utf8');digest.update(src);if(!/--status-ready:\s*(?:#6e8a5e|var\(--pal-sage\))/i.test(src))bad.push('status-ready must use owner sage');}
for(const file of SURFACES){const path=resolve(root,file);if(!existsSync(path)){bad.push(`${file}: missing`);continue;}const src=readFileSync(path,'utf8');digest.update(file).update(src);try{const rules=[];postcss.parse(src).walkRules(rule=>{rules.push(rule);if(!file.endsWith('.module.css'))for(const s of rule.selectors)globalSelectors.add(s);});for(const rule of rules)inspect(rule,file,rules);}catch(e){bad.push(`${file}: ${e.message}`);}}
let checkedRules=0,cssFiles=0;
if(built){
 if(!existsSync(join(built,'BUILD_ID')))bad.push('Built release BUILD_ID missing');
 const walk=dir=>existsSync(dir)?readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):e.name.endsWith('.css')?[join(dir,e.name)]:[]):[];
 for(const file of walk(join(built,'static'))){cssFiles++;const rules=[];postcss.parse(readFileSync(file,'utf8')).walkRules(rule=>{rules.push(rule);});for(const rule of rules){if(stems.some(stem=>rule.selector.includes(stem))||rule.selectors.some(s=>globalSelectors.has(s))){checkedRules++;inspect(rule,relative(root,file),rules);}}}
 if(!cssFiles||!checkedRules)bad.push('No matching homepage CSS found in built release');
}
if(bad.length){console.error(`palette guard: FAIL, commit ${sha}${dirty?' (working tree changed)':''}`);bad.forEach(b=>console.error('  '+b));process.exit(1);}
console.log(`palette guard: PASS, ${SURFACES.length} homepage surfaces read colour only from ${TOKENS}, commit ${sha}${dirty?' (working tree changed)':''}`);
console.log(`source fingerprint: ${digest.digest('hex')}`);
if(built)console.log(`built release: PASS, ${checkedRules} homepage rules checked across ${cssFiles} CSS files; build ${readFileSync(join(built,'BUILD_ID'),'utf8').trim()}`);
