import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('OC not-found local demo auth safety', () => {
  const file = fs.readFileSync(path.join(process.cwd(), 'app/not-found.tsx'), 'utf8');
  it('renders Nav only outside local demo mode and never in production demo flags', () => {
    expect(file).toContain('process.env.NODE_ENV !== "production"');
    expect(file).toContain('HV_DEMO_AUTH');
    expect(file).toContain('HV_DEV_SIGNIN_ENABLED');
    expect(file).toContain('require("@/components/v2/nav").Nav');
    expect(file).toContain('{Nav ? <Nav /> : null}');
  });
  it('does not add new auth provider or bypass', () => {
        expect(file).not.toContain('NEXT_PUBLIC_CLERK');
  });
});
