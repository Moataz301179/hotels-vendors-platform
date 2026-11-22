'use client';

import Link from 'next/link';
import { ArrowRight, Building2, Handshake } from 'lucide-react';
import { SiteNav } from '@/components/marketing/site-nav';
import { WorkspaceChoice } from '@/components/v2/workspace-choice';
import { useLanguage } from '@/lib/i18n/language-context';

export function RegisterExperience({ choosing, reason, localPreview }: { choosing: boolean; reason?: string; localPreview: boolean }) {
  const { t, tx } = useLanguage();
  const workspaces = [
    { title: 'Hotels', description: 'Bring purchasing together, source supply, and manage approvals across your properties.', href: '/hotels/signup', action: 'Start hotel registration', icon: Building2 },
    { title: 'Vendors', description: 'Present eligible products and respond to hospitality procurement requests.', href: '/suppliers/signup', action: 'Start vendor registration', icon: Handshake },
  ];
  return <>
    <SiteNav />
    <main className="hv-register-page">
      <section className="hv-register-intro" aria-labelledby="register-title">
        <div className="shell hv-register-intro-inner">
          <div className="hv-register-copy">
            <span className="hv-register-eyebrow">{t('auth.registerKicker')}</span>
            <h1 id="register-title">{t('auth.registerTitle')}</h1>
            <p>{t('auth.registerIntro')}</p>
          </div>
          <div className="hv-register-photo" role="img" aria-label={tx('A bright, premium hotel suite overlooking the sea')} />
        </div>
      </section>
      <section className="hv-register-options" aria-labelledby="workspace-title">
        <div className="shell">
          <div className="hv-register-section-heading">
            <div><span className="hv-register-eyebrow">{t('auth.getStarted')}</span><h2 id="workspace-title">{t('auth.chooseWorkspace')}</h2></div>
            <p>{t('auth.publicRegistration')}</p>
          </div>
          <div className="hv-register-layer" aria-labelledby="procurement-roles-title">
            <div className="hv-register-layer-heading"><span className="hv-register-layer-index">01</span><div><h3 id="procurement-roles-title">{t('auth.commercialWorkspaces')}</h3><p>{t('auth.workspaceConnection')}</p></div></div>
            <div className="hv-register-card-grid">
              {choosing ? <WorkspaceChoice reason={reason} preview={localPreview} /> : workspaces.map(({ title, description, href, action, icon: Icon }) => (
                <Link className="card entry-card hv-register-card" href={href} key={title}>
                  <span className="hv-register-icon"><Icon size={21} aria-hidden="true" /></span>
                  <h3>{tx(title)}</h3><p>{tx(description)}</p>
                  <span className="hv-register-action">{tx(action)}<ArrowRight size={16} aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  </>;
}
