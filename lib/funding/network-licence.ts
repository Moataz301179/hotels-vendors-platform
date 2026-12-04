export type LicenceEvidence = {
  fraLegalNameAr: string; fraLicenceNumber: number | null;
  fraLicensedActivity: string; fraLicenceDate: Date | null; fraSourceUrl: string | null;
  hvVerifiedBy: string | null; hvVerifiedOn: Date | null; hvRecheckDue: Date | null; hvStatus: string;
};

export function networkLicenceEligibility(e: LicenceEvidence | null, now = new Date()) {
  const blocked = (reason: string) => ({ selectable: false as const, reason, hvVerifiedOn: null, fraSourceUrl: null });
  if (!e) return blocked('LICENCE_EVIDENCE_MISSING');
  if (e.hvStatus === 'REVOKED_BY_HV') return blocked('HV_VERIFICATION_REVOKED');
  if (e.hvStatus !== 'VERIFIED') return blocked('LICENCE_UNVERIFIED');
  if (!Number.isInteger(e.fraLicenceNumber) || (e.fraLicenceNumber ?? 0) <= 0) return blocked('FRA_LICENCE_NUMBER_MISSING');
  if (!e.fraLegalNameAr.trim() || !isFraSourceUrl(e.fraSourceUrl) || !e.hvVerifiedBy?.trim()
      || e.fraLicensedActivity !== 'FACTORING'
      || !e.fraLicenceDate || !e.hvVerifiedOn || !e.hvRecheckDue
      || ![e.fraLicenceDate,e.hvVerifiedOn,e.hvRecheckDue].every(d => Number.isFinite(d.getTime())))
    return blocked('LICENCE_EVIDENCE_INCOMPLETE');
  if (e.fraLicenceDate > e.hvVerifiedOn || e.hvVerifiedOn > now) return blocked('LICENCE_EVIDENCE_DATE_INVALID');
  if (e.hvRecheckDue <= now || e.hvRecheckDue <= e.hvVerifiedOn) return blocked('LICENCE_RECHECK_OVERDUE');
  return { selectable: true as const, reason: null, hvVerifiedOn: e.hvVerifiedOn.toISOString(), fraSourceUrl: e.fraSourceUrl };
}

export function isFraSourceUrl(value: string | null): boolean {
  try { const url=new URL(value ?? ''); return ['https:','http:'].includes(url.protocol) && !url.username && !url.password && (url.hostname === 'fra.gov.eg' || url.hostname.endsWith('.fra.gov.eg')); } catch { return false; }
}

export function canMaintainNetworkLicence(platformRole: string) { return platformRole === 'ADMIN'; }

/** Evidence administration never confers order assignment authority. */
export function canAssignOrderFunder(platformRole: string, isNamedHotelApprover: boolean) {
  return platformRole === 'HOTEL' && isNamedHotelApprover;
}
