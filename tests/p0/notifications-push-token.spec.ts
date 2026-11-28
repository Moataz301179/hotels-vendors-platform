import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ actor: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() }));
vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/prisma', () => ({ prisma: { pushToken: { upsert: m.upsert, deleteMany: m.deleteMany } } }));
import { POST, DELETE } from '@/app/api/v2/notifications/push-token/route';

describe('notifications push token', () => {
  beforeEach(() => { vi.resetAllMocks(); m.actor.mockResolvedValue({ id:'u1', tenantId:'t1' }); m.upsert.mockResolvedValue({}); m.deleteMany.mockResolvedValue({ count:1 }); });
  it('registers token', async () => {
    const res = await POST(new Request('https://x', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ token:'tok', platform:'web' }) }));
    expect(res.status).toBe(200);
    expect(m.upsert).toHaveBeenCalled();
  });
  it('requires platform for delete', async () => {
    const res = await DELETE(new Request('https://x/api/v2/notifications/push-token'));
    expect(res.status).toBe(400);
  });
});
