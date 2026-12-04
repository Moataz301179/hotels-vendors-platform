'use client';
import Link from 'next/link';
import {useState} from 'react';
import {usePathname, useSearchParams} from 'next/navigation';
import { BarChart3, BriefcaseBusiness, Building2, ChartNoAxesCombined, ClipboardCheck, FileCheck2, Handshake, House, Landmark, PackageCheck, Route, ScanSearch, Search, ShieldCheck, SlidersHorizontal, type LucideIcon } from 'lucide-react';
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
 const pathname=usePathname();
 const search = useSearchParams().toString();
 const [mobileOpen,setMobileOpen]=useState(false);
 const currentSearch = search ? `?${search}` : '';
 const activeHref = activeWorkspaceHref(navigationForRole(role).flatMap((group) => group.items.map((item) => item.href)), pathname, currentSearch);
 return <nav className={`side${mobileOpen?' side-open':''}`} aria-label="Workspace navigation"><button type="button" className="side-mobile-toggle" aria-expanded={mobileOpen} onClick={()=>setMobileOpen(open=>!open)}>{mobileOpen?'Close menu':'Workspace menu'}</button>{navigationForRole(role).map((group)=><div className="side-group" key={group.label}><span className="side-label">{group.label}</span>{group.items.map((item)=>{const Icon=icons[item.icon];return <Link key={item.href} href={item.href} aria-current={item.href === activeHref?'page':undefined}><Icon aria-hidden="true"/>{item.label}</Link>})}</div>)}</nav>;
}
