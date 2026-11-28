import { describe, expect, it } from 'vitest';
import * as route from '@/app/api/v2/planning/recommendations/route';

describe('planning route safety', () => {
  it('does not expose POST/PUT/PATCH submit handlers', () => {
    expect((route as any).POST).toBeUndefined();
    expect((route as any).PUT).toBeUndefined();
    expect((route as any).PATCH).toBeUndefined();
  });
});
