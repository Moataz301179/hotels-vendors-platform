import { describe, expect, it } from 'vitest';

describe('OC Step 3 order step event catalog', () => {
  it('defines one standard event per order step with owner, trigger, nextStep, timeLimitMinutes', async () => {
    const { ORDER_STEP_EVENTS } = await import('@/lib/events/order-step-catalog');
    expect(Array.isArray(ORDER_STEP_EVENTS)).toBe(true);
    expect(ORDER_STEP_EVENTS.length).toBeGreaterThanOrEqual(9);

    const required = [
      'order.created','po.approved','po.sent','carrier.assigned','carrier.reassigned','delivery.proof_confirmed','goods.received','invoice.matched','invoice.disputed'
    ];
    for (const type of required) {
      const step = ORDER_STEP_EVENTS.find((s: any) => s.type === type);
      expect(step, `missing ${type}`).toBeTruthy();
      expect(typeof step.owner).toBe('string');
      expect(step.owner.length).toBeGreaterThan(0);
      expect(typeof step.trigger).toBe('string');
      expect(step.trigger.length).toBeGreaterThan(0);
      expect(typeof step.nextStep).toBe('string');
      expect(typeof step.timeLimitMinutes === 'number' || step.timeLimitMinutes === null).toBe(true);
    }
  });
});
