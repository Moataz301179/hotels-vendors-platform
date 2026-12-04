import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://localhost:3060/';
const OUT = path.resolve('preview-captures/2026-11-24-public-presentation-pass/final');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
fs.mkdirSync(OUT, { recursive: true });

const report = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  viewports: {},
  pageErrors: [],
  notes: [],
};

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
});

async function makeContext(theme = 'light', lang = 'en', reducedMotion = 'no-preference') {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: theme,
    reducedMotion,
  });
  await context.addInitScript(({ theme, lang }) => {
    localStorage.setItem('hv-theme-mode', theme);
    localStorage.setItem('hv:theme', theme);
    localStorage.setItem('hv_locale', lang);
  }, { theme, lang });
  return context;
}

async function settle(page) {
  await page.waitForLoadState('domcontentloaded');
  for (let pass = 0; pass < 6; pass += 1) {
    const done = await page.evaluate(async () => {
      const max = document.documentElement.scrollHeight;
      for (let y = 0; y <= max; y += 600) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 90));
      }
      const lazy = [...document.images].filter(
        (image) => image.loading === 'lazy' && !(image.complete && image.naturalWidth > 0),
      );
      for (const image of lazy) {
        image.scrollIntoView({ block: 'center' });
        await new Promise((resolve) => setTimeout(resolve, 140));
      }
      window.scrollTo(0, 0);
      if (document.fonts?.ready) await document.fonts.ready;
      return [...document.images]
        .filter((image) => image.getClientRects().length > 0)
        .every((image) => image.complete && image.naturalWidth > 0);
    });
    if (done) break;
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(
    () => [...document.images]
      .filter((image) => image.getClientRects().length > 0)
      .every((image) => image.complete && image.naturalWidth > 0),
    null,
    { timeout: 20000 },
  ).catch(() => {
    report.notes.push('Not all document images reported complete before capture.');
  });
}

