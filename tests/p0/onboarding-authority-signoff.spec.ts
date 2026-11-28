import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  receiptCreate: vi.fn(),
  progressUpsert: vi.fn(),
  audit: vi.fn(),
  tx: vi.fn(),
}));
vi.mock('@/lib/v2-auth', () => ({ getOnboardingActor: m.actor }));
vi.mock('@/lib/audit/tamper-proof', () => ({ appendAuditEntry: m.audit }));
vi.mock('@/lib/prisma', () => ({ prisma: { $transaction: m.tx } }));

import { POST } from '@/app/api/v2/onboarding/authority-signoff/route';

function req(body: unknown) {
  return new Request('https://x/api/v2/onboarding/authority-signoff', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body) });
}

describe('onboarding authority sign-off', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id:'u1', tenantId:'t1', platformRole:'HOTEL', email:'hotel@test.com', status:'PENDING_VERIFICATION' });
    m.receiptCreate.mockResolvedValue({ id:'r1', receiptHash:'abc123' });
    m.progressUpsert.mockResolvedValue({ id:'p1', overallStatus:'ACTIVE_ELIGIBLE' });
    m.audit.mockResolvedValue({});
    m.tx.mockImplementation(async (fn: any) => fn({ authorityReceipt: { create: m.receiptCreate }, onboardingProgress: { upsert: m.progressUpsert } }));
  });

  it('requires signer name and acceptance', async () => {
    const res = await POST(req({ signerName: '', accepted: true }));
    expect(res.status).toBe(400);
  });

  it('creates receipt and sets ACTIVE_ELIGIBLE', async () => {
    const res = await POST(req({ signerName: 'Moataz', signerTitle:'Owner', accepted: true }));
    expect(res.status).toBe(201);
    expect(m.receiptCreate).toHaveBeenCalled();
    expect(m.progressUpsert).toHaveBeenCalledWith(expect.objectContaining({ update: expect.objectContaining({ overallStatus: 'ACTIVE_ELIGIBLE', eligibilityStatus: 'ACTIVE_ELIGIBLE' }) }));
    expect(m.audit).toHaveBeenCalled();
  });
});
