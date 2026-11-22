/**
 * Harvest first-party product observations from the existing supplier URLs.
 *
 * Input: data/supplier-visuals.json, generated from SupplierResearchCandidate,
 * Supplier and the curated registry. The manifest is read-only.
 *
 * Output:
 *   - public/suppliers/products/<supplier>-<hash>.webp
 *   - data/real-supplier-catalog.json
 *
 * Safety and scope:
 *   - 5 second total deadline per supplier site (HTML + selected image)
 *   - public HTTP(S) destinations only
 *   - meaningful image alt text, or a product-like og:image title
 *   - logos, icons, banners, social/payment marks and placeholders are excluded
 *   - media is downloaded and normalized locally; no hotlinks are emitted
 *   - existing supplier assets are never pruned or overwritten
 */
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_PATH = path.join(ROOT, 'data', 'supplier-visuals.json');
const OUTPUT_DIR = path.join(ROOT, 'public', 'suppliers', 'products');
const CATALOG_PATH = path.join(ROOT, 'data', 'real-supplier-catalog.json');
const LIMIT = Math.max(0, Number.parseInt(process.env.HARVEST_LIMIT ?? '0', 10) || 0);
const CONCURRENCY = Math.max(1, Math.min(24, Number.parseInt(process.env.HARVEST_CONCURRENCY ?? '16', 10) || 16));
const SITE_TIMEOUT_MS = Math.min(5_000, Math.max(1_000, Number.parseInt(process.env.HARVEST_TIMEOUT_MS ?? '5000', 10) || 5_000));
const MAX_HTML_BYTES = 2_000_000;
const MAX_IMAGE_BYTES = 8_000_000;
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 HotelsVendors supplier-product-harvester/1.0';

const IMAGE_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
  ['image/gif', 'gif'],
]);

const NON_PRODUCT_HINTS = /(?:^|[-_/.\s])(logo|logos|icon|icons|favicon|sprite|placeholder|lazy(?:load)?|loader|loading|pixel|tracker|avatar|profile|badge|flag|payment|payments|visa|mastercard|amex|facebook|instagram|linkedin|youtube|twitter|whatsapp|tiktok|social|arrow|chevron|menu|close|search|share|banner|slider|carousel|cover|hero|header|footer|background|bg|thumb|thumbnail|main|slide)(?:[-_/.\s]|$)/i;
const GENERIC_ALT = /^(?:image|photo|picture|product|products|item|items|shop|store|home|homepage|banner|hero|cover|slider|gallery|view|more|details|untitled|default|thumbnail|thumb|main|img|logo|about|about us|our team|team|journey|experiences|security services|payments|browse our products|partners who trust us|awesome image)$/i;
const NON_PRODUCT_TITLE = /(?:about\b|who we are|our team|our company|company profile|company|chairman|board of directors|leadership|global leaders|wholesale|بالجملة|industr(?:y|ies)|manufactur(?:er|ed|ing)|factory|facility|supplier|provider|browse our products|all products|partners?\b|joint venture|press release|news|event|journey|experiences|discover our|security services|^payments?$|solutions?\b|services?\b|^home\b|outdated browser|future of beauty|image gallery marquee|^our products$|\bproducts\b|^store$|\bsupplies\b|\bstore\b|import\b|export\b|^trading\b|app interface|تطبيق|شركة|للتوريدات|مستلزمات|الصناعات|للمطابخ|واجهة)/i;
const PRODUCT_OBJECT_HINT = /(?:product|pack|bottle|box|bag|case|can|jar|tube|carton|pouch|roll|sheet|towel|linen|pillow|duvet|mattress|chair|table|sofa|furniture|lounge|lamp|television|tv|fridge|refrigerator|cooker|oven|mixer|blender|dishwasher|uniform|shirt|trouser|apron|shoe|detergent|disinfectant|cleaner|shampoo|soap|tissue|paper|cup|plate|bowl|glass|cutlery|fork|knife|spoon|tray|container|food|rice|oil|flour|sugar|pasta|sauce|juice|water|coffee|tea|milk|cheese|chicken|beef|fish|seafood|date|spice|vegetable|pool|shade|tent|mat|pump|hose|chemical|sanitizer|dispenser|amenity|mop|trolley|umbrella|kettle|bathrobe|bedsheet|napkin|foil|cling film|zip.?lock|منتج|مياه|أرز|زيت|سكر|كرسي|طاولة|منظف|مطهر|منشفة|مرتبة|وسادة|كوب|طبق|ماكينة|ثلاجة|فرن|خلاط|مفرش|ملاءة|بطانية|مكنسة|خرطوم|مضخة|مظلة|حقيبة|عبوة|زجاجة|علبة|ورق|مناديل|صابون|شامبو|أثاث|توابل|معلب|معلبة|عصير|شاي|قهوة|جبن|دجاج|لحم|سمك|خضار|فوط|مناشف)/i;
const PRODUCT_HINT = PRODUCT_OBJECT_HINT;
const BLOCKED_SUPPLIER_IDS = new Set([
  'reg-3m-for-furniture-ffe-furnitur',
]);

