import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  actor: vi.fn(), transaction: vi.fn(), audit: vi.fn(),
  hotelFind: vi.fn(), hotelCreate: vi.fn(), tenantUpdate: vi.fn(), userUpdate: vi.fn(),
  policyCreate: vi.fn(), authorityCreate: vi.fn(), progressUpsert: vi.fn(), raw: vi.fn(),
}));

vi.mock('@/lib/v2-auth', () => ({ getOnboardingActor: m.actor }));
vi.mock('@/lib/audit/tamper-proof', () => ({ appendAuditEntry: m.audit }));
vi.mock('@/lib/prisma', () => ({ prisma: { hotel: { findFirst: m.hotelFind }, $transaction: m.transaction } }));

import { POST as onboard } from '@/app/api/v2/onboarding/route';
import { HOTEL_OWNER_PERMISSIONS, ensureHotelOwnerRole } from '@/lib/auth/hotel-owner-role';

type Role = { id: string; tenantId: string; name: string };
type Permission = { id: string; code: string };
type User = { id: string; tenantId: string; roleId: string | null; role?: string | null; deletedAt?: Date | null };

function fakeTx(seed: { roles?: Role[]; permissions?: Permission[]; users: User[] }) {
  const roles = [...(seed.roles ?? [])];
  const permissions = [...(seed.permissions ?? [])];
  const rolePermissions: { roleId: string; permissionId: string }[] = [];
  const users = seed.users.map((user) => ({ ...user }));
  let next = 0;
  const id = (prefix: string) => `${prefix}-${++next}`;
  const tx = {
    role: {
      upsert: async ({ where, create }: { where: { tenantId_name: { tenantId: string; name: string } }; create: { tenantId: string; name: string } }) => {
        const found = roles.find((role) => role.tenantId === where.tenantId_name.tenantId && role.name === where.tenantId_name.name);
        if (found) return { id: found.id };
        const created = { id: id('role'), tenantId: create.tenantId, name: create.name };
        roles.push(created);
        return { id: created.id };
      },
    },
    permission: {
      upsert: async ({ where, create }: { where: { code: string }; create: { code: string } }) => {
        const found = permissions.find((permission) => permission.code === where.code);
        if (found) return { id: found.id };
        const created = { id: id('perm'), code: create.code };
        permissions.push(created);
        return { id: created.id };
      },
    },
    rolePermission: {
      upsert: async ({ where }: { where: { roleId_permissionId: { roleId: string; permissionId: string } } }) => {
        const { roleId, permissionId } = where.roleId_permissionId;
        if (!rolePermissions.some((link) => link.roleId === roleId && link.permissionId === permissionId)) rolePermissions.push({ roleId, permissionId });
        return { id: id('link') };
      },
    },
    user: {
      findFirst: async ({ where }: { where: any }) => {
        // The module asks two different questions: who is this user, and who else already owns the
        // tenant. The second one excludes the caller by id and matches an owner on roleId or role,
        // so the fake has to read those the way the database would.
        const found = users.find((user) => {
          if (typeof where.id === "string" && user.id !== where.id) return false;
          if (where.id && typeof where.id === "object" && where.id.not && user.id === where.id.not) return false;
          if (where.tenantId && user.tenantId !== where.tenantId) return false;
          if (where.roleId && user.roleId !== where.roleId) return false;
          if (where.role && user.role !== where.role) return false;
          if (Array.isArray(where.OR)) {
            return where.OR.some((c: any) => (c.roleId && user.roleId === c.roleId) || (c.role && user.role === c.role));
          }
          return true;
        });
        return found ? { id: found.id, role: found.role, roleId: found.roleId } : null;
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<User> }) => {
        const found = users.find((user) => user.id === where.id);
        if (!found) throw new Error('user missing');
        Object.assign(found, data);
        return found;
      },
    },
  };
  return { tx, roles, permissions, rolePermissions, users };
}

