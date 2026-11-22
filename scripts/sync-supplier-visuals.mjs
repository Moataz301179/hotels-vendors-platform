/**
 * Read-only supplier visual synchronisation.
 *
 * Sources:
 *   - SupplierResearchCandidate (PostgreSQL, SELECT only)
 *   - Supplier (PostgreSQL, SELECT only)
 *   - curated public REGISTRY_ENTRIES
 *
 * Outputs:
 *   - public/suppliers/<supplier-id>/hero-*.(jpg|png|webp|avif)
 *   - public/suppliers/<supplier-id>/logo-*.(jpg|png|webp|avif|ico)
 *   - data/supplier-visuals.json
 *
 * This script performs no Prisma writes and no SQL mutations.
 */
import { createHash } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { promises as fs } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import sharp from 'sharp';
import { REGISTRY_ENTRIES } from '../lib/registry/registry-data.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUPPLIER_ROOT = path.join(ROOT, 'public', 'suppliers');
const MANIFEST_PATH = path.join(ROOT, 'data', 'supplier-visuals.json');
const CONCURRENCY = Number.parseInt(process.env.SUPPLIER_VISUAL_CONCURRENCY ?? '8', 10);
const LIMIT = Number.parseInt(process.env.SUPPLIER_VISUAL_LIMIT ?? '0', 10);
const FETCH_TIMEOUT_MS = 12_000;
const MAX_HTML_BYTES = 2_500_000;
const MAX_IMAGE_BYTES = 9_000_000;
const MAX_IMAGES = 1;
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 HotelsVendors supplier-media-sync/1.0';

const IMAGE_EXTENSIONS = new Map([
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
  ['image/x-icon', 'ico'],
  ['image/vnd.microsoft.icon', 'ico'],
]);
const PRODUCT_IMAGE_HINTS = /(?:hero|product|collection|catalog|catalogue|shop|upload|wp-content|hospitality|hotel|kitchen|linen|supply|supplies|equipment|tableware|amenit|uniform|furniture|pool)/i;
const REJECT_IMAGE_HINTS = /(?:logo|icon|sprite|avatar|placeholder|lazy|loading|pixel|tracker|badge|payment|visa|mastercard|facebook|instagram|linkedin|whatsapp|flag|spinner)/i;
const BLOCKED_PUBLIC_TEXT = /(?:listed in yellow pages|official site checked|checked\s+2026[-/]\d|checked\s+20\d\d[-/]\d|scrapegraphai|observed product records|no automatic publication)/i;
const BLOCKED_LEGACY_VISUALS = new Set([
  '/assets/suppliers/products/abo-aly-sea-food-food-beverage-chilled-frozen-shot.png',
  '/assets/suppliers/products/al-firoz-commercial-kitchen-shot.png',
  '/assets/suppliers/products/alpha-international-seed.png',
  '/assets/suppliers/products/boom-plus-for-manufacturing-and-commerce-food-beverage-dry-goods-shot.png',
  '/assets/suppliers/products/elmustaneer-food-beverage-beverages-shot.png',
  '/assets/suppliers/products/emkay-foods-food-beverage-chilled-frozen-shot.png',
  '/assets/suppliers/products/kbk-active-seed.png',
  '/assets/suppliers/products/royal-food-industries-food-beverage-beverages-shot.png',
  '/assets/suppliers/products/s-cola-food-beverage-beverages-shot.png',
]);

function normalizeHost(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

function normalizeWebsite(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    url.hash = '';
    return url.toString();
  } catch {
    return null;
  }
}

function safeId(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90) || 'supplier';
}

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

function isPrivateIp(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  if (net.isIPv6(address)) return address === '::1' || address.startsWith('fc') || address.startsWith('fd') || address.startsWith('fe80:');
  return false;
}

const verifiedHosts = new Map();
async function assertPublicHttpUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('INVALID_URL'); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('UNSAFE_URL');
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('PRIVATE_HOST');
  if (net.isIP(host) && isPrivateIp(host)) throw new Error('PRIVATE_IP');
  if (!net.isIP(host)) {
    if (verifiedHosts.has(host)) {
      if (!verifiedHosts.get(host)) throw new Error('PRIVATE_RESOLVED_HOST');
      return url;
    }
    const addresses = await lookup(host, { all: true, verbatim: true }).catch(() => []);
    const allowed = addresses.length > 0 && addresses.every((entry) => !isPrivateIp(entry.address));
    verifiedHosts.set(host, allowed);
    if (!allowed) throw new Error('PRIVATE_RESOLVED_HOST');
  }
  return url;
}

