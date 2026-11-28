import { describe, expect, it } from 'vitest';
import { getMobileFlowSteps, MOBILE_FLOW_ROLES } from '@/components/dashboard/oc/mobile-flow-model';

describe('OC mobile role flows', () => {
  it('defines hotel, supplier, carrier mobile flow steps', () => {
    expect(MOBILE_FLOW_ROLES).toEqual(['HOTEL', 'SUPPLIER', 'CARRIER']);
    for (const role of MOBILE_FLOW_ROLES) {
      const steps = getMobileFlowSteps(role);
      expect(steps.length).toBeGreaterThanOrEqual(3);
      for (const step of steps) {
        expect(step.title.length).toBeGreaterThan(0);
        expect(step.detail.length).toBeGreaterThan(0);
        expect(step.status).toMatch(/ready|active|blocked|done/);
      }
    }
  });

  it('hotel flow covers order to receipt', () => {
    const titles = getMobileFlowSteps('HOTEL').map(s => s.title.toLowerCase()).join(' ');
    expect(titles).toMatch(/order|approve|receipt|deliver/);
  });
});