async function collect(page) {
  return page.evaluate(() => {
    const areaSection = document.querySelector('section[aria-labelledby="operating-areas-title"]');
    const productSection = document.querySelector('section[aria-labelledby="featured-products-title"]');
    const supplierSection = document.querySelector('section[aria-labelledby="supplier-network-title"]');
    const footer = document.querySelector('footer');
    const areaLinks = areaSection ? [...areaSection.querySelectorAll('a')] : [];
    const productCards = productSection ? [...productSection.querySelectorAll('article')] : [];
    const logoLinks = supplierSection ? [...supplierSection.querySelectorAll('a img')] : [];
    const cs = (element) => (element ? getComputedStyle(element) : null);
    const rect = (element) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) };
    };
    const bodyOverflow = document.documentElement.scrollWidth - window.innerWidth;
    const overflowing = [...document.querySelectorAll('body *')]
      .filter((element) => {
        const r = element.getBoundingClientRect();
        return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1);
      })
      .slice(0, 12)
      .map((element) => ({
        tag: element.tagName.toLowerCase(),
        cls: String(element.className || '').slice(0, 90),
        left: Math.round(element.getBoundingClientRect().left),
        right: Math.round(element.getBoundingClientRect().right),
      }));

    return {
      title: document.title,
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      theme: document.documentElement.getAttribute('data-theme'),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      overflowPx: bodyOverflow,
      overflowing,
      areaCount: areaLinks.length,
      areaTitles: areaLinks.map((link) => ({
        label: link.getAttribute('aria-label'),
        href: link.getAttribute('href'),
        image: link.querySelector('img')?.getAttribute('src') || null,
      })),
      areaThumb: rect(areaLinks[0]?.querySelector('span')),
      productCount: productCards.length,
      productFrames: productCards.map((card) => rect(card.firstElementChild)),
      productImages: productCards.map((card) => {
        const image = card.querySelector('img');
        return {
          src: image?.getAttribute('src') || null,
          complete: image?.complete || false,
          naturalWidth: image?.naturalWidth || 0,
          naturalHeight: image?.naturalHeight || 0,
          objectFit: image ? getComputedStyle(image).objectFit : null,
        };
      }),
      productTexts: productCards.map((card) => ({
        title: card.querySelector('strong')?.textContent?.trim() || null,
        meta: card.querySelector('.productCaption span')?.textContent?.trim() || null,
      })),
      totalsText: productSection?.querySelector('[class*="catalogueTotals"]')?.textContent?.replace(/\s+/g, ' ').trim() || null,
      logoCount: logoLinks.length,
      logos: logoLinks.map((image) => ({
        src: image.getAttribute('src'),
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
        rendered: rect(image),
        filter: getComputedStyle(image).filter,
        objectFit: getComputedStyle(image).objectFit,
        opacity: getComputedStyle(image).opacity,
      })),
      logoWell: rect(logoLinks[0]?.parentElement),
      logoWellBackground: logoLinks[0]?.parentElement ? getComputedStyle(logoLinks[0].parentElement).backgroundColor : null,
      marqueeTrackTransform: supplierSection?.querySelector('[class*="marqueeTrack"]')
        ? getComputedStyle(supplierSection.querySelector('[class*="marqueeTrack"]')).transform
        : null,
      marqueeTrackAnimation: supplierSection?.querySelector('[class*="marqueeTrack"]')
        ? getComputedStyle(supplierSection.querySelector('[class*="marqueeTrack"]')).animationName
        : null,
      pageBackground: getComputedStyle(document.body).backgroundColor,
      rootBackground: getComputedStyle(document.documentElement).backgroundColor,
      footerBackground: footer ? getComputedStyle(footer).backgroundColor : null,
      footerLinkColor: footer?.querySelector('a') ? getComputedStyle(footer.querySelector('a')).color : null,
      seal: (() => {
        const sealImage = footer?.querySelector('img[src="/eta-seal.png"]');
        if (!sealImage) return null;
        return {
          src: sealImage.getAttribute('src'),
          alt: sealImage.getAttribute('alt'),
          naturalWidth: sealImage.naturalWidth,
          naturalHeight: sealImage.naturalHeight,
          rendered: rect(sealImage),
          display: getComputedStyle(sealImage).display,
          filter: getComputedStyle(sealImage).filter,
          enclosedInLink: Boolean(sealImage.closest('a')),
        };
      })(),
      homepageVars: (() => {
        const pageEl = document.querySelector('[class*="homepage-editorial-module"][class*="page"]') || document.documentElement;
        const style = getComputedStyle(pageEl);
        return ['--home-paper', '--home-ink', '--home-stone', '--home-olive', '--home-brass', '--hv-bg-canvas', '--hv-bg-surface', '--hv-text-primary', '--hv-text-secondary', '--hv-border-subtle', '--hv-accent-focus']
          .reduce((acc, key) => ({ ...acc, [key]: style.getPropertyValue(key).trim() }), {});
      })(),
      applied: (() => {
        const pageEl = document.querySelector('[class*="homepage-editorial-module"][class*="page"]');
        const card = productCards[0];
        const small = areaLinks[0]?.querySelector('small');
        return {
          pageBackground: pageEl ? getComputedStyle(pageEl).backgroundColor : null,
          pageText: pageEl ? getComputedStyle(pageEl).color : null,
          insetSurface: card ? getComputedStyle(card).backgroundColor : null,
          insetText: card ? getComputedStyle(card).color : null,
          secondaryText: small ? getComputedStyle(small).color : null,
          rule: areaLinks[0] ? getComputedStyle(areaLinks[0]).borderTopColor : null,
          logoWellBackground: logoLinks[0]?.parentElement ? getComputedStyle(logoLinks[0].parentElement).backgroundColor : null,
        };
      })(),
      upperPanels: (() => {
        const roles = document.querySelector('[class*="homepage-editorial-module"][class*="atelierRoles"]');
        const flow = document.querySelector('[class*="homepage-editorial-module"][class*="atelierFlow"]');
        const describe = (panel) => {
          if (!panel) return null;
          const style = getComputedStyle(panel);
          const heading = panel.querySelector('h3');
          const body = panel.querySelector('p');
          const selected = panel.querySelector('[aria-selected="true"]');
          return {
            background: style.backgroundColor,
            color: style.color,
            border: style.borderTopColor,
            borderWidth: style.borderTopWidth,
            headingColor: heading ? getComputedStyle(heading).color : null,
            bodyColor: body ? getComputedStyle(body).color : null,
            selectedTabBackground: selected ? getComputedStyle(selected).backgroundColor : null,
            selectedTabColor: selected ? getComputedStyle(selected).color : null,
          };
        };
        return { roles: describe(roles), flow: describe(flow) };
      })(),
      chat: (() => {
        const chat = document.querySelector('.hv-public-chat');
        if (!chat) return null;
        const style = getComputedStyle(chat);
        return {
          surface: style.getPropertyValue('--hv-surface').trim(),
          text: style.getPropertyValue('--hv-text-primary').trim(),
          canvas: style.getPropertyValue('--hv-canvas').trim(),
          buttonBackground: chat.firstElementChild ? getComputedStyle(chat.firstElementChild).backgroundColor : null,
        };
      })(),
      browseLinks: [...document.querySelectorAll('a')]
        .filter((link) => /browse catalogue|تصفح الكتالوج/i.test(link.textContent || ''))
        .map((link) => ({ href: link.getAttribute('href'), text: link.textContent.trim() })),
    };
  });
}

