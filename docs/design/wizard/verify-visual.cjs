const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://127.0.0.1:4173/';
const EXE = '/home/ocagent/.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell';
const out = { generatedAt: new Date().toISOString(), screens: [], issues: [], fonts: {} };

async function settle(page) {
  await page.waitForFunction(() => document.fonts && document.fonts.status === 'loaded');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
}

async function probe(page, track, screen, locale) {
  const data = await page.evaluate(() => {
    const h1 = document.querySelector('#screen-title');
    const range = document.createRange();
    range.selectNodeContents(h1);
    const lineRects = Array.from(range.getClientRects()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }));
    const cs = getComputedStyle(h1);
    const view = document.querySelector('#screen-view');
    const vcs = getComputedStyle(view);
    const phone = document.querySelector('.phone-screen');
    const pr = phone.getBoundingClientRect();
    const overflowing = Array.from(document.querySelectorAll('.phone-screen *')).filter((n) => {
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      const s = getComputedStyle(n);
      if (s.position === 'fixed') return false;
      return r.left < pr.left - 1 || r.right > pr.right + 1;
    }).map((n) => (n.id || n.className || n.tagName) + ':' + Math.round(n.getBoundingClientRect().left) + '-' + Math.round(n.getBoundingClientRect().right)).slice(0, 8);
    const ltrTokens = Array.from(document.querySelectorAll('.ltr, .ref-value')).map((n) => {
      const r = n.getBoundingClientRect();
      const s = getComputedStyle(n);
      return { text: n.textContent.trim(), dirAttr: n.getAttribute('dir'), direction: s.direction, unicodeBidi: s.unicodeBidi, x: Math.round(r.x), right: Math.round(r.right), w: Math.round(r.width) };
    });
    const controls = Array.from(document.querySelectorAll('button, input:not(.choice-card__input)')).filter((n) => {
      const r = n.getBoundingClientRect();
      return r.width > 2 && r.height > 2;
    }).map((n) => {
      const r = n.getBoundingClientRect();
      return { id: n.id || n.className || n.tagName, w: Math.round(r.width), h: Math.round(r.height) };
    });
    const cards = Array.from(document.querySelectorAll('.choice-card')).map((n) => {
      const r = n.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x) };
    });
    return {
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      h1Text: h1.textContent.trim(),
      h1Align: cs.textAlign,
      h1Font: cs.fontFamily,
      h1Size: cs.fontSize,
      h1Direction: cs.direction,
      h1Rect: { x: Math.round(h1.getBoundingClientRect().x), y: Math.round(h1.getBoundingClientRect().y), w: Math.round(h1.getBoundingClientRect().width), h: Math.round(h1.getBoundingClientRect().height) },
      lineRects,
      viewDirection: vcs.direction,
      phone: { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height) },
      docScrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflowing,
      ltrTokens,
      controls,
      cards,
      inputFontSize: (document.querySelector('input') ? getComputedStyle(document.querySelector('input')).fontSize : null),
    };
  });
  data.track = track;
  data.screen = screen;
  data.locale = locale;
  out.screens.push(data);

  if (data.lang !== (locale === 'ar' ? 'ar' : 'en')) out.issues.push(`${track}/${screen}/${locale}: lang ${data.lang}`);
  if (data.dir !== (locale === 'ar' ? 'rtl' : 'ltr')) out.issues.push(`${track}/${screen}/${locale}: dir ${data.dir}`);
  if (data.docScrollWidth > data.innerWidth + 1) out.issues.push(`${track}/${screen}/${locale}: horizontal overflow ${data.docScrollWidth}>${data.innerWidth}`);
  if (data.overflowing.length) out.issues.push(`${track}/${screen}/${locale}: overflowing elements ${JSON.stringify(data.overflowing)}`);
  const small = data.controls.filter((c) => c.w < 52 || c.h < 52);
  if (small.length) out.issues.push(`${track}/${screen}/${locale}: sub-52 controls ${JSON.stringify(small)}`);
  if (data.inputFontSize && data.inputFontSize !== '16px') out.issues.push(`${track}/${screen}/${locale}: input font-size ${data.inputFontSize}`);
  if (locale === 'ar' && !/[\u0600-\u06FF]/.test(data.h1Text)) out.issues.push(`${track}/${screen}/ar: h1 has no Arabic script: ${data.h1Text}`);
  if (locale === 'ar' && data.h1Direction !== 'rtl') out.issues.push(`${track}/${screen}/ar: h1 direction ${data.h1Direction}`);
  if (locale === 'en' && data.h1Direction !== 'ltr') out.issues.push(`${track}/${screen}/en: h1 direction ${data.h1Direction}`);
  const badToken = data.ltrTokens.filter((t) => t.direction !== 'ltr' || (t.dirAttr && t.dirAttr !== 'ltr'));
  if (badToken.length) out.issues.push(`${track}/${screen}/${locale}: LTR token direction wrong ${JSON.stringify(badToken)}`);
  if (data.cards.length) {
    const hs = data.cards.map((c) => c.h);
    if (Math.max(...hs) - Math.min(...hs) > 1) out.issues.push(`${track}/${screen}/${locale}: unequal card heights ${JSON.stringify(data.cards)}`);
  }
}

