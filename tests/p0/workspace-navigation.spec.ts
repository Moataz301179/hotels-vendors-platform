import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const header = readFileSync('components/v2/app-header.tsx', 'utf8');

describe('workspace header navigation', () => {
  it('keeps the hotel primary action on the authenticated catalog workflow', () => {
    expect(header).toContain("HOTEL: { href: '/dashboard', label: 'Open catalog' }");
    expect(header).not.toContain("href: '/marketplace'");
  });
});
