'use client';

import { useLanguage } from '@/lib/i18n/language-context';

/** Client boundary for translating static strings from server components via the existing exact-phrase map. */
export function Tx({ text }: { text: string }) {
  const { tx } = useLanguage();
  return <>{tx(text)}</>;
}
