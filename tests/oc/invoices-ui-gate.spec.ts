import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('OC invoices UI gate', () => {
  it('blocks receiving clerk from /invoices page in owned route file', () => {
    const file = fs.readFileSync(path.join(process.cwd(), 'app/(app)/invoices/page.tsx'), 'utf8');
    expect(file).toContain("RECEIVING_CLERK");
    expect(file).toMatch(/redirect\(|notFound\(|Access denied|Invoices not available/);
  });
});
