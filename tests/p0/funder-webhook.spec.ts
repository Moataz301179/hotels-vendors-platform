import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'crypto';

const m = vi.hoisted(() => ({ updateMany: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { financingRequest: { updateMany: m.updateMany } } }));

import { POST } from '@/app/api/webhooks/funders/[funderId]/route';

describe('funder webhook', () => {
  beforeEach(() => { vi.resetAllMocks(); process.env.FUNDER_SANDBOX_WEBHOOK_SECRET = 'secret'; process.env.FUNDER_SANDBOX_ENABLED='true'; m.updateMany.mockResolvedValue({ count: 1 }); });
  it('rejects invalid signature', async () => {
    const req = new Request('https://x/api/webhooks/funders/sandbox-funder', { method:'POST', body: JSON.stringify({ status:'APPROVED' }), headers:{'x-funder-signature':'bad'} });
    const res = await POST(req, { params: Promise.resolve({ funderId:'sandbox-funder' }) });
    expect(res.status).toBe(401);
  });
  it('accepts valid signature and updates matching request', async () => {
    const raw = JSON.stringify({ externalRef:'ext1', status:'APPROVED', tenantId:'t1' });
    const sig = createHmac('sha256','secret').update(raw).digest('hex');
    const req = new Request('https://x/api/webhooks/funders/sandbox-funder', { method:'POST', body: raw, headers:{'x-funder-signature':sig} });
    const res = await POST(req, { params: Promise.resolve({ funderId:'sandbox-funder' }) });
    expect(res.status).toBe(200);
    expect(m.updateMany).toHaveBeenCalled();
  });
});
