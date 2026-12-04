import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const base = process.env.OC_BASE_URL || 'http://localhost:3118';
const out = process.env.OC_OUT || 'docs/deploy-evidence/oc-step8c';
fs.mkdirSync(out, { recursive: true });

const roles = [
  { key: 'ADMIN', name: 'admin', entry: '/admin/control-tower', mustContain: ['Control Tower', 'Orders in progress', 'Delivered orders', 'Carriers', 'Alerts'], roleLabel: 'Administrator' },
  { key: 'HOTEL_APPROVER', name: 'hotel-approver', entry: '/dashboard', mustContain: ['Catalog', 'Controlled sourcing'], forbidden: ["This page couldn’t load", "Something went wrong"] },
  { key: 'RECEIVING_CLERK', name: 'receiving-clerk', entry: '/hotel/requisitions', mustContain: ['Requisitions', 'MOBILE FLOW'], forbidden: ["This page couldn’t load"] },
  { key: 'FINANCE', name: 'finance', entry: '/invoices', mustContain: ['Three-way match', 'ETA'], forbidden: ["This page couldn’t load"] },
  { key: 'SUPPLIER', name: 'supplier', entry: '/dashboard', mustContain: ['Vendor workspace', 'Catalogue readiness'], forbidden: ["This page couldn’t load"] },
  { key: 'CARRIER', name: 'carrier', entry: '/carrier', mustContain: ['Trips', 'Carrier'], forbidden: ["This page couldn’t load"] },
];

function assert(cond, msg) { if (!cond) throw new Error(msg); }

async function login(page, roleKey) {
  await page.goto(base + '/dev-login', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.fill('#dev-key', process.env.HV_DEV_SIGNIN_KEY || 'oc-demo-local-key');
  await page.check(`input[name="role"][value="${roleKey}"]`);
  const btn = page.locator('button:has-text("Open workspace")');
  if (await btn.isDisabled()) { await page.fill('#dev-key',''); await page.type('#dev-key', process.env.HV_DEV_SIGNIN_KEY || 'oc-demo-local-key'); }
  await btn.click({ timeout: 15000 });
  await page.waitForTimeout(2500);
}

async function captureRole(browser, r) {
  for (const vp of [{w:1440,h:900,suffix:'desktop'},{w:390,h:844,suffix:'mobile'}]) {
    const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
    const page = await context.newPage();
    const requested = base + r.entry;
    await login(page, r.key);
    const resp = await page.goto(requested, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(3500);
    const finalUrl = page.url();
    const body = await page.locator('body').innerText().catch(() => '');
    const heading = await page.locator('h1, h2').first().innerText().catch(() => '');
    const status = resp?.status() ?? 0;
    const file = `${out}/${r.name}-${vp.suffix}.png`;
    await page.screenshot({ path: file, fullPage: true });
    const meta = { role: r.key, name: r.name, requested, finalUrl, status, heading: heading.slice(0,200), viewport: vp };
    fs.writeFileSync(file + '.json', JSON.stringify(meta, null, 2));
    fs.writeFileSync(file + '.txt', body.slice(0, 8000));

    assert(status < 400, `${r.name} ${vp.suffix} bad status ${status}`);
    assert(!/This page couldn’t load|Something went wrong|Application error/i.test(body), `${r.name} ${vp.suffix} error screen`);
    assert(new URL(finalUrl).pathname === new URL(requested).pathname || r.allowRedirect, `${r.name} ${vp.suffix} unexpected redirect ${finalUrl}`);
    for (const s of r.mustContain || []) assert(body.includes(s) || body.toLowerCase().includes(s.toLowerCase()), `${r.name} missing ${s}`);
    for (const s of r.forbidden || []) assert(!body.includes(s), `${r.name} has forbidden ${s}`);
    console.log('ok', r.name, vp.suffix, status, finalUrl);
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/Users/Moatazi/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell', headless: true });
  const summary = [];
  for (const r of roles) {
    try { await captureRole(browser, r); summary.push({role:r.key, pass:true}); }
    catch (e) { summary.push({role:r.key, pass:false, error:String(e.message||e)}); console.error('FAIL', r.key, e); }
  }
  await browser.close();
  fs.writeFileSync(`${out}/summary.json`, JSON.stringify(summary, null, 2));
  const failed = summary.filter(s=>!s.pass);
  if (failed.length) process.exit(1);
})();
