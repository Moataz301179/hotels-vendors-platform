const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://127.0.0.1:4173/';
const SHOTS = path.join(__dirname, 'shots');
const EXE = '/home/ocagent/.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell';
const LOCALE_KEY = 'hv_locale';

fs.mkdirSync(SHOTS, { recursive: true });

const audit = {
  generatedAt: new Date().toISOString(),
  shots: [],
  problems: [],
  perScreen: [],
  consoleErrors: [],
};

function addProblem(msg) {
  audit.problems.push(msg);
}

async function settle(page) {
  await page.waitForTimeout(260);
  await page.evaluate(() => document.fonts && document.fonts.ready);
}

async function shot(page, name) {
  const file = path.join(SHOTS, name + '.png');
  await page.screenshot({ path: file, fullPage: false });
  audit.shots.push(path.relative(__dirname, file));
  return file;
}

async function bodyAudit(page, track, screen) {
  const info = await page.evaluate(() => {
    const txt = document.body.innerText;
    return {
      text: txt,
      chvCount: (txt.match(/CHV000/g) || []).length,
      title: document.title,
      desc: (document.querySelector('meta[name="description"]') || {}).content || '',
      aria: Array.from(document.querySelectorAll('[aria-label]')).map((n) => n.getAttribute('aria-label')).join(' | '),
      alts: Array.from(document.querySelectorAll('[alt]')).map((n) => n.getAttribute('alt')).join(' | '),
      placeholders: Array.from(document.querySelectorAll('[placeholder]')).map((n) => n.getAttribute('placeholder')).join(' | '),
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      heading: (document.querySelector('#screen-title') || {}).textContent || '',
      h1count: document.querySelectorAll('h1').length,
      inputNames: Array.from(document.querySelectorAll('input')).map((n) => n.name),
      tinyTargets: Array.from(document.querySelectorAll('button, input, label.choice-card')).filter((n) => {
        if (n.classList.contains('choice-card__input')) return false;
        const r = n.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const s = getComputedStyle(n);
        if (s.position === 'absolute' && r.width <= 2 && r.height <= 2) return false;
        return r.width < 52 || r.height < 52;
      }).map((n) => (n.id || n.name || n.className || n.tagName) + ':' + Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height)),
    };
  });
  const needle = info.text + '\n' + info.title + '\n' + info.desc + '\n' + info.aria + '\n' + info.alts + '\n' + info.placeholders;
  const record = {
    track,
    screen,
    lang: info.lang,
    dir: info.dir,
    heading: info.heading.trim(),
    h1count: info.h1count,
    chvCount: info.chvCount,
    inputNames: info.inputNames,
    tinyTargets: info.tinyTargets,
  };
  audit.perScreen.push(record);

  if (screen === 'verified') {
    if (info.chvCount !== 1) addProblem(`${track}/${screen}: CHV000 visible count ${info.chvCount} (expected 1)`);
  } else if (info.chvCount !== 0) {
    addProblem(`${track}/${screen}: CHV000 visible count ${info.chvCount} (expected 0)`);
  }
  if (/CHV000/.test(info.title + info.desc + info.aria + info.alts + info.placeholders)) {
    addProblem(`${track}/${screen}: CHV000 leaked into title/meta/aria/alt/placeholder`);
  }
  if (/\b(fee|fees|commission|commissions|charge|charges|discount|savings|save|cheaper|CFO)\b/i.test(info.text)) {
    addProblem(`${track}/${screen}: forbidden copy term in visible text: ` + info.text.match(/\b(fee|fees|commission|commissions|charge|charges|discount|savings|save|cheaper|CFO)\b/gi));
  }
  if (/financ(e|es|ing|ial)|funding|working capital|pay later|installment/i.test(info.text) && track === 'hotel') {
    addProblem(`hotel/${screen}: financing language in hotel flow`);
  }
  if (info.h1count !== 1) addProblem(`${track}/${screen}: h1 count ${info.h1count}`);
  if (info.tinyTargets.length) addProblem(`${track}/${screen}: sub-52px targets ${JSON.stringify(info.tinyTargets)}`);
  if (track === 'supplier' && screen === 'account' && info.inputNames.includes('name')) {
    addProblem('supplier/account: name input present on account screen');
  }
  if (track === 'hotel' && screen === 'account' && info.inputNames.includes('name')) {
    addProblem('hotel/account: name input present on account screen');
  }
  return info;
}