const BLOCKED_SOURCE_IMAGES = new Set([
  'https://al-firoz.com/wp-content/uploads/2023/11/oui-768x403.webp',
  'https://3mforfurniture.com/wp-content/uploads/2024/09/%D8%A3%D8%AB%D8%A7%D8%AB-%D9%85%D9%86%D8%B2%D9%84%D9%8A-1.png',
  'https://laformaliving.com/wp-content/uploads/2023/09/cropped-soweb-1.png',
  'https://lastanza.com/wp-content/uploads/2019/07/ClassicKitchen.jpg',
  'https://egyptianswiss.com/wp-content/uploads/2023/02/p-label-fotor-m.png',
  'https://advancedhygienic.com/thumbs/600x450//photos/shares/upload/image035.jpg',
  'https://amreyalinens.com/wp-content/uploads/2024/10/Asset-1_1.png',
  'https://royaltents.net/wp-content/uploads/2025/06/outdoor-aluminum-umbrella-models-egypt.webp-scaled.webp',
  'https://3mforfurniture.com/wp-content/uploads/2024/09/%D8%A3%D8%AB%D8%A7%D8%AB-%D9%81%D9%86%D8%AF%D9%82%D9%8A-1.png',
  'https://amreyalinens.com/wp-content/uploads/2023/12/cropped-Group.png',
  'https://royaltents.net/wp-content/uploads/2025/04/buy-perfect-outdoor-shade-pergola-umbrella-installation-process-01.jpg',
  'https://egyptianswiss.com/wp-content/uploads/2023/04/Tomato-Paste.jpg',
]);

const IMAGE_HOST_ALLOWLIST = [
  'cdn.shopify.com',
  'static.wixstatic.com',
  'res.cloudinary.com',
  'cdn.prod.website-files.com',
  'cdn.jsdelivr.net',
];

function safeId(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 76) || 'supplier';
}

