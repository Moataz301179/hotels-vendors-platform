import { createHash } from 'node:crypto';
import { readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = JSON.parse(await readFile(path.join(root, 'data/real-supplier-catalog.json'), 'utf8'));
const output = path.join(root, 'data/verified-supplier-products.json');
const categoryCodes = {
  COMMERCIAL_KITCHEN: '01', TABLEWARE_BUFFET: '01', PACKAGING_DISPOSABLES: '01',
  FOOD_BEVERAGE_BEVERAGES: '01', FOOD_BEVERAGE_CHILLED_FROZEN: '01', FOOD_BEVERAGE_DRY_GOODS: '01',
  HOUSEKEEPING_CLEANING_CHEMICALS: '02', HOUSEKEEPING_PAPER_DISPOSABLES: '02', LINEN_TEXTILES: '02',
  STAFF_UNIFORMS: '07', FFE_FURNITURE: '05', OUTDOOR_POOL: '05',
};
const invalidTitle = /(?:^|\b)(logo|banner|slide|icon|header|placeholder|img[_ -]?\d+|photo[_ -]?\d+)(?:\b|$)/i;
const nonHospitalityTitle = /\b(?:nurse|scrubs?|medical|surgical|clinic(?:al)?|hospitals?)\b|(?:سكرب|سكراب|طبي|طبية|تمريض|مستشفى)/i;
const mismatch = {
  FFE_FURNITURE: /sheet|linen|towel|bathrobe|plate|cutlery|kettle/i,
  FOOD_BEVERAGE_CHILLED_FROZEN: /packag|paper|bag|juice/i,
  HOUSEKEEPING_CLEANING_CHEMICALS: /trolley|mop|shampoo/i,
  OUTDOOR_POOL: /kettle|tray/i,
  STAFF_UNIFORMS: /towel|cook man|thumbs up/i,
  PACKAGING_DISPOSABLES: /^foil\s+\d+|^clear PET cups filled/i,
  COMMERCIAL_KITCHEN: /^cutlery\b|hospital egypt/i,
};
const failures = {};
const approved = [];
const hashes = new Set();
const seenFiles = new Set();
const rejectedPath = path.join(root, 'data/rejected-supplier-product-images.json');
const rejectedIds = new Set(JSON.parse(await readFile(rejectedPath, 'utf8').catch(() => '[]')));
function reject(reason) { failures[reason] = (failures[reason] ?? 0) + 1; }
function imageHeader(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
for (const item of source.items) {
  const title = String(item.productTitle ?? '').trim();
  const categoryCode = categoryCodes[item.category];
  if (!categoryCode || title.length < 4 || invalidTitle.test(title) || nonHospitalityTitle.test(title) || mismatch[item.category]?.test(title)) { reject('title_or_category'); continue; }
  if (typeof item.productImage !== 'string' || !/^\/suppliers\/products\/[a-z0-9-]+\.webp$/i.test(item.productImage)) { reject('path'); continue; }
  const file = path.join(root, 'public', item.productImage.slice(1));
  try {
    const info = await stat(file);
    if (info.size <= 8192) { reject('small_file'); continue; }
    const bytes = await readFile(file);
    if (!imageHeader(bytes)) { reject('header'); continue; }
    const metadata = await sharp(bytes).metadata();
    const ratio = metadata.width / metadata.height;
    if (metadata.width < 300 || ratio > 3 || ratio < 0.35) { reject('dimensions'); continue; }
    const hash = createHash('md5').update(bytes).digest('hex');
    if (rejectedIds.has(hash)) { reject('manually_rejected'); continue; }
    if (hashes.has(hash)) { reject('duplicate_hash'); continue; }
    hashes.add(hash);
    seenFiles.add(file);
    approved.push({
      id: hash, supplierId: path.basename(file, '.webp').split('-').slice(0, -1).join('-'),
      supplierName: item.supplierName, supplierLogo: item.supplierLogo,
      city: null, website: item.website, categoryCode,
      sourceCategory: item.category, productTitle: title, imageUrl: item.productImage,
    });
  } catch { reject('missing_or_corrupt'); }
}
await writeFile(output, `${JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), source: 'data/real-supplier-catalog.json', suppliersScanned: source.supplierUrlsChecked, items: approved }, null, 2)}\n`);
console.log(JSON.stringify({ suppliersScanned: source.supplierUrlsChecked, sourceEntries: source.items.length, rejectedEntries: source.items.length - approved.length, rejectionReasons: failures, verifiedPhotos: approved.length, duplicateHashes: failures.duplicate_hash ?? 0, distinctFiles: seenFiles.size }, null, 2));
