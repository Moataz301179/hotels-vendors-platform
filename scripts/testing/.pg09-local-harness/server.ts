/**
 * LOCAL-ONLY PG-09 browser verification harness.
 * Renders the real PayablesClient against real Next.js API route handlers and a
 * real local Postgres DB using the existing local-only actor seam in lib/v2-auth.ts.
 * Not production code; removed after evidence capture.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const PORT = Number(process.argv[2] ?? 3199);
const ACTOR_ID = process.argv[3];
if (!ACTOR_ID) throw new Error('actor id required');

process.env.NODE_ENV = 'development';
process.env.DATABASE_URL = 'postgresql://postgres@127.0.0.1:55432/hv_credit_sandbox';
process.env.HV_CREDIT_SANDBOX_DATABASE = 'hv_credit_sandbox';
process.env.HV_CREDIT_SANDBOX_ACTOR_ID = ACTOR_ID;

async function main() {
  const listRoute = await import('@/app/api/v2/payables/route');
  const detailRoute = await import('@/app/api/v2/payables/[payableId]/route');

  const handleApi = async (req: http.IncomingMessage, res: http.ServerResponse, url: URL) => {
    const method = (req.method ?? 'GET').toUpperCase();
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const body = Buffer.concat(chunks).toString('utf8');
    const request = new Request(url.toString(), {
      method,
      headers: { 'content-type': 'application/json', ...(req.headers['content-type'] ? { 'content-type': String(req.headers['content-type']) } : {}) },
      body: ['POST', 'PATCH', 'PUT'].includes(method) ? body : undefined,
    });
    const parts = url.pathname.split('/').filter(Boolean);
    let response: Response;
    if (parts.length === 3 && parts[0] === 'api' && parts[1] === 'v2' && parts[2] === 'payables') {
      response = method === 'GET' ? await listRoute.GET(request) : method === 'POST' ? await listRoute.POST(request) : new Response('Method not allowed', { status: 405 });
    } else if (parts.length === 4 && parts[0] === 'api' && parts[1] === 'v2' && parts[2] === 'payables') {
      const ctx = { params: Promise.resolve({ payableId: decodeURIComponent(parts[3]) }) };
      response = method === 'GET' ? await detailRoute.GET(request, ctx) : method === 'PATCH' ? await detailRoute.PATCH(request, ctx) : new Response('Method not allowed', { status: 405 });
    } else {
      res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'NOT_FOUND' })); return;
    }
    const text = await response.text();
    res.writeHead(response.status, { 'content-type': response.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' });
    res.end(text);
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
    if (url.pathname.startsWith('/api/')) return void handleApi(req, res, url).catch((e) => {
      console.error('[harness api]', e);
      res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'HARNESS_ERROR' }));
    });
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    const file = path.resolve(DIST, rel);
    if (!file.startsWith(DIST) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    const ext = path.extname(file);
    const ct = ext === '.html' ? 'text/html; charset=utf-8' : ext === '.js' ? 'text/javascript; charset=utf-8' : ext === '.css' ? 'text/css; charset=utf-8' : 'application/octet-stream';
    res.writeHead(200, { 'content-type': ct });
    fs.createReadStream(file).pipe(res);
  });

  server.listen(PORT, '127.0.0.1', () => console.log(`PG09_HARNESS_READY port=${PORT} actor=${ACTOR_ID}`));
}

main().catch((e) => { console.error(e); process.exit(1); });
