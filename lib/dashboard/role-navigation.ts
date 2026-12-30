export type WorkspaceRole = 'HOTEL' | 'SUPPLIER' | 'SHIPPING' | 'FACTORING' | 'ADMIN';

export type NavigationIcon = 'home' | 'search' | 'approval' | 'receipt' | 'insights' | 'planning' | 'funding' | 'catalogue' | 'fulfilment' | 'invoice' | 'carrier' | 'handoff' | 'evidence' | 'governance' | 'audit' | 'security' | 'profile' | 'readiness';
export type NavigationItem = { href: string; label: string; icon: NavigationIcon; detail?: string };
export type NavigationGroup = { label: string; items: NavigationItem[] };

const sharedAccount: NavigationItem[] = [
  { href: '/account', label: 'Account', icon: 'profile' },
  { href: '/onboarding', label: 'Organization profile', icon: 'profile' },
  { href: '/onboarding/readiness', label: 'Financing readiness', icon: 'readiness' },
  { href: '/security', label: 'Security & access', icon: 'security' },
];

const navigation: Record<WorkspaceRole, NavigationGroup[]> = {
  HOTEL: [
    { label: 'Hotel operations', items: [{ href: '/dashboard', label: 'Today', icon: 'home' }, { href: '/workspace/marketplace', label: 'Source supplies', icon: 'search' }, { href: '/orders?view=approval', label: 'Approvals', icon: 'approval' }, { href: '/orders?view=receiving', label: 'Receiving', icon: 'receipt' }] },
    { label: 'Finance and control', items: [{ href: '/invoices', label: 'Invoices', icon: 'invoice' }, { href: '/payables', label: 'Accounts payable', icon: 'funding' }, { href: '/funding', label: 'Funding records', icon: 'funding' }, { href: '/cashflow', label: 'Cashflow', icon: 'insights' }] },
    { label: 'Plan and control', items: [{ href: '/solver', label: 'Solver decisions', icon: 'insights' }, { href: '/properties', label: 'Properties', icon: 'planning' }, { href: '/intelligence', label: 'Market Compass', icon: 'insights' }, { href: '/connections', label: 'Connections & Data', icon: 'catalogue' }, { href: '/hotel/integration', label: 'Hotel system integration', icon: 'evidence' }, { href: '/demand-aggregation', label: 'Volume planning', icon: 'planning' }] },
    { label: 'Organization', items: [{ href: '/activity', label: 'Activity & audit', icon: 'audit' }, ...sharedAccount] },
  ],
  SUPPLIER: [
    { label: 'Vendor operations', items: [{ href: '/dashboard', label: 'Today', icon: 'home' }, { href: '/suppliers', label: 'Catalogue & stock', icon: 'catalogue' }, { href: '/orders', label: 'Order fulfilment', icon: 'fulfilment' }] },
    { label: 'Documents', items: [{ href: '/invoices', label: 'Invoices', icon: 'invoice' }, { href: '/eta-compliance', label: 'ETA records', icon: 'invoice' }, { href: '/funding', label: 'Funding records', icon: 'funding' }] },
    { label: 'Organization', items: [{ href: '/activity', label: 'Activity & audit', icon: 'audit' }, ...sharedAccount] },
  ],
  SHIPPING: [
    { label: 'Carrier operations', items: [{ href: '/dashboard', label: 'Today', icon: 'home' }, { href: '/carrier', label: 'Delivery tasks', icon: 'carrier' }, { href: '/carrier/handoff', label: 'Handoff records', icon: 'handoff' }] },
    { label: 'Organization', items: sharedAccount },
  ],
  FACTORING: [
    { label: 'Funder operations', items: [{ href: '/dashboard', label: 'Today', icon: 'home' }, { href: '/funding', label: 'Funding records', icon: 'funding' }, { href: '/funding/evidence', label: 'Evidence', icon: 'evidence' }] },
    { label: 'Organization', items: sharedAccount },
  ],
  ADMIN: [
    { label: 'Network controls', items: [{ href: '/dashboard', label: 'Control overview', icon: 'home' }, { href: '/solver', label: 'Solver decisions', icon: 'insights' }, { href: '/properties', label: 'Properties & pilot packs', icon: 'planning' }, { href: '/admin?mode=operations', label: 'Orders & operations', icon: 'approval' }, { href: '/admin', label: 'Access & governance', icon: 'governance' }, { href: '/admin?mode=register', label: 'Contracting register', icon: 'catalogue' }, { href: '/audit', label: 'Audit trail', icon: 'audit' }, { href: '/funding/network', label: 'Funder network register', icon: 'evidence' }] },
    { label: 'Finance', items: [{ href: '/invoices', label: 'Invoices', icon: 'invoice' }, { href: '/payables', label: 'Accounts payable', icon: 'funding' }, { href: '/cashflow', label: 'Cashflow', icon: 'insights' }] },
    { label: 'Organization', items: [{ href: '/account', label: 'Account', icon: 'profile' }, { href: '/security', label: 'Security & access', icon: 'security' }] },
  ],
};

export function workspaceRole(role: string): WorkspaceRole | null {
  return role in navigation ? role as WorkspaceRole : null;
}

export function navigationForRole(role: string): NavigationGroup[] {
  return workspaceRole(role) ? navigation[role as WorkspaceRole] : [{ label: 'Workspace', items: [{ href: '/dashboard', label: 'Today', icon: 'home' }, ...sharedAccount] }];
}

export function roleDisplayName(role: string): string {
  return ({ HOTEL: 'Hotel', SUPPLIER: 'Vendor', SHIPPING: 'Carrier', FACTORING: 'Funder', ADMIN: 'Administrator' } as Record<string, string>)[role] ?? 'Workspace';
}