async function run(browser, viewport, locale, label) {
  const ctx = await browser.newContext({ viewport, locale: locale === 'ar' ? 'ar-AE' : 'en-US', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const track of ['supplier', 'hotel']) {
    const screens = ['hook', 'name', 'role', 'approve', 'account', 'sms', 'verified'];
    for (const screen of screens) {
      const route = screen === 'name' ? (track === 'supplier' ? 'company' : 'name') : screen === 'approve' ? (track === 'supplier' ? 'sign' : 'approve') : screen;
      await page.goto(`${BASE}?track=${track}&screen=${route}&locale=${locale}#/${track}/${route}`, { waitUntil: 'networkidle' });
      await settle(page);
      if (screen === 'approve') {
        await page.locator('.choice-grid--sign label.choice-card').nth(1).click();
        await settle(page);
      }
      await probe(page, track, screen, locale);
    }
  }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.goto(BASE + '?locale=ar', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.fonts && document.fonts.status === 'loaded');
    out.fonts = await page.evaluate(() => {
      const faces = [];
      document.fonts.forEach((f) => faces.push({ family: f.family, status: f.status, weight: f.weight }));
      return {
        faces,
        sansAr: document.fonts.check('16px "Noto Sans Arabic"'),
        serifAr: document.fonts.check('16px "Noto Naskh Arabic"'),
        sans: document.fonts.check('16px "Plus Jakarta Sans"'),
        serif: document.fonts.check('16px "Source Serif 4"'),
      };
    });
    await page.keyboard.press('Tab');
    out.skipLink = await page.evaluate(() => {
      const a = document.querySelector('.skip-link');
      const r = a.getBoundingClientRect();
      const s = getComputedStyle(a);
      return { focused: document.activeElement === a, w: Math.round(r.width), h: Math.round(r.height), clip: s.clip, position: s.position };
    });
    if (!out.skipLink.focused || out.skipLink.w < 52 || out.skipLink.h < 52 || out.skipLink.clip !== 'auto') {
      out.issues.push('skip link not visible/sized on focus: ' + JSON.stringify(out.skipLink));
    }
    await page.close();
    await run(browser, { width: 1280, height: 900 }, 'en', 'desktop');
    await run(browser, { width: 390, height: 844 }, 'en', 'mobile');
    await run(browser, { width: 390, height: 844 }, 'ar', 'rtl-mobile');
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(__dirname, 'visual-metrics.json'), JSON.stringify(out, null, 2));
  console.log('screens:', out.screens.length, 'issues:', out.issues.length);
  out.issues.forEach((i) => console.log('ISSUE ' + i));
  console.log('fonts', JSON.stringify(out.fonts));
})().catch((e) => {
  console.error(e);
  fs.writeFileSync(path.join(__dirname, 'visual-metrics.json'), JSON.stringify(out, null, 2));
  process.exit(1);
});
