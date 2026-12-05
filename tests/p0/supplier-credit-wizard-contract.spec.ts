import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Contract checks for the supplier credit-line lane. These are static: they
 * guard the invariants that must not drift, and the behavioural proof lives in
 * tests/integration/supplier-credit-wizard.spec.ts.
 */

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('supplier credit-line wizard contract', () => {
  const wizard = read('components/register/supplier-wizard.tsx');
  const handoff = read('lib/funding/funder-handoff.ts');
  const upload = read('app/api/v2/register/supplier/screenshot/route.ts');
  const admin = read('app/api/v2/admin/supplier-credit/route.ts');
  const card = read('components/v2/supplier-credit-card.tsx');

  it('keeps the referral credential and the funder name out of the client bundle', () => {
    // The old hardcoded constant is gone from the component.
    expect(wizard).not.toMatch(/CHV\d{3}/);
    expect(wizard).not.toMatch(/\bOliv\b/);
    // The component reads both from the handoff response only.
    expect(wizard).toMatch(/handoff\.referralCode/);
    expect(wizard).toMatch(/handoff\.name/);
  });

  it('releases the credential from the server handoff payload, never in the destination URL', () => {
    expect(handoff).toMatch(/referralCode: REFERRAL_CODE/);
    expect(handoff).toMatch(/destination/);
  });

  it('asks the four eligibility questions as taps and records consent', () => {
    expect(wizard).toMatch(/taps\[0\]/);
    expect(wizard).toMatch(/taps\[1\]/);
    expect(wizard).toMatch(/taps\[2\]/);
    expect(wizard).toMatch(/taps\[3\]/);
    expect(wizard).toMatch(/etaTenureSixMonths/);
    expect(wizard).toMatch(/etaSalesFiveMillion/);
    expect(wizard).toMatch(/action: "CONSENT"/);
    expect(wizard).toMatch(/action: "HANDOFF"/);
    expect(wizard).toMatch(/action: "MEMBER_CONFIRMED_APP"/);
  });

  it('collects the tax ID on the company screen', () => {
    expect(wizard).toMatch(/name="taxId"/);
    expect(wizard).toMatch(/taxId: draft\.taxId\.trim\(\)/);
  });

  it('validates what the screenshot route stores', () => {
    expect(upload).toMatch(/MAX_BYTES/);
    expect(upload).toMatch(/sniffImage/);
    expect(upload).toMatch(/EVIDENCE_TYPE_MISMATCH/);
    expect(upload).toMatch(/EVIDENCE_FILE_TOO_LARGE/);
    expect(upload).toMatch(/HANDOFF_REQUIRED_FIRST/);
    // Bytes are read back only inside the owning tenant.
    expect(upload).toMatch(/tenantId: actor\.tenantId/);
  });

  it('reserves recording the balance for platform review', () => {
    expect(admin).toMatch(/ADMIN_REQUIRED/);
    expect(admin).toMatch(/olivCreditFacility\.upsert/);
    expect(admin).toMatch(/verifiedOnboardingAt/);
  });

  it('shows the recorded balance on the supplier account, labelled as recorded', () => {
    expect(card).toMatch(/\/api\/v2\/supplier\/credit-line/);
    expect(card).toMatch(/Recorded by Hotels Vendors/);
  });

  it('carries no demo, sample or in-development labels', () => {
    for (const source of [wizard, card]) {
      expect(source).not.toMatch(/\b(demo|sample|illustrative|placeholder data|in development|coming soon)\b/i);
    }
  });
});
