import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const nav = readFileSync(resolve(root, 'components/marketing/site-nav.tsx'), 'utf8');
const css = readFileSync(resolve(root, 'components/marketing/public-nav.module.css'), 'utf8');
const footer = readFileSync(resolve(root, 'components/marketing/site-footer.tsx'), 'utf8');
const ui = readFileSync(resolve(root, 'lib/i18n/translations/ui.ts'), 'utf8');

describe('public header contract', () => {
  it('uses the reference header labels and customer-facing partner labels in the footer', () => {
    // Labels now come from keyed copy (EN and AR); assert the keys and their exact EN/AR values.
    for (const key of ['nav.howItWorks', 'nav.catalogue', 'nav.platform', 'nav.solutions', 'nav.company', 'nav.suppliers', 'nav.eInvoicing', 'nav.signIn', 'nav.join']) {
      expect(nav).toContain(key);
    }
    expect(nav).not.toContain('nav.marketInsights');
    expect(nav).toContain('<summary>{t("nav.platform")}');
    expect(nav).toContain('<summary>{t("nav.solutions")}');
    expect(nav).toContain('<summary>{t("nav.company")}');
    expect(nav).toContain('{ href: "/suppliers/registry", label: "nav.suppliers" }');
    expect(ui).toContain('"nav.howItWorks": "How It Works"');
    expect(ui).toContain('"nav.catalogue": "Catalogue"');
    expect(ui).toContain('"nav.signIn": "Sign in"');
    expect(ui).toContain('"nav.platform": "Platform"');
    expect(ui).toContain('"nav.platform": "المنصة"');
    expect(ui).toContain('"nav.solutions": "Solutions"');
    expect(ui).toContain('"nav.solutions": "الحلول"');
    expect(ui).toContain('"nav.company": "Company"');
    expect(ui).toContain('"nav.company": "الشركة"');
    expect(ui).toContain('"nav.suppliers": "Suppliers"');
    expect(ui).toContain('"nav.suppliers": "الموردون"');
    expect(footer).toContain('["/solutions/suppliers",t("footer.vendors")]');
    expect(footer).toContain('["/solutions/carriers",t("footer.logistics")]');
    expect(footer).toContain('["/solutions/funders",t("footer.finance")]');
    expect(footer).toContain('footer.partnerEnquiries');
    expect(ui).toContain('"footer.vendors": "Vendors"');
    expect(ui).toContain('"footer.logistics": "Logistics"');
    expect(ui).toContain('"footer.finance": "Finance"');
    expect(ui).toContain('"footer.partnerEnquiries": "Partner enquiries"');
    expect(footer).not.toContain('For Vendors');
    expect(footer).not.toContain('Logistics partners');
    expect(footer).not.toContain('Finance partners');
    expect(footer).not.toContain('Carrier partner portal');
    expect(footer).not.toContain('Funder partner portal');
  });

  // Superseded: the public header moved from OLED chrome and cobalt to the light Atelier system with mauve actions.
  it('uses the light public tokens with mauve actions and no automatic dark theme', () => {
    expect(css).toContain('var(--hv-button-bg)');
    const globals = readFileSync(resolve(root, 'app/globals.css'), 'utf8');
    expect(globals).toContain('--hv-button-bg');
    expect(globals).not.toMatch(/--chrome:\s*var\(--charcoal\)/);
    const layout = readFileSync(resolve(root, 'app/layout.tsx'), 'utf8');
    expect(layout).toContain('data-theme="light"');
    expect(nav).not.toContain('prefers-color-scheme');
  });
});
