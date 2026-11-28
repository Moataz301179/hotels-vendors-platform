export function isDemoClientAuthEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV !== 'production' && env.NEXT_PUBLIC_HV_DEMO_AUTH === '1';
}
