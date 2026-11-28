// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';

const requestJson = vi.fn();
vi.mock('@/lib/v2-http', () => ({ requestJson: (...args: unknown[]) => requestJson(...args) }));
vi.mock('@/lib/i18n/language-context', () => ({
  useLanguage: () => ({ t: (_k: string, _p?: unknown) => _k, tx: (s: string) => s }),
}));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: any) => React.createElement('a', { href, ...rest }, children) }));

import { RoleAuditWidget } from '@/components/v2/role-audit-widget';

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  requestJson.mockReset();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await new Promise((r) => setTimeout(r, 0));
  root.unmount();
  container.remove();
});

describe('RoleAuditWidget capability gating', () => {
  it('does not fetch delegated audit when canReadAudit is false', async () => {
    root.render(React.createElement(RoleAuditWidget, { canReadAudit: false }));
    await new Promise((r) => setTimeout(r, 50));
    expect(requestJson).not.toHaveBeenCalled();
    expect(container.textContent).toBe('');
  });
});
