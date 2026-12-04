import { describe, it, expect } from 'vitest';
import { createHmac } from 'crypto';

function verify(raw: string, sig: string | null, secret: string) {
  if (!sig) return false;
  const expected = createHmac('sha256', secret).update(raw).digest('hex');
  return expected === sig;
}

describe('funder webhook HMAC', () => {
  it('verifies valid signature', () => {
    const raw = JSON.stringify({ type:'financing.disbursed', externalRef:'r1' });
    const sig = createHmac('sha256','secret').update(raw).digest('hex');
    expect(verify(raw, sig, 'secret')).toBe(true);
    expect(verify(raw, 'bad', 'secret')).toBe(false);
  });
});