function decodeHtml(value) {
  return String(value ?? '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function cleanText(value, maxLength = 180) {
  return decodeHtml(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function parseAttributes(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([A-Za-z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attrs[match[1].toLowerCase()] = decodeHtml(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attrs;
}

function chooseSrcset(value) {
  if (typeof value !== 'string') return null;
  return value
    .split(',')
    .map((candidate) => {
      const [url, descriptor = ''] = candidate.trim().split(/\s+/);
      return { url, width: Number(descriptor.replace(/[^\d.]/g, '')) || 0 };
    })
    .filter((candidate) => candidate.url)
    .sort((left, right) => right.width - left.width)[0]?.url ?? null;
}

function meaningfulAlt(alt, supplierName) {
  const value = cleanText(alt).replace(/[_-]+/g, ' ');
  if (value.length < 4 || value.length > 220 || GENERIC_ALT.test(value) || NON_PRODUCT_TITLE.test(value)) return null;
  if (/\.[a-z0-9]{2,5}$/i.test(value) || /\b(?:image|photo|picture|pic)\s*\d*$/i.test(value) || /^(?:img|image|thumb|main|slide|photo)[-_\s]?\d*$/i.test(value)) return null;
  if (!PRODUCT_OBJECT_HINT.test(value)) return null;
  const letters = value.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 3) return null;
  const supplier = cleanText(supplierName).toLowerCase();
  if (value.toLowerCase() === supplier || value.toLowerCase() === `${supplier} logo`) return null;
  const withoutSupplier = supplier
    .split(/\s+/)
    .filter((token) => token.length > 3)
    .reduce((text, token) => text.replaceAll(token, ' '), value.toLowerCase());
  if (value.toLowerCase().includes(supplier) && !PRODUCT_OBJECT_HINT.test(withoutSupplier)) return null;
  if (/^(?:welcome to|home page|official website|best .* supplier|about us|contact us)$/i.test(value)) return null;
  return value;
}

function normalizeTitle(value, supplierName) {
  const text = cleanText(value, 180).replace(/[_-]+/g, ' ').replace(/\s*[|–—]\s*.*$/, '').trim();
  if (!text || GENERIC_ALT.test(text) || NON_PRODUCT_TITLE.test(text)) return null;
  if (text.toLowerCase() === cleanText(supplierName).toLowerCase()) return null;
  if (!PRODUCT_HINT.test(text) && !/\p{L}{4,}/u.test(text)) return null;
  return text;
}

function hostOf(value) {
  try { return new URL(value).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; }
}

function rootDomain(host) {
  const parts = host.split('.');
  return parts.length > 2 ? parts.slice(-2).join('.') : host;
}

function firstPartyImage(imageUrl, pageUrl) {
  const imageHost = hostOf(imageUrl);
  const pageHost = hostOf(pageUrl);
  if (!imageHost || !pageHost) return false;
  if (imageHost === pageHost || rootDomain(imageHost) === rootDomain(pageHost)) return true;
  return IMAGE_HOST_ALLOWLIST.some((host) => imageHost === host || imageHost.endsWith(`.${host}`));
}

function withDeadline(promise, deadline) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) return Promise.reject(new Error('SITE_TIMEOUT'));
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('SITE_TIMEOUT')), remaining); }),
  ]).finally(() => clearTimeout(timer));
}

async function fetchPublic(url, deadline, { accept, maxBytes }) {
  let current = new URL(url);
  for (let redirects = 0; redirects <= 4; redirects += 1) {
    if (!['https:', 'http:'].includes(current.protocol) || current.username || current.password) throw new Error('UNSAFE_URL');
    if (current.hostname === 'localhost' || current.hostname.endsWith('.local') || current.hostname.endsWith('.internal')) throw new Error('PRIVATE_HOST');
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error('SITE_TIMEOUT');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remaining);
    let response;
    try {
      response = await fetch(current, {
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'user-agent': USER_AGENT, accept },
      });
    } catch (error) {
      if (controller.signal.aborted) throw new Error('SITE_TIMEOUT');
      throw error;
    } finally {
      clearTimeout(timer);
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) throw new Error(`HTTP_${response.status}`);
      current = new URL(location, current);
      continue;
    }
    if (!response.ok) throw new Error(`HTTP_${response.status}`);
    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > maxBytes) throw new Error('RESPONSE_TOO_LARGE');
    const bytes = Buffer.from(await withDeadline(response.arrayBuffer(), deadline));
    if (!bytes.length || bytes.length > maxBytes) throw new Error('RESPONSE_TOO_LARGE');
    return { response, bytes, finalUrl: current.toString() };
  }
  throw new Error('TOO_MANY_REDIRECTS');
}

