'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';
import type { SupplierWork } from '@/lib/dashboard/supplier-work';

export function SupplierDashboard({ work }: { work: SupplierWork }) {
  const { tx } = useLanguage();
  return <div className="role-dashboard ops-console" data-role="supplier">
    <header className="role-dashboard-hero"><div><span className="eyebrow">{tx('Vendor workspace')}</span><h1>{tx('Supplier work today')}</h1></div></header>
    <nav className="ops-workboard" aria-label={tx('Supplier operations')}>
      {work.bound && <><Link href="/suppliers">{tx('Catalogue and verification')}</Link><Link href="/suppliers/stock">{tx('Private stock')}</Link></>}
      <Link href={work.bound ? '/account' : '/onboarding'}>{tx(work.bound ? 'Account details' : 'Complete profile')}</Link>
    </nav>
    {(['rfq', 'order'] as const).map(kind => {
      const tasks = work.items.filter(item => item.kind === kind);
      const blocked = kind === 'rfq' ? work.rfqBlock : work.orderBlock;
      return <section className="card action-queue" key={kind}>
        <h2>{tx(kind === 'rfq' ? 'RFQs awaiting your response' : 'Orders awaiting your action')}{!blocked && ' (' + tasks.length + ')'}</h2>
        {blocked ? <p>{tx(blocked)}</p> : tasks.length ? <ul className="action-queue-list">
          {tasks.map(task => <li key={task.id}><Link className="action-queue-item" href={task.href}><strong>{task.title}</strong> {tx(task.reason)}</Link></li>)}
        </ul> : <p>{tx(kind === 'rfq' ? 'No RFQs need your response.' : 'No orders need your action.')}</p>}
      </section>;
    })}
  </div>;
}
