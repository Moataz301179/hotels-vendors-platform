export const DEMO_AUTH_COOKIE = 'hv_oc_demo';
export const DEMO_AUTH_HEADER = 'x-hv-demo-auth';

export function isDemoAuthEnabled(env = process.env): boolean {
  if (env.NODE_ENV === 'production') return false;
  return env.HV_DEMO_AUTH === '1';
}

export function assertDemoAuthSafe(env = process.env): void {
  if (env.NODE_ENV === 'production' && env.HV_DEMO_AUTH === '1') {
    throw new Error('HV_DEMO_AUTH_FORBIDDEN_IN_PRODUCTION');
  }
}
