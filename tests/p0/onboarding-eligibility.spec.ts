import { describe, it, expect } from 'vitest';

function computeEligibility(requiredDone: boolean) {
  return requiredDone ? 'ACTIVE_ELIGIBLE' : 'DOCS_PENDING_SIGN_OFF';
}

describe('onboarding eligibility', () => {
  it('blocks until authority signoff/docs complete', () => {
    expect(computeEligibility(false)).toBe('DOCS_PENDING_SIGN_OFF');
    expect(computeEligibility(true)).toBe('ACTIVE_ELIGIBLE');
  });
});