async function fetchWithTimeout(url, options = {}) {
  await assertPublicHttpUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': USER_AGENT, accept: '*/*', ...options.headers },
      signal: controller.signal,
      ...options,
    });
  } finally {
    clearTimeout(timer);
  }
}

function parseAttributes(tag) {
  const attributes = {};
  for (const match of tag.matchAll(/([A-Za-z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attributes[match[1].toLowerCase()] = decodeHtml(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attributes;
}

function collectJsonLdImages(value, output = []) {
  if (typeof value === 'string') return output;
  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdImages(item, output);
    return output;
  }
  if (!value || typeof value !== 'object') return output;
  for (const [key, child] of Object.entries(value)) {
    if (/^(image|primaryimageofpage|thumbnailurl)$/i.test(key)) {
      if (typeof child === 'string') output.push(child);
      else if (child && typeof child === 'object') {
        if (typeof child.url === 'string') output.push(child.url);
        if (typeof child.contentUrl === 'string') output.push(child.contentUrl);
        if (Array.isArray(child)) collectJsonLdImages(child, output);
      }
    }
    collectJsonLdImages(child, output);
  }
  return output;
}

function chooseSrcset(value) {
  if (typeof value !== 'string') return null;
  const candidates = value.split(',').map((part) => {
    const [url, descriptor = ''] = part.trim().split(/\s+/);
    const width = Number(descriptor.replace(/[^\d.]/g, '')) || 0;
    return { url, width };
  }).filter((entry) => entry.url);
  candidates.sort((a, b) => b.width - a.width);
  return candidates[0]?.url ?? null;
}

function extractPageMedia(html, pageUrl) {
  const heroCandidates = [];
  const logoCandidates = [];
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = parseAttributes(match[0]);
    const key = (attrs.property || attrs.name || '').toLowerCase();
    const content = attrs.content || '';
    if (!content) continue;
    if (/^(og:image(?::url)?|twitter:image(?::src)?|image)$/.test(key)) heroCandidates.push({ url: content, score: 100 });
    if (/logo/.test(key)) logoCandidates.push({ url: content, score: 90 });
  }
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(decodeHtml(match[1].trim()));
      for (const image of collectJsonLdImages(parsed)) heroCandidates.push({ url: image, score: 90 });
    } catch { /* invalid third-party JSON-LD is ignored */ }
  }
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = parseAttributes(match[0]);
    if (/(?:icon|apple-touch-icon)/i.test(attrs.rel || '') && attrs.href) logoCandidates.push({ url: attrs.href, score: 60 });
  }
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const attrs = parseAttributes(match[0]);
    const raw = chooseSrcset(attrs.srcset) || attrs['data-src'] || attrs['data-lazy-src'] || attrs.src;
    if (!raw) continue;
    const descriptor = [attrs.alt, attrs.title, attrs.class, raw].filter(Boolean).join(' ');
    let score = 20;
    if (PRODUCT_IMAGE_HINTS.test(descriptor)) score += 30;
    if (Number(attrs.width) >= 600 || Number(attrs.height) >= 400) score += 20;
    if (/(?:hero|product|collection|category|banner)/i.test(attrs.class || '')) score += 20;
    heroCandidates.push({ url: raw, score });
    if (/(?:logo|brand)/i.test(descriptor)) logoCandidates.push({ url: raw, score: 70 });
  }
  const resolve = (candidate) => {
    try {
      const value = new URL(candidate.url, pageUrl).toString();
      if (!/^https?:/i.test(value)) return null;
      if (/^data:|^blob:/i.test(value)) return null;
      if (REJECT_IMAGE_HINTS.test(value)) return null;
      return { ...candidate, url: value };
    } catch {
      return null;
    }
  };
  const pick = (items, max = 12) => {
    const seen = new Set();
    return items.map(resolve).filter(Boolean).sort((a, b) => b.score - a.score).filter((item) => {
      const key = item.url.replace(/[?#].*$/, '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, max);
  };
  return { heroes: pick(heroCandidates), logos: pick(logoCandidates, 4) };
}

async function fetchHtml(url) {
  const response = await fetchWithTimeout(url, { headers: { accept: 'text/html,application/xhtml+xml' } });
  if (!response.ok) throw new Error(`HTTP_${response.status}`);
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html') && !type.includes('application/xhtml+xml')) throw new Error('NOT_HTML');
  const length = Number(response.headers.get('content-length') || 0);
  if (length > MAX_HTML_BYTES) throw new Error('HTML_TOO_LARGE');
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_HTML_BYTES) throw new Error('HTML_TOO_LARGE');
  return bytes.toString('utf8');
}

async function downloadImage(url, destinationDir, prefix, { minWidth = 500, minHeight = 350 } = {}) {
  const response = await fetchWithTimeout(url, { headers: { accept: 'image/avif,image/webp,image/png,image/jpeg,image/*' } });
  if (!response.ok) throw new Error(`IMAGE_HTTP_${response.status}`);
  const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!IMAGE_EXTENSIONS.has(type)) throw new Error('NOT_IMAGE');
  const length = Number(response.headers.get('content-length') || 0);
  if (length > MAX_IMAGE_BYTES) throw new Error('IMAGE_TOO_LARGE');
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new Error('IMAGE_TOO_LARGE');
  const metadata = await sharp(bytes).metadata().catch(() => null);
  if (!metadata?.width || !metadata?.height || metadata.width < minWidth || metadata.height < minHeight) throw new Error('IMAGE_TOO_SMALL');
  const normalized = await sharp(bytes)
    .rotate()
    .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();
  const hash = createHash('sha256').update(normalized).digest('hex');
  const filename = `${prefix}-${hash.slice(0, 12)}.webp`;
  await fs.mkdir(destinationDir, { recursive: true });
  await fs.writeFile(path.join(destinationDir, filename), normalized);
  return { publicPath: `/suppliers/${path.basename(destinationDir)}/${filename}`, bytes: normalized.length, type: 'image/webp', hash };
}

async function loadDatabaseRows() {
  if (!process.env.DATABASE_URL) return { suppliers: [], candidates: [] };
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 20_000 });
  await client.connect();
  try {
    const [suppliers, candidates] = await Promise.all([
      client.query('SELECT "id","name","website","city","governorate","description","logoUrl","isVerified" FROM "Supplier" WHERE "deletedAt" IS NULL ORDER BY "name" ASC'),
      client.query('SELECT "id","name","website","categories","status" FROM "SupplierResearchCandidate" WHERE "deletedAt" IS NULL ORDER BY "name" ASC'),
    ]);
    return { suppliers: suppliers.rows, candidates: candidates.rows };
  } finally {
    await client.end();
  }
}