describe('hotel owner role is granted once, at creation', () => {
  beforeEach(() => { vi.resetAllMocks(); });

  it('creates the owner role with order:create and assigns the first user', async () => {
    const { tx, users, rolePermissions } = fakeTx({ users: [{ id: 'user-1', tenantId: 'tenant-1', roleId: null }] });
    const result = await ensureHotelOwnerRole(tx, { tenantId: 'tenant-1', userId: 'user-1' });
    expect(result.assigned).toBe(true);
    expect(users[0].roleId).toBe(result.roleId);
    expect(users[0].role).toBe('OWNER');
    expect(rolePermissions).toHaveLength(HOTEL_OWNER_PERMISSIONS.length);
    expect(HOTEL_OWNER_PERMISSIONS).toContain('order:create');
  });

  it('is idempotent when called twice for the same user', async () => {
    const { tx, roles, rolePermissions, users } = fakeTx({ users: [{ id: 'user-1', tenantId: 'tenant-1', roleId: null }] });
    const first = await ensureHotelOwnerRole(tx, { tenantId: 'tenant-1', userId: 'user-1' });
    const second = await ensureHotelOwnerRole(tx, { tenantId: 'tenant-1', userId: 'user-1' });
    expect(second).toEqual({ roleId: first.roleId, assigned: true });
    expect(roles).toHaveLength(1);
    expect(rolePermissions).toHaveLength(HOTEL_OWNER_PERMISSIONS.length);
    expect(users[0].roleId).toBe(first.roleId);
  });

  it('never promotes a later user over an existing owner', async () => {
    const { tx, users } = fakeTx({
      roles: [{ id: 'role-owner', tenantId: 'tenant-1', name: 'HOTEL_OWNER' }],
      users: [
        { id: 'user-1', tenantId: 'tenant-1', roleId: 'role-owner' },
        { id: 'user-2', tenantId: 'tenant-1', roleId: 'role-clerk' },
      ],
    });
    const result = await ensureHotelOwnerRole(tx, { tenantId: 'tenant-1', userId: 'user-2' });
    expect(result.assigned).toBe(false);
    expect(users[1].roleId).toBe('role-clerk');
  });

  it('does not reach into another tenant', async () => {
    const { tx, users } = fakeTx({ users: [{ id: 'user-9', tenantId: 'tenant-2', roleId: null }] });
    const result = await ensureHotelOwnerRole(tx, { tenantId: 'tenant-1', userId: 'user-9' });
    expect(result.assigned).toBe(false);
    expect(users[0].roleId).toBeNull();
  });

  it('gives the onboarding submitter the owner role with order:create', async () => {
    m.actor.mockResolvedValue({ id: 'user-1', email: 'owner@example.test', tenantId: 'tenant-1', platformRole: 'HOTEL', status: 'PENDING_VERIFICATION' });
    const { tx, users } = fakeTx({ users: [{ id: 'user-1', tenantId: 'tenant-1', roleId: null }] });
    m.hotelFind.mockResolvedValue(null);
    m.audit.mockResolvedValue('audit');
    m.hotelCreate.mockResolvedValue({ id: 'hotel-1' });
    m.policyCreate.mockResolvedValue({ id: 'policy-1' });
    m.authorityCreate.mockResolvedValue({ id: 'authority-1' });
    m.progressUpsert.mockResolvedValue({ id: 'progress-1' });
    const txWithHotel = {
      ...tx,
      $executeRaw: m.raw,
      hotel: { findFirst: m.hotelFind, create: m.hotelCreate },
      property: { create: async () => ({ id: 'property-1' }) },
      tenant: { update: m.tenantUpdate },
      procurementApprovalPolicy: { create: m.policyCreate },
      authorityRule: { create: m.authorityCreate },
      onboardingProgress: { upsert: m.progressUpsert },
    };
    m.transaction.mockImplementation((callback: (client: unknown) => unknown) => callback(txWithHotel));
    const response = await onboard(new Request('https://x/api/v2/onboarding', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'New Hotel', taxId: '100-200', city: 'Cairo', governorate: 'Cairo' }),
    }));
    expect(response.status).toBe(201);
    expect(users[0].role).toBe('OWNER');
    expect(users[0].roleId).toBeTruthy();
  });
});