async function captureSet({ label, width, height, theme, lang, reducedMotion = 'no-preference' }) {
  const context = await makeContext(theme, lang, reducedMotion);
  const page = await context.newPage();
  page.on('pageerror', (error) => report.pageErrors.push({ label, message: String(error) }));
  await page.setViewportSize({ width, height });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await settle(page);
  const data = await collect(page);
  const slug = `${label}-${width}-${theme}`;
  await page.screenshot({ path: path.join(OUT, `home-${slug}-full.png`), fullPage: true });
  await page.locator('section[aria-labelledby="operating-areas-title"]').screenshot({ path: path.join(OUT, `areas-${slug}.png`) });
  await page.locator('section[aria-labelledby="featured-products-title"]').screenshot({ path: path.join(OUT, `products-${slug}.png`) });
  await page.locator('section[aria-labelledby="supplier-network-title"]').screenshot({ path: path.join(OUT, `logos-${slug}.png`) });
  await page.locator('footer').screenshot({ path: path.join(OUT, `footer-${slug}.png`) });
  report.viewports[slug] = data;

  if (label === 'light' && width === 1440 && lang === 'en') {
    await page.locator('section[aria-labelledby="operating-areas-title"] a').first().focus();
    const focus = await page.evaluate(() => {
      const el = document.activeElement;
      const style = getComputedStyle(el);
      return { tag: el.tagName, href: el.getAttribute('href'), outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`, outlineOffset: style.outlineOffset };
    });
    await page.locator('section[aria-labelledby="operating-areas-title"] a').first().screenshot({ path: path.join(OUT, `focus-area-${slug}.png`) });
    report.focus = focus;

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.keyboard.press('Tab');
    for (let i = 0; i < 80; i += 1) {
      const hit = await page.evaluate(() => Boolean(document.activeElement?.closest('section[aria-labelledby="operating-areas-title"]')));
      if (hit) break;
      await page.keyboard.press('Tab');
    }
    report.keyboard = await page.evaluate(() => ({
      activeTag: document.activeElement?.tagName || null,
      activeLabel: document.activeElement?.getAttribute('aria-label') || null,
      inAreas: Boolean(document.activeElement?.closest('section[aria-labelledby="operating-areas-title"]')),
    }));
  }

  await context.close();
  return data;
}

await captureSet({ label: 'light', width: 1440, height: 900, theme: 'light', lang: 'en' });
await captureSet({ label: 'light', width: 390, height: 844, theme: 'light', lang: 'en' });
await captureSet({ label: 'light', width: 320, height: 720, theme: 'light', lang: 'en' });
const arabic = await captureSet({ label: 'arabic', width: 390, height: 844, theme: 'light', lang: 'ar' });
report.arabicChecks = {
  title: arabic.title,
  totalsText: arabic.totalsText,
  areaCount: arabic.areaCount,
  firstAreaLabel: arabic.areaTitles[0]?.label,
  browseLinks: arabic.browseLinks,
  dir: arabic.dir,
};

const reduced = await captureSet({ label: 'reduced', width: 1440, height: 900, theme: 'light', lang: 'en', reducedMotion: 'reduce' });
report.reducedMotionChecks = {
  transform: reduced.marqueeTrackTransform,
  animation: reduced.marqueeTrackAnimation,
};

const darkContext = await makeContext('dark', 'en');
const darkPage = await darkContext.newPage();
darkPage.on('pageerror', (error) => report.pageErrors.push({ label: 'dark-annotated', message: String(error) }));
await darkPage.goto(BASE, { waitUntil: 'domcontentloaded' });
await settle(darkPage);
const darkData = await collect(darkPage);
report.dark = darkData;
await darkPage.evaluate((values) => {
  const panel = document.createElement('aside');
  panel.setAttribute('aria-label', 'Owner review annotation');
  panel.style.cssText = [
    'position:fixed', 'top:0', 'left:0', 'right:0', 'z-index:2147483647',
    'background:#FFFFFF', 'color:#262027', 'border-bottom:3px solid #4C404E',
    'padding:10px 16px', 'font:11px/1.45 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',
    'box-shadow:0 2px 10px rgba(0,0,0,.2)',
  ].join(';');
  panel.innerHTML = [
    '<strong style="font-size:13px">DARK PAGE + SELECTED WHITE UPPER PANELS — OWNER-DIRECTED CORRECTION</strong>',
    `<span style="display:block;margin-top:4px">Page ${values.applied.pageBackground} · bright text ${values.applied.pageText} / ${values.applied.secondaryText} · remaining cards ${values.applied.insetSurface} with ${values.applied.insetText}</span>`,
    `<span style="display:block">Upper panels ${values.upperPanels.roles?.background} with ${values.upperPanels.roles?.headingColor} headings and ${values.upperPanels.roles?.bodyColor} body · border ${values.upperPanels.roles?.border} · logo well ${values.applied.logoWellBackground} · chat ${values.chat?.surface}</span>`,
    '<span style="display:block;color:#8A3A48;font-weight:700">Evidence only: CSS values and passing checks do not equal acceptance. Owner visual review of the desktop/mobile captures is required.</span>',
  ].join('');
  document.body.appendChild(panel);

  const pin = document.createElement('div');
  pin.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:2147483647;background:#FFFFFF;color:#262027;border:1px solid #4C404E;padding:6px 9px;font:10px/1.4 -apple-system,sans-serif;max-width:420px';
  pin.textContent = 'Actual dark homepage at 1440px. Values above are computed from this render; not an approval or proposal.';
  document.body.appendChild(pin);
}, darkData);
await darkPage.screenshot({ path: path.join(OUT, 'dark-annotated-1440.png') });
await darkPage.locator('[class*="homepage-editorial-module"][class*="atelierEngagement"]').screenshot({ path: path.join(OUT, 'upper-white-panels-dark-1440.png') });
await darkContext.close();

const darkMobileContext = await makeContext('dark', 'en');
const darkMobilePage = await darkMobileContext.newPage();
darkMobilePage.on('pageerror', (error) => report.pageErrors.push({ label: 'dark-mobile', message: String(error) }));
await darkMobilePage.setViewportSize({ width: 390, height: 844 });
await darkMobilePage.goto(BASE, { waitUntil: 'domcontentloaded' });
await settle(darkMobilePage);
report.darkMobile = await collect(darkMobilePage);
await darkMobilePage.screenshot({ path: path.join(OUT, 'home-dark-390-full.png'), fullPage: true });
await darkMobilePage.locator('[class*="homepage-editorial-module"][class*="atelierEngagement"]').screenshot({ path: path.join(OUT, 'upper-white-panels-dark-390.png') });
await darkMobileContext.close();

// One compact labelled contact sheet: actual rendered sources, item IDs and mappings.
const catalog = JSON.parse(fs.readFileSync(path.resolve('data/verified-supplier-products.json'), 'utf8'));
const bySrc = new Map(catalog.items.map((item) => [item.imageUrl, item]));
const contact = report.viewports['light-1440-light'];
const productCells = contact.productImages.map((image, index) => {
  const item = bySrc.get(image.src) || {};
  return {
    kind: 'PRODUCT',
    label: `P${index + 1} · ${item.id || 'ID not mapped'}`,
    source: image.src,
    sub: item.supplierName || contact.productTexts[index]?.meta || '',
  };
});
const areaCells = contact.areaTitles.map((area, index) => ({
  kind: 'AREA',
  label: `A${String(index + 1).padStart(2, '0')}`,
  source: area.image,
  sub: area.href || '',
}));
const logoCells = contact.logos.slice(0, 12).map((logo, index) => ({
  kind: 'LOGO',
  label: `L${String(index + 1).padStart(2, '0')}`,
  source: logo.src,
  sub: `${logo.naturalWidth}×${logo.naturalHeight}`,
}));
const cells = [...productCells, ...areaCells, ...logoCells];
const localAsset = (src) => {
  const value = String(src || '');
  const raw = value.startsWith('/_next/image?')
    ? new URL(value, 'http://localhost').searchParams.get('url') || ''
    : value;
  return path.resolve('public', raw.replace(/^\//, ''));
};
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;padding:18px;background:#fff;color:#262027;font:11px/1.35 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}
h1{font-size:16px;margin:0 0 4px}p{margin:0 0 12px;color:#4C404E}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.card{border:1px solid #C4C4C4;padding:6px;min-width:0;height:168px;overflow:hidden}
.card b{display:block;font-size:10px;letter-spacing:.04em}.card .src{display:block;font-size:8px;color:#4C404E;word-break:break-all;margin:4px 0}
.card .sub{display:block;font-size:8px;color:#4C404E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.frame{height:92px;display:grid;place-items:center;background:#F0F0F0;border:1px solid #E9E8EC}
img{max-width:100%;max-height:86px;object-fit:contain}
</style></head><body><h1>Local image-source contact sheet — one sheet, no visual approval</h1>
<p>Actual rendered URLs and IDs from the 1440px light homepage. Product IDs come from data/verified-supplier-products.json. Model cannot inspect image pixels; owner review required.</p>
<div class="grid">${cells.map((cell) => `<div class="card"><b>${esc(cell.kind)} ${esc(cell.label)}</b><span class="src">${esc(cell.source)}</span><div class="frame"><img src="${esc(localAsset(cell.source))}"></div><span class="sub">${esc(cell.sub)}</span></div>`).join('')}</div></body></html>`;
const contactHtmlPath = path.join(OUT, 'contact-sheet.html');
fs.writeFileSync(contactHtmlPath, html);
const contactPage = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await contactPage.goto(`file://${contactHtmlPath}`);
await contactPage.waitForLoadState('load');
await contactPage.evaluate(async () => {
  if (document.fonts?.ready) await document.fonts.ready;
  await new Promise((resolve) => setTimeout(resolve, 150));
});
await contactPage.screenshot({ path: path.join(OUT, 'image-source-contact-sheet.png'), fullPage: true });
await contactPage.close();

await browser.close();
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  generatedAt: report.generatedAt,
  viewports: Object.fromEntries(Object.entries(report.viewports).map(([key, value]) => [key, {
    theme: value.theme,
    lang: value.lang,
    overflowPx: value.overflowPx,
    areaCount: value.areaCount,
    productCount: value.productCount,
    logoCount: value.logoCount,
    areaThumb: value.areaThumb,
    productFrame: value.productFrames[0],
    logoWell: value.logoWell,
    totalsText: value.totalsText,
  }])),
  arabicChecks: report.arabicChecks,
  reducedMotionChecks: report.reducedMotionChecks,
  focus: report.focus,
  keyboard: report.keyboard,
  darkValues: report.dark.homepageVars,
  pageErrors: report.pageErrors,
  contactCells: cells.length,
}, null, 2));
