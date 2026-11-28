import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ actor: vi.fn(), permission: vi.fn(), create: vi.fn(), findMany: vi.fn() }));
vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/auth/rbac', () => ({ requirePermission: m.permission, PermissionDeniedError: class extends Error {} }));
vi.mock('@/lib/prisma', () => ({ prisma: { procurementRequisition: { create: m.create, findMany: m.findMany } } }));
import { POST } from '@/app/api/v2/hovin/requisitions/route';

describe('hovin requisitions', () => {
  beforeEach(() => { vi.resetAllMocks(); m.actor.mockResolvedValue({ id:'u1', tenantId:'t1', platformRole:'HOTEL' }); m.permission.mockResolvedValue(undefined); m.create.mockResolvedValue({ id:'r1' }); });
  it('creates requisition for authorized actor', async () => {
    const res = await POST(new Request('https://x', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ department:'Kitchen', costCenter:'CC-1', items:[{ name:'Rice', qty:2 }] }) }));
    expect(res.status).toBe(201);
    expect(m.create).toHaveBeenCalled();
  });
});
