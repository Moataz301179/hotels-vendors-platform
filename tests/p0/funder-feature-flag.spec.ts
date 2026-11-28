import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  permission: vi.fn(),
  create: vi.fn(),
}));
vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/auth/rbac', () => ({ requirePermission: m.permission, PermissionDeniedError: class extends Error {} }));
vi.mock('@/lib/prisma', () => ({ prisma: { funderOnboardingSession: { create: m.create } } }));

import { POST } from '@/app/api/v2/funders/onboarding/sessions/route';

describe('funder feature flag', () => {
  beforeEach(() => { vi.resetAllMocks(); process.env.EMBEDDED_FUNDER_FEATURE = 'false'; });
  it('blocks onboarding session creation when embedded funder feature is off', async () => {
    const res = await POST(new Request('https://x/api/v2/funders/onboarding/sessions', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ funderId: 'sandbox-funder' }) }));
    expect(res.status).toBe(403);
    expect(m.actor).not.toHaveBeenCalled();
  });
});
