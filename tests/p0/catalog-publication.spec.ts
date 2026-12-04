import { describe, it, expect } from 'vitest';
import { transformToMarketplaceProduct, transformManyToMarketplace } from '../../lib/marketplace/category-mapper';

describe('catalog publication masking', () => {
  it('masks commercial/supplier fields for public discovery', () => {
    const p = transformToMarketplaceProduct({
      id:'p1', name:'Item', nameAr:null, sku:'S1', imageUrl:'https://x/y.jpg', images:null, unit:'kg', unitPrice:10, minOrderQty:1, leadTimeDays:null, stockQuantity:50, status:'ACTIVE', isPublicReady:true, tenantId:'t1',
      category:{id:'c',name:'Food',nameAr:null,slug:'food'},
      supplier:{id:'s',name:'Supp',tier:'GOLD',rating:4.5,reviewCount:10,city:'Cairo'},
    } as unknown as Parameters<typeof transformToMarketplaceProduct>[0], { publicDiscovery: true });
    expect(p.unitPrice).toBeNull();
    expect(p.stockQuantity).toBeNull();
    expect(p.supplierName).toBe('Verified Supplier');
    expect(p.supplierId == null || p.supplierId === '').toBe(true);
    expect(p.requiresAuthForCommercial).toBe(true);
  });

  it('keeps commercial fields for authenticated tier', () => {
    const [p] = transformManyToMarketplace([{
      id:'p1', name:'Item', nameAr:null, sku:'S1', imageUrl:null, images:null, unit:'kg', unitPrice:10, minOrderQty:1, leadTimeDays:null, stockQuantity:50, status:'ACTIVE', tenantId:'t1',
      category:{id:'c',name:'Food',nameAr:null,slug:'food'},
      supplier:{id:'s',name:'Supp',tier:'GOLD',rating:4.5,reviewCount:10,city:'Cairo'},
    } as unknown as Parameters<typeof transformToMarketplaceProduct>[0]], { publicDiscovery: false });
    expect(p.unitPrice).toBe(10);
    expect(p.requiresAuthForCommercial).toBe(false);
  });
});
