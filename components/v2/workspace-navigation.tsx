'use client';
import {useRef, useState, type KeyboardEvent as ReactKeyboardEvent} from 'react';
import Link from 'next/link';
import {usePathname, useSearchParams} from 'next/navigation';
import { BarChart3, ChevronDown, BriefcaseBusiness, Building2, ChartNoAxesCombined, ClipboardCheck, FileCheck2, Handshake, House, Landmark, PackageCheck, Route, ScanSearch, Search, ShieldCheck, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/language-context';
import { navigationForRole, type NavigationIcon } from '@/lib/dashboard/role-navigation';

const icons: Record<NavigationIcon, LucideIcon> = { home: House, search: Search, approval: ClipboardCheck, receipt: PackageCheck, insights: ChartNoAxesCombined, planning: BarChart3, funding: Landmark, catalogue: ScanSearch, fulfilment: Handshake, invoice: FileCheck2, carrier: Route, handoff: BriefcaseBusiness, evidence: FileCheck2, governance: SlidersHorizontal, audit: ShieldCheck, security: ShieldCheck, profile: Building2, readiness: ShieldCheck };

export function isWorkspaceNavigationActive(href: string, pathname: string, search: string) {
 const target = new URL(href, 'https://workspace.invalid');
 if (target.pathname !== pathname && !(target.search === '' && pathname.startsWith(`${target.pathname}/`))) return false;
 return target.search === '' || target.search === search;
}

export function activeWorkspaceHref(hrefs: string[], pathname: string, search: string) {
 const matches = hrefs.filter((href) => isWorkspaceNavigationActive(href, pathname, search));
 return matches.sort((a, b) => new URL(b, 'https://workspace.invalid').pathname.length - new URL(a, 'https://workspace.invalid').pathname.length || b.length - a.length)[0];
}

export function WorkspaceNavigation({role}:{role:string}) {
 const { t, tx } = useLanguage();
 const pathname=usePathname();
 const search = useSearchParams().toString();
 const currentSearch = search ? `?${search}` : '';
 const groups = navigationForRole(role);
 // The menu is open only for the page it was opened on, so navigating closes it without an effect.
 const pageKey = `${pathname}${currentSearch}`;
 const [openKey, setOpenKey] = useState<string | null>(null);
 const open = openKey === pageKey;
 const toggle = useRef<HTMLButtonElement>(null);
 const active = groups.flatMap((group) => group.items).find((item) => isWorkspaceNavigationActive(item.href, pathname, currentSearch));
 const onKeyDown = (event: ReactKeyboardEvent) => { if (open && event.key === 'Escape') { setOpenKey(null); toggle.current?.focus(); } };
 const menu = t('nav.menu');
 return <nav className="side" aria-label={t('nav.workspaceNavigation')} onKeyDown={onKeyDown}><button ref={toggle} type="button" className="side-toggle" aria-expanded={open} aria-controls="workspace-navigation-panel" aria-label={active ? `${menu}: ${tx(active.label)}` : menu} onClick={() => setOpenKey(open ? null : pageKey)}><span>{active ? tx(active.label) : menu}</span><ChevronDown aria-hidden="true"/></button><div id="workspace-navigation-panel" className="side-panel" data-open={open ? 'true' : 'false'}>{groups.map((group)=><div className="side-group" key={group.label}><span className="side-label">{tx(group.label)}</span>{group.items.map((item)=>{const Icon=icons[item.icon];return <Link key={item.href} href={item.href} onClick={() => setOpenKey(null)} aria-current={isWorkspaceNavigationActive(item.href, pathname, currentSearch)?'page':undefined}><Icon aria-hidden="true"/>{tx(item.label)}</Link>})}</div>)}</div></nav>;
}