async function clickPrimary(page) {
  await page.click('#app-footer button.btn--primary');
}

async function fill(page, id, value) {
  await page.fill('#' + id, value);
}

async function walk(browser, opts) {
  const { label, viewport, locale } = opts;
  const context = await browser.newContext({ viewport, locale: locale === 'ar' ? 'ar-AE' : 'en-US', deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') audit.consoleErrors.push(label + ': ' + msg.text());
  });
  page.on('pageerror', (err) => audit.consoleErrors.push(label + ': pageerror ' + err.message));

  for (const track of ['supplier', 'hotel']) {
    await page.goto(`${BASE}?track=${track}&locale=${locale}&screen=hook#/${track}/hook`, { waitUntil: 'networkidle' });
    await settle(page);
    await bodyAudit(page, track, 'hook');
    await shot(page, `${label}-${track}-1-hook`);
    if (track === 'hotel') {
      const t = await page.evaluate(() => document.body.innerText);
      if (!/solver/i.test(t)) addProblem(`hotel/hook (${label}): does not lead with solver text`);
    }

    await clickPrimary(page);
    await page.waitForSelector('#name');
    await fill(page, 'name', track === 'supplier' ? 'Gulf Fresh Produce' : 'Al Noor Hospitality Group');
    await settle(page);
    await bodyAudit(page, track, 'name');
    await shot(page, `${label}-${track}-2-name`);
    await clickPrimary(page);

    await page.waitForSelector('input[name="role"]');
    await page.locator('.choice-grid label.choice-card').first().click();
    await settle(page);
    await bodyAudit(page, track, 'role');
    await shot(page, `${label}-${track}-3-role`);
    await clickPrimary(page);

    await page.waitForSelector('input[name="approve"]');
    await page.locator('.choice-grid--sign label.choice-card').nth(1).click();
    await page.waitForSelector('#signatory-branch:not([hidden])');
    await fill(page, 'signName', 'Sara Al Mansoori');
    await fill(page, 'signMobile', '+971 50 111 2233');
    await settle(page);
    await bodyAudit(page, track, 'approve');
    await shot(page, `${label}-${track}-4-approve-no`);
    await clickPrimary(page);

    await page.waitForSelector('#mobile');
    await fill(page, 'mobile', '+971 50 987 6543');
    await fill(page, 'password', 'Secur3Pass!');
    await fill(page, 'confirm', 'Secur3Pass!');
    await settle(page);
    await bodyAudit(page, track, 'account');
    await shot(page, `${label}-${track}-5-account`);
    await clickPrimary(page);

    await page.waitForSelector('#code', { timeout: 5000 });
    await settle(page);
    await bodyAudit(page, track, 'sms');
    await shot(page, `${label}-${track}-6-sms`);
    await fill(page, 'code', '000000');
    await clickPrimary(page);

    await page.waitForSelector('.verified', { timeout: 5000 });
    await settle(page);
    await bodyAudit(page, track, 'verified');
    await shot(page, `${label}-${track}-7-verified`);
  }

  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  try {
    await walk(browser, { label: 'desktop', viewport: { width: 1280, height: 900 }, locale: 'en' });
    await walk(browser, { label: 'mobile', viewport: { width: 390, height: 844 }, locale: 'en' });
    await walk(browser, { label: 'rtl-mobile', viewport: { width: 390, height: 844 }, locale: 'ar' });
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(__dirname, 'dom-audit.json'), JSON.stringify(audit, null, 2));
  console.log('shots: ' + audit.shots.length);
  console.log('problems: ' + audit.problems.length);
  audit.problems.forEach((p) => console.log('PROBLEM ' + p));
  console.log('console errors: ' + audit.consoleErrors.length);
  audit.consoleErrors.forEach((e) => console.log('CONSOLE ' + e));
})().catch((err) => {
  console.error(err);
  fs.writeFileSync(path.join(__dirname, 'dom-audit.json'), JSON.stringify(audit, null, 2));
  process.exit(1);
});
