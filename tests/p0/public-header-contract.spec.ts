import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const nav = readFileSync(resolve(root, 'components/marketing/site-nav.tsx'), 'utf8');
const css = readFileSync(resolve(root, 'components/marketing/public-nav.module.css'), 'utf8');
const footer = readFileSync(resolve(root, 'components/marketing/site-footer.tsx'), 'utf8');

describe('public header contract', () => {
  it('uses the reference header translation keys and customer-facing partner labels in the footer', () => {
    expect(nav).toContain('label: "nav.howItWorks"');
    expect(nav).toContain('label: "nav.catalogue"');
    expect(nav).toContain('label: "nav.marketInsights"');
    expect(nav).toContain('label: "nav.eInvoicing"');
    expect(nav).toContain('label: "nav.networkRoles"');
    expect(nav).toContain('t("nav.signIn")');
    expect(nav).toContain('t("nav.join")');
    expect(footer).toContain('["/solutions/suppliers",t("footer.vendors")]');
    expect(footer).toContain('["/solutions/carriers",t("footer.logistics")]');
    expect(footer).toContain('["/solutions/funders",t("footer.finance")]');
    expect(footer).toContain('t("footer.partnerEnquiries")');
    expect(footer).not.toContain('For Vendors');
    expect(footer).not.toContain('Logistics partners');
    expect(footer).not.toContain('Finance partners');
    expect(footer).not.toContain('Carrier partner portal');
    expect(footer).not.toContain('Funder partner portal');
  });

  it('uses the institutional hv token system rather than legacy OLED chrome', () => {
    expect(css).toContain('background: var(--hv-header)');
    expect(css).toContain('border-bottom: 1px solid var(--hv-border-subtle)');
    expect(css).toContain('color: var(--hv-text-primary)');
    expect(css).not.toContain('var(--chrome-oled)');
    expect(css).not.toContain('var(--chrome)');
    const globals = readFileSync(resolve(root, 'app/globals.css'), 'utf8');
    expect(globals).toContain('--hv-header:');
    expect(globals).toContain('--hv-button-bg:');
    expect(globals).toContain('--hv-text-primary:');
  });
});
