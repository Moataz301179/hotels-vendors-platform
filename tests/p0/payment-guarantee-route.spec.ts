import { beforeEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({actor:vi.fn()}));
vi.mock('@/lib/v2-auth',()=>({getActor:m.actor}));
import { POST } from '@/app/api/v2/orders/guarantee/route';
describe('legacy guarantee route',()=>{
  beforeEach(()=>vi.resetAllMocks());
  it('rejects anonymous access',async()=>{m.actor.mockResolvedValue(null);expect((await POST()).status).toBe(401)});
  it('closes admin and hotel assertion paths in favour of the assigned funder',async()=>{for(const role of ['ADMIN','HOTEL']) {m.actor.mockResolvedValue({id:'sample',tenantId:'sample',platformRole:role});const response=await POST();expect(response.status).toBe(410);expect(await response.json()).toEqual({error:'FUNDER_ORDER_ACCEPTANCE_REQUIRED'});}});
});
