import { describe, expect, it } from 'vitest';
import { isDemoClientAuthEnabled } from '@/lib/demo-auth/client-gate';

describe('OC demo client auth gate', () => {
  it('is off by default', () => {
    expect(isDemoClientAuthEnabled({})).toBe(false);
  });
  it('requires explicit NEXT_PUBLIC_HV_DEMO_AUTH=1 and non-production', () => {
    expect(isDemoClientAuthEnabled({ NEXT_PUBLIC_HV_DEMO_AUTH: '1', NODE_ENV: 'development' })).toBe(true);
    expect(isDemoClientAuthEnabled({ NEXT_PUBLIC_HV_DEMO_AUTH: '1', NODE_ENV: 'production' })).toBe(false);
    expect(isDemoClientAuthEnabled({ NEXT_PUBLIC_HV_DEMO_AUTH: '0', NODE_ENV: 'development' })).toBe(false);
    expect(isDemoClientAuthEnabled({ NODE_ENV: 'development' })).toBe(false);
  });
});
