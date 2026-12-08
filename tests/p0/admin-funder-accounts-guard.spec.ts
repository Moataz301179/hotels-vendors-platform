import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  userFindMany: vi.fn(),
  userFindUnique: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findMany: m.userFindMany, findUnique: m.userFindUnique },
    $transaction: m.transaction,
  },
}));

import { GET, POST } from '@/app/api/v2/admin/funder-accounts/route';

const create = (body: unknown) => new Request('https://hotelsvendors.test/api/v2/admin/funder-accounts', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

describe('admin funder accounts route', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.userFindMany.mockResolvedValue([]);
  });

  it('refuses an unauthenticated call', async () => {
    m.actor.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'ADMIN_REQUIRED' });
    expect(m.userFindMany).not.toHaveBeenCalled();
  });

  it('refuses a non-admin', async () => {
    m.actor.mockResolvedValue({ id: 'hotel-user', tenantId: 'hotel-tenant', platformRole: 'HOTEL' });
    const response = await GET();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'ADMIN_REQUIRED' });
    expect(m.userFindMany).not.toHaveBeenCalled();
  });

  it('admits an admin and lists the funder accounts', async () => {
    m.actor.mockResolvedValue({ id: 'admin-user', tenantId: 'admin-tenant', platformRole: 'ADMIN' });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(m.userFindMany).toHaveBeenCalledTimes(1);
  });

  it('refuses a non-admin create without reading or writing the database', async () => {
    m.actor.mockResolvedValue({ id: 'supplier-user', tenantId: 'supplier-tenant', platformRole: 'SUPPLIER' });
    const response = await POST(create({ email: 'funder@example.test', name: 'Funder Person' }));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'ADMIN_REQUIRED' });
    expect(m.userFindUnique).not.toHaveBeenCalled();
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it('refuses an unauthenticated create without reading or writing the database', async () => {
    m.actor.mockResolvedValue(null);
    const response = await POST(create({ email: 'funder@example.test', name: 'Funder Person' }));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'ADMIN_REQUIRED' });
    expect(m.userFindUnique).not.toHaveBeenCalled();
    expect(m.transaction).not.toHaveBeenCalled();
  });
});
