import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { PermissionDeniedError, requirePermission } from '@/lib/auth/rbac';
import { publicMarketplaceDirectoryProfileWhere } from '@/lib/directory/public-marketplace';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';

const item = z.object({ catalogReferenceId: z.string().trim().min(1).max(160), quantity: z.number().int().positive().max(1_000_000), idempotencyKey: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$/).optional() });
const payload = z.object({ items: z.array(item).max(200) });

async function hotelActor() {
  const actor = await getActor();
  if (!actor) return { response: NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 }) } as const;
  if (actor.platformRole !== 'HOTEL') return { response: NextResponse.json({ error: 'HOTEL_ROLE_REQUIRED' }, { status: 403 }) } as const;
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, 'order:create');
  } catch (error) {
    if (error instanceof PermissionDeniedError) return { response: NextResponse.json({ error: 'REQUIREMENT_CART_PERMISSION_REQUIRED' }, { status: 403 }) } as const;
    throw error;
  }
  return { actor } as const;
}

async function cartProjection(tenantId: string, userId: string) {
  const cart = await prisma.requirementCart.findUnique({
    where: { tenantId_userId: { tenantId, userId } },
    include: { items: { orderBy: { createdAt: 'asc' } } },
  });
  if (!cart) return { cartId: null, items: [] };
  const references = await prisma.directoryProfile.findMany({
    where: { ...publicMarketplaceDirectoryProfileWhere, id: { in: cart.items.map((entry) => entry.catalogReferenceId) } },
    select: { id: true, name: true, category: true, subcategory: true, unitOfMeasure: true, purchaseUnit: true },
  });
  const byId = new Map(references.map((reference) => [reference.id, reference]));
  return { cartId: cart.id, items: cart.items.flatMap((entry) => {
    const reference = byId.get(entry.catalogReferenceId);
    return reference ? [{ catalogReferenceId: entry.catalogReferenceId, quantity: entry.quantity, idempotencyKey: entry.idempotencyKey ?? undefined, reference }] : [];
  }) };
}

export async function GET() {
  const auth = await hotelActor();
  if ('response' in auth) return auth.response;
  return NextResponse.json(await cartProjection(auth.actor.tenantId, auth.actor.id));
}

/** Replace the caller's cart atomically. The server revalidates every public reference. */
export async function PUT(request: Request) {
  const auth = await hotelActor();
  if ('response' in auth) return auth.response;
  const parsed = payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'VALID_REQUIREMENT_CART_ITEMS_REQUIRED' }, { status: 400 });
  const quantities = new Map<string, number>();
  const idempotencyKeys = new Map<string, string | undefined>();
  for (const entry of parsed.data.items) { quantities.set(entry.catalogReferenceId, (quantities.get(entry.catalogReferenceId) ?? 0) + entry.quantity); if (entry.idempotencyKey) idempotencyKeys.set(entry.catalogReferenceId, entry.idempotencyKey); }
  if ([...quantities.values()].some((quantity) => quantity > 1_000_000)) return NextResponse.json({ error: 'REQUIREMENT_CART_QUANTITY_LIMIT' }, { status: 400 });
  const referenceIds = [...quantities.keys()];
  const references = referenceIds.length ? await prisma.directoryProfile.findMany({
    where: { ...publicMarketplaceDirectoryProfileWhere, id: { in: referenceIds } }, select: { id: true },
  }) : [];
  if (references.length !== referenceIds.length) return NextResponse.json({ error: 'REVIEWED_CATALOG_REFERENCE_REQUIRED' }, { status: 409 });
  const cart = await prisma.$transaction(async (tx) => {
    const record = await tx.requirementCart.upsert({
      where: { tenantId_userId: { tenantId: auth.actor.tenantId, userId: auth.actor.id } },
      update: {}, create: { tenantId: auth.actor.tenantId, userId: auth.actor.id }, select: { id: true },
    });
    await tx.requirementCartItem.deleteMany({ where: { cartId: record.id } });
    if (referenceIds.length) await tx.requirementCartItem.createMany({ data: referenceIds.map((catalogReferenceId) => ({ cartId: record.id, catalogReferenceId, quantity: quantities.get(catalogReferenceId)!, idempotencyKey: idempotencyKeys.get(catalogReferenceId) })) });
    await appendAuditEntry({ entityName: 'REQUIREMENT_CART', entityId: record.id, actionType: 'UPDATED', tenantId: auth.actor.tenantId, actorId: auth.actor.id, actorRole: auth.actor.platformRole, changes: { itemCount: referenceIds.length } }, tx);
    return record;
  });
  return NextResponse.json({ ...(await cartProjection(auth.actor.tenantId, auth.actor.id)), cartId: cart.id });
}

export async function DELETE() {
  const auth = await hotelActor();
  if ('response' in auth) return auth.response;
  await prisma.requirementCart.deleteMany({ where: { tenantId: auth.actor.tenantId, userId: auth.actor.id } });
  return NextResponse.json({ cartId: null, items: [] });
}
