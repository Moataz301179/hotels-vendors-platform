'use client';

import Link from 'next/link';
import { Bell, ChevronDown, Plus, Search } from 'lucide-react';
import { Brand } from '@/components/v2/brand';
import { UserButton } from '@clerk/nextjs';
import { roleDisplayName } from '@/lib/dashboard/role-navigation';
import { CommandPalette } from '@/components/v2/command-palette';
import { useLanguage } from '@/lib/i18n/language-context';

const primaryAction: Record<string, { href: string; label: string }> = {
  HOTEL: { href: '/workspace/marketplace', label: 'New requirement' },
  SUPPLIER: { href: '/suppliers', label: 'Catalogue action' },
  SHIPPING: { href: '/carrier', label: 'Delivery tasks' },
  FACTORING: { href: '/funding', label: 'Review referrals' },
  ADMIN: { href: '/admin?mode=trust', label: 'Review access' },
};

export function AppHeader({ role }: { role: string }) {
  const { locale, toggleLocale, t, tx } = useLanguage();
  const action = primaryAction[role] ?? { href: '/dashboard', label: 'Workspace' };
  return <header className="app-top"><Link href="/dashboard" className="brand" aria-label="HotelsVendors workspace" data-i18n-skip><Brand /></Link><div className="app-top-context"><span data-i18n-skip>HotelsVendors</span><ChevronDown aria-hidden="true"/><strong>{tx(roleDisplayName(role))} {t('dashboard.workspace')}</strong></div><button type="button" className="app-top-search" onClick={() => window.dispatchEvent(new CustomEvent('hv:open-palette'))} aria-label={t('dashboard.openPalette')}><Search aria-hidden="true"/><span>{t('dashboard.commandSearch')}</span><kbd>⌘K</kbd></button><nav className="app-top-links" aria-label={t('nav.workspaceUtilities')}><Link href={action.href} className="app-top-primary"><Plus aria-hidden="true"/>{tx(action.label)}</Link><button type="button" className="app-top-icon app-top-language" onClick={toggleLocale} aria-label={locale === 'en' ? t('language.switchArabic') : t('language.switchEnglish')}>{locale === 'en' ? 'EN | عربي' : 'عربي | EN'}</button><Link href="/audit" className="app-top-icon" aria-label="Open activity and audit trail"><Bell aria-hidden="true"/></Link><UserButton /></nav><CommandPalette role={role}/></header>;
}
