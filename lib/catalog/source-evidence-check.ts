import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/**
 * Server-side check of a supplier-submitted source page and image.
 *
 * A URL on the right hostname proves nothing on its own: the page may not
 * exist, may redirect elsewhere, or may not mention the product at all. This
 * fetches both, with the supplier's URL treated as untrusted input:
 * - only http and https, and only the recorded supplier host and its subdomains
 *   (every redirect hop is re-checked)
 * - no private, loopback, link-local or unique-local addresses, checked on the
 *   resolved IP of every hop so DNS cannot point the fetch inside the network
 * - no credentials in the URL, no cookies, no ambient auth
 * - a hard timeout and a byte cap
 *
 * A failure here is a fact for the reviewer, never a block: the reviewer may
 * still publish, and what they were shown is written to the audit record.
 */

const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;

export type SourceEvidenceReport = {
  productId: string;
  checkedAt: string;
  source: { url: string; status: number | null; finalUrl: string | null; contentType: string | null; bytes: number | null; referenceFound: boolean; matchedOn: 'sku' | 'name' | null };
  image: { url: string; status: number | null; finalUrl: string | null; contentType: string | null; bytes: number | null };
  ok: boolean;
  error: string | null;
};

function privateAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  const lower = address.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fe80') || lower.startsWith('fc') || lower.startsWith('fd')) return true;
  if (lower.startsWith('::ffff:')) return privateAddress(lower.slice(7));
  return false;
}

function hostAllowed(hostname: string, website: URL): boolean {
  return hostname === website.hostname || hostname.endsWith(`.${website.hostname}`);
}

async function guardUrl(raw: string, website: URL): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  let url: URL;
  try { url = new URL(raw); } catch { return { ok: false, error: 'URL_INVALID' }; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, error: 'PROTOCOL_NOT_ALLOWED' };
  if (url.username || url.password) return { ok: false, error: 'CREDENTIALS_IN_URL' };
  if (!hostAllowed(url.hostname, website)) return { ok: false, error: 'HOST_NOT_ON_SUPPLIER_WEBSITE' };
  try {
    const resolved = await lookup(url.hostname, { all: true });
    if (!resolved.length) return { ok: false, error: 'HOST_NOT_RESOLVED' };
    if (resolved.some((entry) => privateAddress(entry.address))) return { ok: false, error: 'PRIVATE_ADDRESS_NOT_ALLOWED' };
  } catch {
    return { ok: false, error: 'HOST_NOT_RESOLVED' };
  }
  return { ok: true, url };
}

async function fetchCapped(startUrl: string, website: URL): Promise<{ status: number | null; finalUrl: string | null; contentType: string | null; bytes: number | null; text: string | null; error: string | null }> {
  let current = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const guarded = await guardUrl(current, website);
    if (!guarded.ok) return { status: null, finalUrl: current, contentType: null, bytes: null, text: null, error: guarded.error };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(guarded.url, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: { accept: 'text/html,application/xhtml+xml,image/*;q=0.8,*/*;q=0.5', 'user-agent': 'HOVIN-evidence-check/1.0' },
        cache: 'no-store',
        credentials: 'omit',
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) return { status: response.status, finalUrl: guarded.url.toString(), contentType: null, bytes: null, text: null, error: 'REDIRECT_WITHOUT_LOCATION' };
        current = new URL(location, guarded.url).toString();
        continue;
      }
      const contentType = response.headers.get('content-type');
      let bytes = 0;
      let text = '';
      const reader = response.body?.getReader();
      if (reader) {
        const decoder = new TextDecoder();
        while (bytes < MAX_BYTES) {
          const chunk = await reader.read();
          if (chunk.done) break;
          bytes += chunk.value.byteLength;
          if (contentType && (contentType.includes('text') || contentType.includes('json') || contentType.includes('xml'))) {
            text += decoder.decode(chunk.value, { stream: true });
          }
          if (bytes >= MAX_BYTES) { await reader.cancel().catch(() => undefined); break; }
        }
      }
      return { status: response.status, finalUrl: guarded.url.toString(), contentType, bytes, text, error: null };
    } catch (error) {
      const aborted = error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
      return { status: null, finalUrl: guarded.url.toString(), contentType: null, bytes: null, text: null, error: aborted ? 'TIMEOUT' : 'FETCH_FAILED' };
    } finally {
      clearTimeout(timer);
    }
  }
  return { status: null, finalUrl: current, contentType: null, bytes: null, text: null, error: 'TOO_MANY_REDIRECTS' };
}

export async function checkSourceEvidence(input: { productId: string; productName: string; sku: string; sourceUrl: string; imageUrl: string; supplierWebsite: string | null }): Promise<SourceEvidenceReport> {
  const checkedAt = new Date().toISOString();
  const report: SourceEvidenceReport = {
    productId: input.productId,
    checkedAt,
    source: { url: input.sourceUrl, status: null, finalUrl: null, contentType: null, bytes: null, referenceFound: false, matchedOn: null },
    image: { url: input.imageUrl, status: null, finalUrl: null, contentType: null, bytes: null },
    ok: false,
    error: null,
  };
  let website: URL;
  try {
    if (!input.supplierWebsite) return { ...report, error: 'SUPPLIER_WEBSITE_NOT_RECORDED' };
    website = new URL(input.supplierWebsite);
  } catch {
    return { ...report, error: 'SUPPLIER_WEBSITE_INVALID' };
  }

  const page = await fetchCapped(input.sourceUrl, website);
  report.source.status = page.status;
  report.source.finalUrl = page.finalUrl;
  report.source.contentType = page.contentType;
  report.source.bytes = page.bytes;

  if (page.text) {
    const haystack = page.text.toLowerCase();
    if (input.sku && haystack.includes(input.sku.toLowerCase())) { report.source.referenceFound = true; report.source.matchedOn = 'sku'; }
    else if (input.productName && haystack.includes(input.productName.toLowerCase())) { report.source.referenceFound = true; report.source.matchedOn = 'name'; }
  }

  const image = await fetchCapped(input.imageUrl, website);
  report.image.status = image.status;
  report.image.finalUrl = image.finalUrl;
  report.image.contentType = image.contentType;
  report.image.bytes = image.bytes;

  const pageOk = page.status !== null && page.status >= 200 && page.status < 300;
  const imageOk = image.status !== null && image.status >= 200 && image.status < 300;
  report.ok = pageOk && imageOk && report.source.referenceFound;
  if (!report.ok) {
    report.error = page.error ?? image.error ?? (!pageOk ? `SOURCE_HTTP_${page.status}` : !imageOk ? `IMAGE_HTTP_${image.status}` : 'PRODUCT_REFERENCE_NOT_FOUND_IN_PAGE');
  }
  return report;
}