function extractCandidates(html, pageUrl, supplier) {
  const candidates = [];
  const meta = new Map();
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = parseAttributes(match[0]);
    const key = (attrs.property || attrs.name || '').toLowerCase();
    if (key && attrs.content) meta.set(key, attrs.content);
  }
  const ogTitle = normalizeTitle(meta.get('og:title') || meta.get('twitter:title'), supplier.name);
  const documentTitle = normalizeTitle(meta.get('title') || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], supplier.name);

  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const attrs = parseAttributes(match[0]);
    const raw = chooseSrcset(attrs.srcset) || attrs['data-src'] || attrs['data-lazy-src'] || attrs['data-original'] || attrs.src;
    if (!raw) continue;
    let imageUrl;
    try { imageUrl = new URL(raw, pageUrl).toString(); } catch { continue; }
    const alt = meaningfulAlt(attrs.alt, supplier.name);
    if (!alt) continue;
    if (NON_PRODUCT_HINTS.test(`${attrs.alt} ${attrs.title} ${attrs.class} ${imageUrl}`)) continue;
    if (!PRODUCT_HINT.test(alt) && !PRODUCT_HINT.test(imageUrl) && !/(?:product|item|collection|shop|catalog|catalogue)/i.test(`${attrs.class} ${imageUrl}`)) continue;
    if (!firstPartyImage(imageUrl, pageUrl) || BLOCKED_SOURCE_IMAGES.has(imageUrl)) continue;
    let score = 30;
    if (PRODUCT_HINT.test(alt)) score += 25;
    if (PRODUCT_HINT.test(imageUrl)) score += 12;
    if (Number(attrs.width) >= 500 || Number(attrs.height) >= 350) score += 10;
    if (/(?:product|item|collection|shop|catalog|catalogue)/i.test(`${attrs.class} ${imageUrl}`)) score += 8;
    candidates.push({ imageUrl, title: alt, source: 'img-alt', score });
  }

  for (const key of ['og:image', 'og:image:url', 'twitter:image', 'twitter:image:src']) {
    const raw = meta.get(key);
    if (!raw) continue;
    let imageUrl;
    try { imageUrl = new URL(raw, pageUrl).toString(); } catch { continue; }
    if (!firstPartyImage(imageUrl, pageUrl) || BLOCKED_SOURCE_IMAGES.has(imageUrl)) continue;
    if (NON_PRODUCT_HINTS.test(imageUrl)) continue;
    const title = ogTitle || documentTitle;
    if (!title) continue;
    if (!PRODUCT_OBJECT_HINT.test(title)) continue;
    candidates.push({ imageUrl, title, source: key, score: PRODUCT_OBJECT_HINT.test(title) || PRODUCT_OBJECT_HINT.test(imageUrl) ? 34 : 18 });
  }

  const seen = new Set();
  return candidates
    .sort((left, right) => right.score - left.score)
    .filter((candidate) => {
      const key = candidate.imageUrl.replace(/[?#].*$/, '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
}

async function downloadCandidate(candidate, supplier, deadline) {
  const { response, bytes, finalUrl } = await fetchPublic(candidate.imageUrl, deadline, {
    accept: 'image/avif,image/webp,image/png,image/jpeg,image/*',
    maxBytes: MAX_IMAGE_BYTES,
  });
  const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!IMAGE_TYPES.has(contentType)) throw new Error('NOT_IMAGE');
  const metadata = await sharp(bytes).metadata().catch(() => null);
  if (!metadata?.width || !metadata?.height) throw new Error('UNREADABLE_IMAGE');
  if (metadata.width < 320 || metadata.height < 240) throw new Error('IMAGE_TOO_SMALL');
  const ratio = metadata.width / metadata.height;
  if (ratio > 3.4 || ratio < 0.22) throw new Error('BANNER_ASPECT_RATIO');
  if (NON_PRODUCT_HINTS.test(finalUrl)) throw new Error('NON_PRODUCT_URL');

  const normalized = await sharp(bytes)
    .rotate()
    .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();
  const hash = createHash('sha256').update(normalized).digest('hex').slice(0, 14);
  const filename = `${safeId(supplier.id)}-${hash}.webp`;
  const localPath = path.join(OUTPUT_DIR, filename);
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.access(localPath).catch(async () => {
    await fs.writeFile(localPath, normalized, { flag: 'wx' }).catch(async (error) => {
      if (error?.code !== 'EEXIST') throw error;
    });
  });
  return {
    productImage: `/suppliers/products/${filename}`,
    productTitle: candidate.title,
    sourceImageUrl: finalUrl,
    width: metadata.width,
    height: metadata.height,
  };
}

async function harvestSupplier(supplier) {
  if (BLOCKED_SUPPLIER_IDS.has(supplier.id)) return { ok: false, error: 'BLOCKED_NON_PRODUCT_MEDIA', elapsedMs: 0, item: { supplierName: supplier.name, category: supplier.category || null } };
  const deadline = Date.now() + SITE_TIMEOUT_MS;
  const startedAt = Date.now();
  try {
    const page = await fetchPublic(supplier.website, deadline, {
      accept: 'text/html,application/xhtml+xml',
      maxBytes: MAX_HTML_BYTES,
    });
    const contentType = (page.response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) throw new Error('NOT_HTML');
    const html = page.bytes.toString('utf8');
    const candidates = extractCandidates(html, page.finalUrl, supplier);
    let lastError = 'NO_MEANINGFUL_PRODUCT_IMAGE';
    for (const candidate of candidates) {
      try {
        const image = await downloadCandidate(candidate, supplier, deadline);
        const logoExists = supplier.logo && await fs.access(path.join(ROOT, 'public', supplier.logo)).then(() => true).catch(() => false);
        return {
          ok: true,
          item: {
            supplierName: supplier.name,
            supplierLogo: logoExists ? supplier.logo : null,
            website: supplier.website,
            category: supplier.category || 'UNCATEGORIZED',
            productTitle: image.productTitle,
            productImage: image.productImage,
            sourcePage: page.finalUrl,
            sourceImageUrl: image.sourceImageUrl,
            fetchedAt: new Date().toISOString(),
            harvestMethod: candidate.source,
            imageDimensions: { width: image.width, height: image.height },
          },
          elapsedMs: Date.now() - startedAt,
        };
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        if (lastError === 'SITE_TIMEOUT') break;
      }
    }
    return { ok: false, error: lastError, elapsedMs: Date.now() - startedAt, item: { supplierName: supplier.name, website: supplier.website, category: supplier.category || null } };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      elapsedMs: Date.now() - startedAt,
      item: { supplierName: supplier.name, website: supplier.website, category: supplier.category || null },
    };
  }
}

async function main() {
  const source = JSON.parse(await fs.readFile(SOURCE_PATH, 'utf8'));
  const suppliers = Array.isArray(source.suppliers) ? source.suppliers : [];
  if (!suppliers.length) throw new Error('NO_SUPPLIERS_IN_MANIFEST');
  console.log(`[supplier-products] ${suppliers.length} supplier URLs · ${SITE_TIMEOUT_MS}ms/site · concurrency ${CONCURRENCY}`);
  const work = LIMIT > 0 ? suppliers.slice(0, LIMIT) : suppliers;
  const results = [];
  let cursor = 0;
  let completed = 0;

  const workers = Array.from({ length: Math.min(CONCURRENCY, work.length) }, async () => {
    while (cursor < work.length) {
      const supplier = work[cursor++];
      const result = await harvestSupplier(supplier);
      results.push(result);
      completed += 1;
      if (completed % 20 === 0 || completed === work.length) {
        console.log(`[supplier-products] ${completed}/${work.length} · ${results.filter((entry) => entry.ok).length} harvested · ${Date.now()}ms`);
      }
    }
  });
  await Promise.all(workers);

  const items = results.filter((result) => result.ok).map((result) => result.item).sort((left, right) => {
    return left.category.localeCompare(right.category) || left.supplierName.localeCompare(right.supplierName) || left.productTitle.localeCompare(right.productTitle);
  });
  const failureCounts = results.filter((result) => !result.ok).reduce((counts, result) => {
    counts[result.error] = (counts[result.error] || 0) + 1;
    return counts;
  }, {});
  const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    sourceManifest: 'data/supplier-visuals.json',
    sourceDescription: 'SupplierResearchCandidate + Supplier + curated supplier registry',
    siteTimeoutMs: SITE_TIMEOUT_MS,
    supplierUrlsChecked: work.length,
    items,
  };
  await fs.mkdir(path.dirname(CATALOG_PATH), { recursive: true });
  await fs.writeFile(CATALOG_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  const summary = {
    catalog: path.relative(ROOT, CATALOG_PATH),
    suppliersChecked: work.length,
    harvestedProducts: items.length,
    suppliersWithProducts: new Set(items.map((item) => item.website)).size,
    categories: Object.fromEntries([...new Set(items.map((item) => item.category))].sort().map((category) => [category, items.filter((item) => item.category === category).length])),
    failures: results.length - items.length,
    failureCounts,
    maxSiteTimeoutMs: SITE_TIMEOUT_MS,
  };
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error('[supplier-products] failed:', error);
  process.exitCode = 1;
});
