'use client';

import Link from 'next/link';
import { Bell, ChevronDown, Plus, Search } from 'lucide-react';
import { Brand } from '@/components/v2/brand';
import { roleDisplayName } from '@/lib/dashboard/role-navigation';
import { CommandPalette } from '@/components/v2/command-palette';
import { useLanguage } from '@/lib/i18n/language-context';

const demoAuth = process.env.NEXT_PUBLIC_HV_DEMO_AUTH === '1' && process.env.NODE_ENV !== 'production';
let ClerkUserButton: any = () => null;
if (!demoAuth) {
  try { ClerkUserButton = require('@clerk/nextjs').UserButton; } catch {}
}

const primaryAction: Record<string, { href: string; label: string }> = {
  HOTEL: { href: '/dashboard', label: 'Open catalog' },
  SUPPLIER: { href: '/suppliers', label: 'Catalogue action' },
  SHIPPING: { href: '/carrier', label: 'Delivery tasks' },
  FACTORING: { href: '/funding', label: 'Review referrals' },
  ADMIN: { href: '/admin?mode=trust', label: 'Review access' },
};

export function AppHeader({ role }: { role: string }) {
  const { t, tx } = useLanguage();
  const action = primaryAction[role] ?? { href: '/dashboard', label: 'Workspace' };
  return <header className="app-top"><Link href="/dashboard" className="brand" aria-label={t('header.brandWorkspace')}><Brand /></Link><div className="app-top-context"><span>HotelsVendors</span><ChevronDown aria-hidden="true"/><strong>{tx(`${roleDisplayName(role)} workspace`)}</strong></div><button type="button" className="app-top-search" onClick={() => window.dispatchEvent(new CustomEvent('hv:open-palette'))} aria-label={t('dashboard.openPalette')}><Search aria-hidden="true"/><span>{t('dashboard.commandSearch')}</span><kbd>⌘K</kbd></button><nav className="app-top-links" aria-label={t('nav.workspaceUtilities')}><Link href={action.href} className="app-top-primary"><Plus aria-hidden="true"/>{tx(action.label)}</Link><Link href="/audit" className="app-top-icon" aria-label={t('header.auditTrail')}><Bell aria-hidden="true"/></Link><ClerkUserButton /></nav><CommandPalette role={role}/></header>;
}
