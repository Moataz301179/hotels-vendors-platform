'use client';

import Link from 'next/link';
import { commercialHandoffs } from '@/lib/procurement/commercial-controls';
import { useLanguage } from '@/lib/i18n/language-context';

export function BuyingPath() {
  const { tx } = useLanguage();
  return <ol className="buying-path" aria-label={tx('Controlled buying path')}>
    {commercialHandoffs.map((step, index) => <li key={step.action}><span>{index + 1}</span><strong><Link href={step.href}>{`${tx(step.role)}: ${tx(step.action)}`}</Link></strong><small>{tx(step.control)}</small></li>)}
  </ol>;
}
