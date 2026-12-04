import { beforeEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({actor:vi.fn(),supplier:vi.fn(),findStock:vi.fn(),createStock:vi.fn(),updateStock:vi.fn(),audit:vi.fn()}));
vi.mock('@/lib/v2-auth',()=>({getActor:m.actor}));
vi.mock('@/lib/prisma',()=>({prisma:{supplier:{findFirst:m.supplier},supplierStock:{findFirst:m.findStock,create:m.createStock,update:m.updateStock}}}));
vi.mock('@/lib/audit/tamper-proof',()=>({appendAuditEntry:m.audit}));
import { POST } from '@/app/api/v2/supplier/stock/route';

const row={sku:'SAMPLE-TOWEL',supplierSku:'SAMPLE-TOWEL',barcode:'123456',quantity:5,unitOfMeasure:'unit',location:'main store',creditPrice:10,cashPrice:9.2};
function request(body:unknown){return new Request('https://hotelsvendors.com/api/v2/supplier/stock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});}

describe('supplier stock preview confirmation',()=>{
  beforeEach(()=>{
    vi.resetAllMocks();
    m.actor.mockResolvedValue({id:'supplier-user',tenantId:'supplier-tenant',platformRole:'SUPPLIER',supplierId:'supplier-1'});
    m.supplier.mockResolvedValue({id:'supplier-1',tenantId:'supplier-tenant',name:'Sample supplier',isVerified:true});
    m.findStock.mockResolvedValue(null);m.createStock.mockResolvedValue({id:'stock-1'});m.updateStock.mockResolvedValue({id:'stock-1'});m.audit.mockResolvedValue('audit-1');
  });
  it('previews rows without saving',async()=>{
    const response=await POST(request({source:'EXCEL',mode:'PREVIEW',items:[row]}));
    const body=await response.json();
    expect(response.status).toBe(200);expect(body).toMatchObject({valid:1,invalid:0});expect(body.previewHash).toMatch(/^[a-f0-9]{64}$/);
    expect(m.findStock).not.toHaveBeenCalled();expect(m.createStock).not.toHaveBeenCalled();expect(m.audit).not.toHaveBeenCalled();
  });
  it('refuses confirmation without the preview hash',async()=>{
    const response=await POST(request({source:'EXCEL',mode:'CONFIRM',items:[row]}));
    expect(response.status).toBe(409);expect(await response.json()).toMatchObject({error:'STOCK_PREVIEW_CONFIRMATION_REQUIRED'});
    expect(m.createStock).not.toHaveBeenCalled();expect(m.audit).not.toHaveBeenCalled();
  });
  it('saves only after the preview hash confirms the same rows',async()=>{
    const preview=await (await POST(request({source:'EXCEL',mode:'PREVIEW',items:[row]}))).json();
    const response=await POST(request({source:'EXCEL',mode:'CONFIRM',expectedPreviewHash:preview.previewHash,items:[row]}));
    expect(response.status).toBe(200);expect(await response.json()).toMatchObject({created:1,updated:0,rejected:0});
    expect(m.createStock).toHaveBeenCalledTimes(1);expect(m.audit).toHaveBeenCalledTimes(1);
  });
  it('returns row-level duplicate and buffer errors',async()=>{
    const body=await (await POST(request({source:'EXCEL',mode:'PREVIEW',items:[row,{...row,sku:'SAMPLE-LOW',supplierSku:'SAMPLE-LOW',cashPrice:9.5}]}))).json();
    expect(body.invalid).toBe(1);expect(body.rows[1].errors[0]).toContain('BUFFER_BELOW_MINIMUM');
    expect(m.createStock).not.toHaveBeenCalled();
  });
  it('allows a confirmed phone manual update without a desk preview',async()=>{
    const response=await POST(request({source:'MANUAL',mode:'CONFIRM',items:[row]}));
    expect(response.status).toBe(200);expect(m.createStock).toHaveBeenCalledTimes(1);expect(m.audit).toHaveBeenCalledTimes(1);
  });
});
