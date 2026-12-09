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
function inspect(rule,file) {
 rule.walkDecls(d=>{
  if(literal.test(d.value.replace(/var\(--[\w-]+\)/g,'').replace(/#0{4}(?:0{4})?\b/gi,'')))bad.push(`${file}:${d.source?.start?.line??'?'} ${d.prop}: colour literal`);
  if(/(?:linear|radial|conic)-gradient\(/i.test(d.value))bad.push(`${file}: gradient`);
  if(/^(?:box-shadow|text-shadow|backdrop-filter)$/.test(d.prop)&&d.value!=='none')bad.push(`${file}: ${d.prop}`);
  if(/var\(--pal-gold\)/.test(d.value)&&!file.includes('public-nav')&&!rule.selector?.includes('public-nav'))bad.push(`${file}: gold outside navigation`);
 });
}
let sha='unknown',dirty=false;
try {sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();dirty=!!execFileSync('git',['status','--porcelain','--',TOKENS,...SURFACES],{cwd:root,encoding:'utf8'}).trim();}catch{bad.push('Git source identity unavailable');}
if(!existsSync(resolve(root,TOKENS)))bad.push(`${TOKENS}: missing`);
else {const src=readFileSync(resolve(root,TOKENS),'utf8');digest.update(src);if(!/--status-ready:\s*(?:#6e8a5e|var\(--pal-sage\))/i.test(src))bad.push('status-ready must use owner sage');}
for(const file of SURFACES){const path=resolve(root,file);if(!existsSync(path)){bad.push(`${file}: missing`);continue;}const src=readFileSync(path,'utf8');digest.update(file).update(src);try{postcss.parse(src).walkRules(rule=>{inspect(rule,file);if(!file.endsWith('.module.css'))for(const s of rule.selectors)globalSelectors.add(s);});}catch(e){bad.push(`${file}: ${e.message}`);}}
let checkedRules=0,cssFiles=0;
if(built){
 if(!existsSync(join(built,'BUILD_ID')))bad.push('Built release BUILD_ID missing');
 const walk=dir=>existsSync(dir)?readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):e.name.endsWith('.css')?[join(dir,e.name)]:[]):[];
 for(const file of walk(join(built,'static'))){cssFiles++;postcss.parse(readFileSync(file,'utf8')).walkRules(rule=>{if(stems.some(stem=>rule.selector.includes(stem))||rule.selectors.some(s=>globalSelectors.has(s))){checkedRules++;inspect(rule,relative(root,file));}});}
 if(!cssFiles||!checkedRules)bad.push('No matching homepage CSS found in built release');
}
if(bad.length){console.error(`palette guard: FAIL, commit ${sha}${dirty?' (working tree changed)':''}`);bad.forEach(b=>console.error('  '+b));process.exit(1);}
console.log(`palette guard: PASS, ${SURFACES.length} homepage surfaces read colour only from ${TOKENS}, commit ${sha}${dirty?' (working tree changed)':''}`);
console.log(`source fingerprint: ${digest.digest('hex')}`);
if(built)console.log(`built release: PASS, ${checkedRules} homepage rules checked across ${cssFiles} CSS files; build ${readFileSync(join(built,'BUILD_ID'),'utf8').trim()}`);
