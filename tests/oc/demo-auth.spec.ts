import { afterEach, describe, expect, it } from 'vitest';
import { isDemoAuthEnabled } from '@/lib/demo-auth/config';
import { createDemoAuthToken, verifyDemoAuthToken } from '@/lib/demo-auth/session';

const prev = { ...process.env };

afterEach(() => {
  process.env.HV_DEMO_AUTH = prev.HV_DEMO_AUTH;
  process.env.NODE_ENV = prev.NODE_ENV;
  process.env.SESSION_SECRET = prev.SESSION_SECRET;
});

describe('OC demo auth', () => {
  it('is disabled by default', () => {
    delete process.env.HV_DEMO_AUTH;
    process.env.NODE_ENV = 'development';
    expect(isDemoAuthEnabled()).toBe(false);
  });

  it('refuses in production even when flag set', () => {
    process.env.HV_DEMO_AUTH = '1';
    process.env.NODE_ENV = 'production';
    expect(isDemoAuthEnabled()).toBe(false);
  });

  it('signs and verifies token only when enabled and secret present', () => {
    process.env.HV_DEMO_AUTH = '1';
    process.env.NODE_ENV = 'development';
    process.env.SESSION_SECRET = 'test-secret-test-secret-test-secret-1234';
    const token = createDemoAuthToken({ email: 'demo-hotel@oc.local', role: 'HOTEL' });
    expect(verifyDemoAuthToken(token)).toMatchObject({ email: 'demo-hotel@oc.local', role: 'HOTEL' });
  });
});
