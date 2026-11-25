import { describe, expect, it } from 'vitest';
import { resolveMatchQuery } from '@/components/v2/requirement-matching';

const requirement = { id: 'r1', itemName: 'Bath towel' };

describe('requirement matching search query', () => {
  it('submits the displayed item name when the operator has not edited the box', () => {
    expect(resolveMatchQuery({}, requirement)).toBe('Bath towel');
  });
  it('submits edited text', () => {
    expect(resolveMatchQuery({ r1: 'Towel 70x140' }, requirement)).toBe('Towel 70x140');
  });
  it('keeps an intentionally cleared box empty so blank validation still applies', () => {
    expect(resolveMatchQuery({ r1: '' }, requirement)).toBe('');
  });
  it('is empty for an unknown requirement or one without an item name', () => {
    expect(resolveMatchQuery({}, undefined)).toBe('');
    expect(resolveMatchQuery({}, { id: 'r2', itemName: null })).toBe('');
  });
});
