import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';

const Body = z.object({ id: z.string().regex(/^[a-f0-9]{32}$/) });
const root = process.cwd();
const catalogPath = path.join(root, 'data/verified-supplier-products.json');
const rejectedPath = path.join(root, 'data/rejected-supplier-product-images.json');

async function writeJson(file: string, value: unknown) {
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`);
  await rename(temporary, file);
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (process.env.NODE_ENV !== 'development' || url.hostname !== 'localhost' || url.port !== '3000' || request.headers.get('origin') !== 'http://localhost:3000') {
    return NextResponse.json({ error: 'Local development only' }, { status: 403 });
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });

  try {
    const catalog = JSON.parse(await readFile(catalogPath, 'utf8')) as { items: { id: string }[]; [key: string]: unknown };
    const remaining = catalog.items.filter((item) => item.id !== parsed.data.id);
    if (remaining.length === catalog.items.length) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    const rejected = new Set<string>(JSON.parse(await readFile(rejectedPath, 'utf8').catch(() => '[]')));
    rejected.add(parsed.data.id);
    await writeJson(rejectedPath, [...rejected]);
    await writeJson(catalogPath, { ...catalog, items: remaining });
    return NextResponse.json({ removed: parsed.data.id, remaining: remaining.length });
  } catch {
    return NextResponse.json({ error: 'Could not update local catalog' }, { status: 500 });
  }
}