function mergeSupplierSources({ suppliers, candidates }) {
  const records = [];
  const byDomain = new Map();
  function add(record, { enrichOnly = false } = {}) {
    const website = normalizeWebsite(record.website);
    if (!website) return;
    const domain = normalizeHost(website);
    if (!domain) return;
    const existing = byDomain.get(domain);
    if (existing) {
      existing.name ||= record.name;
      existing.city ||= record.city || record.governorate || null;
      existing.logo ||= record.logo || record.logoUrl || null;
      existing.category ||= record.category || null;
      existing.dbIds.push(...(record.dbIds || []));
      return;
    }
    if (enrichOnly) return;
    const item = {
      id: record.id,
      name: record.name,
      website,
      websiteHost: domain,
      city: record.city || record.governorate || null,
      logo: record.logo || record.logoUrl || null,
      category: record.category || null,
      existingImage: record.existingImage || null,
      dbIds: record.dbIds || [],
    };
    byDomain.set(domain, item);
    records.push(item);
  }
  for (const entry of REGISTRY_ENTRIES) add({ ...entry, existingImage: entry.heroImage ?? null });
  for (const supplier of suppliers) add({ id: `db-supplier-${supplier.id}`, name: supplier.name, website: supplier.website, city: supplier.city || supplier.governorate, logoUrl: supplier.logoUrl, category: null, dbIds: [supplier.id] }, { enrichOnly: true });
  for (const candidate of candidates) {
    const categories = Array.isArray(candidate.categories) ? candidate.categories : [];
    add({ id: `db-research-${candidate.id}`, name: candidate.name, website: candidate.website, category: categories[0] ?? null, dbIds: [candidate.id] }, { enrichOnly: true });
  }
  return records;
}

function publicDescription(value) {
  if (typeof value !== 'string') return null;
  const cleaned = value
    .replace(/(?:listed in yellow pages[^.]*\.?|official site checked[^.]*\.?|checked\s+20\d\d[-/]\d[^.]*\.?|scrapegraphai[^.]*\.?)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || BLOCKED_PUBLIC_TEXT.test(cleaned)) return null;
  return cleaned.slice(0, 220);
}

