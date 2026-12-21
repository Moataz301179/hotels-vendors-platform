import {beforeEach,describe,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({actor:vi.fn(),requests:vi.fn(),companies:vi.fn(),shipments:vi.fn(),funderConfigs:vi.fn()}));
vi.mock('@/lib/v2-auth',()=>({getActor:m.actor}));
vi.mock('@/lib/prisma',()=>({prisma:{factoringRequest:{findMany:m.requests},factoringCompany:{findMany:m.companies},shipment:{findMany:m.shipments},funderIntegrationConfig:{findMany:m.funderConfigs}}}));
vi.mock('@/lib/funders/providers',()=>({resolveFunderProviders:()=>[{providerKey:'oliv',displayName:'Oliv',adapterType:'REST_API',status:'REFERRAL_ONLY',referralOnly:true,capabilities:['REFERRAL'],apiBaseUrl:null,webhookPath:null,credentialConfigured:false,credentialRef:null,lastVerifiedAt:null,lastError:null}],publicFunderProvider:(p:Record<string,unknown>)=>({providerKey:p.providerKey,displayName:p.displayName,adapterType:p.adapterType,status:p.status,referralOnly:p.referralOnly,capabilities:p.capabilities,credentialConfigured:p.credentialConfigured,lastVerifiedAt:p.lastVerifiedAt})}));
vi.mock('@/lib/audit/tamper-proof',()=>({appendAuditEntry:vi.fn()}));
import {GET as funding} from '@/app/api/v2/funding/route';
import {GET as shipments} from '@/app/api/v2/shipments/route';
import {GET as funders} from '@/app/api/v2/funders/route';
describe('portal data boundaries',()=>{
 beforeEach(()=>{vi.resetAllMocks();m.requests.mockResolvedValue([]);m.companies.mockResolvedValue([]);m.shipments.mockResolvedValue([]);m.funderConfigs.mockResolvedValue([])});
 it('rejects unauthenticated funding and carrier reads',async()=>{m.actor.mockResolvedValue(null);expect((await funding()).status).toBe(401);expect((await shipments()).status).toBe(401);expect(m.requests).not.toHaveBeenCalled();expect(m.shipments).not.toHaveBeenCalled()});
 it('rejects a carrier reading funding before querying records',async()=>{m.actor.mockResolvedValue({platformRole:'SHIPPING',tenantId:'own'});expect((await funding()).status).toBe(403);expect(m.requests).not.toHaveBeenCalled()});
 it('rejects hotel access to carrier records before querying',async()=>{m.actor.mockResolvedValue({platformRole:'HOTEL',tenantId:'own'});expect((await shipments()).status).toBe(403);expect(m.shipments).not.toHaveBeenCalled()});
 it('scopes supplier referrals through its supplier identity while exposing only active funder directory fields',async()=>{m.actor.mockResolvedValue({platformRole:'SUPPLIER',tenantId:'own',supplierId:'supplier-own'});expect((await funding()).status).toBe(200);expect(m.requests.mock.calls[0][0].where).toEqual({invoice:{supplierId:'supplier-own',supplier:{tenantId:'own'}},deletedAt:null});expect(m.companies.mock.calls[0][0]).toMatchObject({where:{status:'ACTIVE'},select:{id:true,name:true}});expect(m.companies.mock.calls[0][0].select).not.toHaveProperty('contactEmail')});
 it('scopes even admin carrier reads to the stored tenant',async()=>{m.actor.mockResolvedValue({platformRole:'ADMIN',tenantId:'own'});expect((await shipments()).status).toBe(200);expect(m.shipments.mock.calls[0][0].where.tenantId).toBe('own')});
 it('reports live connection absence without fabricated eligibility or a locally typed credit balance',async()=>{m.actor.mockResolvedValue({platformRole:'HOTEL',tenantId:'own'});const r=await funders();expect(await r.json()).toMatchObject({connections:[],dataSharingEnabled:false,creditLine:{state:'UNAVAILABLE',reason:'EXTERNAL_FUNDER_PULL_REQUIRED'}});expect(r.headers.get('Cache-Control')).toBe('private, no-store')});
});
