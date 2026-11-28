import { describe, expect, it } from 'vitest';
import { buildDeterministicOutboxId } from '@/lib/hovin/outbox';

describe('ERP outbox', () => {
  it('builds deterministic id for same payload', () => {
    const a = buildDeterministicOutboxId('PO', 'po1', { total: 10 });
    const b = buildDeterministicOutboxId('PO', 'po1', { total: 10 });
    const c = buildDeterministicOutboxId('PO', 'po1', { total: 11 });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});