async function visualForSupplier(supplier) {
  const directory = path.join(SUPPLIER_ROOT, safeId(supplier.id));
  const usableExistingImage = supplier.existingImage && !BLOCKED_LEGACY_VISUALS.has(supplier.existingImage) ? supplier.existingImage : null;
  const base = {
    id: supplier.id,
    name: supplier.name,
    website: supplier.website,
    websiteHost: supplier.websiteHost,
    category: supplier.category,
    city: supplier.city,
    logo: supplier.logo,
    images: usableExistingImage ? [usableExistingImage] : [],
    sourcePage: null,
    sourceImageUrl: null,
    status: usableExistingImage ? 'existing-local' : 'pending',
    fetchedAt: new Date().toISOString(),
  };
  try {
    const html = await fetchHtml(supplier.website);
    const media = extractPageMedia(html, supplier.website);
    if (!base.logo && media.logos[0]) {
      try {
        const downloadedLogo = await downloadImage(media.logos[0].url, directory, 'logo', { minWidth: 64, minHeight: 64 });
        base.logo = downloadedLogo.publicPath;
      } catch { /* retain the normalized monogram fallback */ }
    }
    if (media.heroes.length) {
      const downloaded = [];
      const hashes = new Set();
      let selectedSourceUrl = null;
      for (const candidate of media.heroes) {
        if (downloaded.length >= MAX_IMAGES) break;
        try {
          const image = await downloadImage(candidate.url, directory, 'hero');
          if (hashes.has(image.hash)) continue;
          hashes.add(image.hash);
          downloaded.push(image.publicPath);
          selectedSourceUrl ||= candidate.url;
        } catch { /* try the next candidate */ }
      }
      if (downloaded.length) {
        base.images = downloaded;
        base.sourcePage = supplier.website;
        base.sourceImageUrl = selectedSourceUrl;
        base.status = 'downloaded';
      }
    }
    return base;
  } catch (error) {
    base.error = error instanceof Error ? error.message : String(error);
    base.status = usableExistingImage ? 'existing-local' : 'failed';
    return base;
  }
}

async function main() {
  const db = await loadDatabaseRows();
  let suppliers = mergeSupplierSources(db);
  if (LIMIT > 0) suppliers = suppliers.slice(0, LIMIT);
  await fs.mkdir(SUPPLIER_ROOT, { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  const results = [];
  let cursor = 0;
  let completed = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(CONCURRENCY, suppliers.length)) }, async () => {
    while (cursor < suppliers.length) {
      const supplier = suppliers[cursor++];
      const visual = await visualForSupplier(supplier);
      visual.description = publicDescription(visual.description);
      results.push(visual);
      completed += 1;
      if (completed % 20 === 0 || completed === suppliers.length) {
        console.log(`[supplier-visuals] ${completed}/${suppliers.length} processed · ${results.filter((item) => item.status === 'downloaded').length} downloaded`);
      }
    }
  });
  await Promise.all(workers);
  results.sort((a, b) => a.name.localeCompare(b.name));
  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: 'SupplierResearchCandidate + Supplier + curated REGISTRY_ENTRIES',
    supplierCount: results.length,
    withImages: results.filter((item) => item.images.length > 0).length,
    downloaded: results.filter((item) => item.status === 'downloaded').length,
    suppliers: results,
  };
  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  const referencedFiles = new Set(results.flatMap((item) => [item.logo, ...item.images]).filter((value) => typeof value === 'string' && value.startsWith('/suppliers/')));
  async function prune(directory) {
    const entries = await fs.readdir(directory, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) await prune(fullPath);
      else {
        const publicPath = `/${path.relative(path.join(ROOT, 'public'), fullPath).split(path.sep).join('/')}`;
        if (!referencedFiles.has(publicPath)) await fs.unlink(fullPath).catch(() => {});
      }
    }
  }
  await prune(SUPPLIER_ROOT);
  console.log(JSON.stringify({ manifest: MANIFEST_PATH, supplierCount: manifest.supplierCount, withImages: manifest.withImages, downloaded: manifest.downloaded, failed: results.filter((item) => item.status === 'failed').length }, null, 2));
}

main().catch((error) => {
  console.error('[supplier-visuals] failed:', error);
  process.exitCode = 1;
});
