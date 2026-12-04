import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import Papa from 'papaparse';
import { PrismaClient } from '@prisma/client';

const required = ['supplier_key', 'supplier_label', 'product_key', 'name', 'category_code', 'subcategory_code', 'unit', 'description', 'specifications', 'image_url', 'image_rights_status', 'source_url'];
const allowedCategories = new Set(['F_AND_B', 'HOUSEKEEPING', 'GUEST_SUPPLIES']);
const prisma = new PrismaClient();
const clean = (v: unknown) => String(v ?? '').trim();
const stable = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 24);

type Row = Record<string, string>;

function parse(path: string, csv: string) {
  const result = Papa.parse<Row>(csv, { header: true, skipEmptyLines: true, transformHeader: h => h.trim() });
  const headers = result.meta.fields ?? [];
  const missing = required.filter(h => !headers.includes(h));
  const errors: Array<{ row: number; field?: string; message: string }> = missing.map(field => ({ row: 1, field, message: 'required column missing' }));
  const seen = new Set<string>();
  const rows = result.data.map((row, index) => {
    const line = index + 2;
    const key = `${clean(row.supplier_key).toLowerCase()}\0${clean(row.product_key).toLowerCase()}`;
    const rowErrors: string[] = [];
    if (!clean(row.supplier_key)) rowErrors.push('supplier_key is required');
    if (!clean(row.supplier_label).toLowerCase().includes('sample')) rowErrors.push('supplier_label must explicitly identify a sample/researched preview');
    if (!clean(row.product_key)) rowErrors.push('product_key is required');
    if (!clean(row.name)) rowErrors.push('name is required');
    if (!allowedCategories.has(clean(row.category_code).toUpperCase())) rowErrors.push('category_code must be F_AND_B, HOUSEKEEPING, or GUEST_SUPPLIES');
    if (!clean(row.subcategory_code)) rowErrors.push('subcategory_code is required');
    if (!clean(row.unit)) rowErrors.push('unit is required');
    if (!clean(row.description)) rowErrors.push('description is required');
    if (!clean(row.specifications) || (() => { try { return typeof JSON.parse(row.specifications) !== 'object'; } catch { return true; } })()) rowErrors.push('specifications must be a JSON object');
    if (clean(row.image_url) && !/^https:\/\//i.test(clean(row.image_url))) rowErrors.push('image_url must be HTTPS or empty');
    if (clean(row.image_rights_status) !== 'NOT_PROVIDED' && clean(row.image_rights_status) !== 'CLEARED') rowErrors.push('image_rights_status must be NOT_PROVIDED or CLEARED');
    if (!/^https:\/\//i.test(clean(row.source_url))) rowErrors.push('source_url must be HTTPS');
    if (seen.has(key)) rowErrors.push('duplicate supplier_key + product_key in this file');
    seen.add(key);
    return { line, row, errors: rowErrors, id: `preview_${stable(key)}`, normalizedKey: stable(`${clean(row.name).toLowerCase()}\0${clean(row.category_code).toUpperCase()}\0${clean(row.subcategory_code).toUpperCase()}`) };
  });
  return { source: path, total: rows.length, accepted: rows.filter(r => !r.errors.length).length, rejected: rows.filter(r => r.errors.length).length, errors: [...errors, ...rows.flatMap(r => r.errors.map(message => ({ row: r.line, message })))], rows };
}

async function main() {
  const input = process.argv[2];
  if (!input) throw new Error('Usage: npx tsx scripts/catalog/import-preview-csv.ts path/to/file.csv [--write] [--report path.json]');
  const reportPath = process.argv.includes('--report') ? process.argv[process.argv.indexOf('--report') + 1] : `${input}.report.json`;
  const report = parse(input, await readFile(input, 'utf8'));
  await writeFile(reportPath, JSON.stringify({ generatedAt: new Date().toISOString(), mode: process.argv.includes('--write') ? 'staging-write' : 'validate-only', ...report }, null, 2));
  if (process.argv.includes('--write') && report.rejected === 0) {
    const checksum = createHash('sha256').update(await readFile(input)).digest('hex');
    const batchId = `preview_batch_${checksum.slice(0, 24)}`;
    await prisma.$transaction(async tx => {
      await tx.catalogImportBatch.upsert({ where: { id: batchId }, update: { rowCount: report.total, acceptedCount: report.accepted, rejectedCount: report.rejected }, create: { id: batchId, sourceName: input.split('/').pop() ?? input, attributionSource: 'RESEARCHED_PREVIEW_ONLY', accessPolicy: 'NOT_SUPPLIER_CONFIRMED', sourceChecksum: checksum, status: 'COMPLETED', rowCount: report.total, acceptedCount: report.accepted, rejectedCount: report.rejected } });
      for (const item of report.rows) await tx.catalogStagingItem.upsert({ where: { id: item.id }, update: { itemName: item.row.name, technicalSpecs: JSON.parse(item.row.specifications), imageUrls: item.row.image_url ? [item.row.image_url] : [], imageRightsStatus: item.row.image_rights_status, attributionSource: item.row.source_url, sourceRecordKey: item.row.product_key, updatedAt: new Date() }, create: { id: item.id, importBatchId: batchId, categoryId: item.row.category_code, itemName: item.row.name, normalizedKey: item.normalizedKey, technicalSpecs: JSON.parse(item.row.specifications), imageUrls: item.row.image_url ? [item.row.image_url] : [], imageRightsStatus: item.row.image_rights_status, defaultMoq: 1, egsCode: `HV-${item.id.slice(-12).toUpperCase()}`, taxCodeScheme: 'HV_INTERNAL', attributionSource: item.row.source_url, sourceRecordKey: item.row.product_key, sourceObservedAt: new Date(), status: 'STAGED' } });
    });
  }
  console.log(JSON.stringify({ total: report.total, accepted: report.accepted, rejected: report.rejected, reportPath, wroteStaging: process.argv.includes('--write') && report.rejected === 0 }, null, 2));
  await prisma.$disconnect();
  if (report.rejected) process.exitCode = 2;
}

if (process.argv[1]?.endsWith('import-preview-csv.ts')) void main();
