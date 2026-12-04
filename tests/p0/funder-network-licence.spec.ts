import { describe, expect, it } from 'vitest';
import { canAssignOrderFunder, canMaintainNetworkLicence, isFraSourceUrl, networkLicenceEligibility, type LicenceEvidence } from '@/lib/funding/network-licence';
const now=new Date('2026-12-04T12:00:00Z');
const evidence:LicenceEvidence={fraLegalNameAr:'Sample evidence only',fraLicenceNumber:123456,
  fraLicensedActivity:'FACTORING',fraLicenceDate:new Date('2025-01-01'),fraSourceUrl:'https://fra.gov.eg/sample-record',
  hvVerifiedBy:'sample-admin',hvVerifiedOn:new Date('2026-12-01'),hvRecheckDue:new Date('2027-01-01'),hvStatus:'VERIFIED'};

describe('explicit network licence evidence',()=>{
  it('no evidence blocks',()=>expect(networkLicenceEligibility(null,now).reason).toBe('LICENCE_EVIDENCE_MISSING'));
  it('missing FRA licence number blocks',()=>expect(networkLicenceEligibility({...evidence,fraLicenceNumber:null},now).reason).toBe('FRA_LICENCE_NUMBER_MISSING'));
  it('verified allows only with evidence date and FRA source link',()=>expect(networkLicenceEligibility(evidence,now)).toEqual({selectable:true,reason:null,hvVerifiedOn:evidence.hvVerifiedOn!.toISOString(),fraSourceUrl:evidence.fraSourceUrl}));
  it('revoked by HV blocks',()=>expect(networkLicenceEligibility({...evidence,hvStatus:'REVOKED_BY_HV'},now).reason).toBe('HV_VERIFICATION_REVOKED'));
  it('overdue recheck blocks a stored VERIFIED row',()=>expect(networkLicenceEligibility({...evidence,hvRecheckDue:now},now).reason).toBe('LICENCE_RECHECK_OVERDUE'));
  it('missing source blocks',()=>expect(networkLicenceEligibility({...evidence,fraSourceUrl:null},now).selectable).toBe(false));
  it('non-FRA source blocks',()=>expect(networkLicenceEligibility({...evidence,fraSourceUrl:'https://example.com/licence'},now).selectable).toBe(false));
  it('future verification blocks',()=>expect(networkLicenceEligibility({...evidence,hvVerifiedOn:new Date('2027-01-01')},now).selectable).toBe(false));
  it('admin may maintain evidence but cannot assign',()=>{
    expect(canMaintainNetworkLicence('ADMIN')).toBe(true);
    expect(canAssignOrderFunder('ADMIN',true)).toBe(false);
  });
  it('recognises only official FRA hostnames',()=>{
    expect(isFraSourceUrl('https://fra.gov.eg/register/123')).toBe(true);
    expect(isFraSourceUrl('https://www.fra.gov.eg/register/123')).toBe(true);
    expect(isFraSourceUrl('https://fra.gov.eg.example.com/register/123')).toBe(false);
  });
  it.each(['SUPPLIER','FACTORING','HOTEL'])('%s cannot maintain evidence',role=>expect(canMaintainNetworkLicence(role)).toBe(false));
  it('only named hotel approver can pass assignment role gate',()=>{
    expect(canAssignOrderFunder('HOTEL',true)).toBe(true);
    expect(canAssignOrderFunder('HOTEL',false)).toBe(false);
    expect(canAssignOrderFunder('SUPPLIER',true)).toBe(false);
    expect(canAssignOrderFunder('FACTORING',true)).toBe(false);
  });
});
