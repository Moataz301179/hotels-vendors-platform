import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ actor: vi.fn(), product: vi.fn(), resolved: vi.fn() }));
vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/prisma', () => ({ prisma: { product: { findFirst: m.product } } }));
vi.mock('@/lib/catalog/resolved-product-evidence', () => ({ hasResolvedProductEvidence: m.resolved }));

import { GET } from '@/app/api/v2/catalog/products/[productId]/images/[imageIndex]/route';

describe('buyer catalogue media access', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: 'admin-1', tenantId: 'platform', platformRole: 'ADMIN' });
  });

  it('does not allow administrators to retrieve buyer catalogue media', async () => {
    const response = await GET(new Request('https://hotelsvendors.test/api/v2/catalog/products/product-1/images/0'), { params: Promise.resolve({ productId: 'product-1', imageIndex: '0' }) });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'BUYER_CATALOG_ACCESS_REQUIRED' });
    expect(m.product).not.toHaveBeenCalled();
  });

  it('serves the same approved image to a hotel marketplace user without a department assignment', async () => {
    m.actor.mockResolvedValue({ id: 'hotel-1', tenantId: 'hotel-tenant', platformRole: 'HOTEL', departmentId: null });
    m.product.mockResolvedValue({ id: 'product-1', name: 'Bath towel', images: JSON.stringify(['https://supplier.example/media/towels.jpg']), sourceKey: 'https://supplier.example/products/towels', supplier: { name: 'Acme Hospitality Supplies', website: 'https://supplier.example' } });
    m.resolved.mockResolvedValue(true);
    const fetchImage = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } }));
    vi.stubGlobal('fetch', fetchImage);

    const response = await GET(new Request('https://hotelsvendors.test/api/v2/catalog/products/product-1/images/0'), { params: Promise.resolve({ productId: 'product-1', imageIndex: '0' }) });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(m.resolved).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('does not proxy a product without resolved source evidence', async () => {
    m.actor.mockResolvedValue({ id: 'hotel-1', platformRole: 'HOTEL', departmentId: null });
    m.product.mockResolvedValue({ id: 'product-1', name: 'Bath towel', images: JSON.stringify(['https://supplier.example/media/towels.jpg']), sourceKey: 'https://supplier.example/products/towels', supplier: { name: 'Acme Hospitality Supplies', website: 'https://supplier.example' } });
    m.resolved.mockResolvedValue(false);
    const fetchImage = vi.fn();
    vi.stubGlobal('fetch', fetchImage);

    const response = await GET(new Request('https://hotelsvendors.test/api/v2/catalog/products/product-1/images/0'), { params: Promise.resolve({ productId: 'product-1', imageIndex: '0' }) });
    expect(response.status).toBe(404);
    expect(fetchImage).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
