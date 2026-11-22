'use client';

import { Brand } from '@/components/v2/brand';
import Link from 'next/link';
import { ClerkLogin } from '@/components/v2/clerk-login';
import { ArrowUpRight, ClipboardCheck, FileCheck2, Landmark, Network, PackageCheck, Route, ShieldCheck, Truck } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/language-context';

type WorkspaceFocus = 'hotel' | 'supplier' | 'carrier' | 'funder' | 'network';

const workspaceBenefits = {
  hotel: {
    label: 'auth.hotelWorkspace',
    title: 'One controlled record from demand to receipt.',
    intro: 'Return to the workspace that keeps purchasing requirements, approvals and receiving evidence connected.',
    benefits: [
      [ClipboardCheck, 'Controlled demand', 'Requirements, supplier terms and approvals stay on one procurement record.'],
      [FileCheck2, 'Reviewable evidence', 'Receiving, invoice and ETA status remain visible to authorized users.'],
      [ShieldCheck, 'Authority by role', 'The server resolves your organization, role and permitted records before access.'],
    ],
  },
  supplier: {
    label: 'auth.supplierWorkspace',
    title: 'Qualified demand. Controlled response.',
    intro: 'Open the workspace where eligible hospitality requirements, product references and commercial responses meet.',
    benefits: [
      [PackageCheck, 'Relevant demand', 'Respond to assigned requirements your verified business is eligible to fulfil.'],
      [FileCheck2, 'Reviewed catalogue', 'Product references remain subject to source and media review before publication.'],
      [ShieldCheck, 'Private hotel context', 'Buyer identity, stock and commercial records stay within authorized scopes.'],
    ],
  },
  carrier: {
    label: 'auth.carrierWorkspace',
    title: 'Every delivery handoff stays accountable.',
    intro: 'Return to assigned transport work, milestone evidence and the shared record that keeps each handoff clear.',
    benefits: [
      [Route, 'Assigned routes', 'Review the transport work provisioned to your verified partner organization.'],
      [Truck, 'Delivery milestones', 'Record dispatch, transit and delivery status against the connected order.'],
      [ShieldCheck, 'Scoped access', 'Carrier access follows partner verification and organization-level permission checks.'],
    ],
  },
  funder: {
    label: 'auth.funderWorkspace',
    title: 'Review authorized evidence. Keep the decision.',
    intro: 'Open the workspace for records your organization has permission to assess under an explicit data-sharing scope.',
    benefits: [
      [Landmark, 'Referral-led access', 'Only authorized funding opportunities are made available to your organization.'],
      [FileCheck2, 'Evidence-scoped review', 'Order, invoice and verification context stays connected to the referral.'],
      [ShieldCheck, 'Independent authority', 'HotelsVendors does not underwrite, approve, price or disburse financing.'],
    ],
  },
  network: {
    label: 'auth.network',
    title: 'One network for the work behind every hotel stay.',
    intro: 'Return to a protected commercial environment for requirements, supplier evidence, approvals and accountable handoffs.',
    benefits: [
      [Network, 'Connected participants', 'Hotels, suppliers, carriers and external funders work from shared context.'],
      [FileCheck2, 'Evidence before action', 'Source records and workflow status stay attached to the decision.'],
      [ShieldCheck, 'Organization boundaries', 'Every workspace is tenant-scoped, permission-checked and audit-aware.'],
    ],
  },
} as const;

export function LoginExperience({ workspaceFocus, continueUrl }: { workspaceFocus: WorkspaceFocus; continueUrl: string }) {
  const { locale, toggleLocale, t, tx } = useLanguage();
  const content = workspaceBenefits[workspaceFocus];
  return <main className="hv-auth-page">
    <div className="hv-auth-shell hv-auth-shell-login">
      <section className="hv-auth-story">
        <Link href="/" className="hv-auth-logo" aria-label="HOTELSVENDORS home" data-i18n-skip><Brand /></Link>
        <div className="hv-auth-story-copy">
          <p className="hv-auth-story-kicker">{t(content.label)}</p>
          <h1>{tx(content.title)}</h1>
          <p>{tx(content.intro)}</p>
        </div>
        <ul className="hv-auth-benefits" aria-label={t(content.label)}>
          {content.benefits.map(([Icon, title, description]) => <li key={title}>
            <span className="hv-auth-benefit-icon"><Icon size={17} aria-hidden="true" /></span>
            <span><strong>{tx(title)}</strong><small>{tx(description)}</small></span>
          </li>)}
        </ul>
        <div className="hv-auth-trust"><span><ShieldCheck size={17}/></span><div><strong>{t('auth.trustTitle')}</strong><p>{t('auth.trustBody')}</p></div></div>
      </section>
      <section className="hv-auth-form-panel" aria-labelledby="hv-login-title">
        <div className="hv-auth-language-row"><button type="button" className="hv-auth-language" onClick={toggleLocale} aria-label={locale === 'en' ? t('language.switchArabic') : t('language.switchEnglish')}>{locale === 'en' ? 'EN | عربي' : 'عربي | EN'}</button></div>
        <div className="hv-auth-form-heading"><h2 id="hv-login-title">{t('auth.loginTitle')}</h2><p>{t('auth.loginIntro')}</p></div>
        <div className="hv-clerk-wrap"><ClerkLogin continueUrl={continueUrl} /></div>
        <p className="hv-auth-switch">{t('auth.newAccount')} <Link href="/register">{t('auth.createAccount')} <ArrowUpRight size={13}/></Link></p>
        <p className="hv-auth-legal">{t('auth.legal')}</p>
      </section>
    </div>
  </main>;
}
