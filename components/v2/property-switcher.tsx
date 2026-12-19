'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';

interface PropertySummary { id: string; name: string; city: string; roomCount: number | null; tier: string; status: string }
interface PropertiesContext { properties: PropertySummary[]; activeHotelId: string | null; switchable: boolean }

/**
 * Property switcher — a thin dropdown of the properties the actor may act on.
 * A portfolio actor with multiple properties sees a picker; a single-property
 * actor sees the property name (not a picker). Carriers and funders never
 * see it.
 */
export function PropertySwitcher() {
  const { t, tx } = useLanguage();
  const [state, setState] = useState<PropertiesContext | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    requestJson<PropertiesContext>('/api/v2/properties')
      .then((context) => { if (active && context.properties.length > 0) setState(context); })
      .catch(() => { if (active) setState(null); });
    return () => { active = false; };
  }, []);

  if (!state) return null;
  const single = state.properties.length === 1 ? state.properties[0] : null;
  const current = single ?? state.properties.find(p => p.id === state.activeHotelId) ?? null;
  if (!state.switchable && !current) return null;

  if (!state.switchable) {
    if (!current || state.properties.length === 0) return null;
    return <div className="property-switcher-static" aria-label={tx('Active property')}>
      <span>{tx('Property')}</span><strong>{current.name}</strong><span>{current.city}</span>{current.roomCount != null ? <span>{current.roomCount} rooms</span> : null}
    </div>;
  }

  return <div className="property-switcher">
    <button type="button" className="property-switcher-toggle" aria-expanded={open} onClick={() => setOpen(open ? false : true)}>
      <span>{tx('Property')}</span><strong>{current?.name ?? t('nav.workspaceNavigation')}</strong><span aria-hidden="true">▾</span>
    </button>
    {open ? <ul className="property-switcher-list" role="listbox">
      {state.properties.map(property => (
        <li key={property.id}>
          <Link href={`/orders?view=approval&hotelId=${encodeURIComponent(property.id)}`} onClick={() => setOpen(false)} role="option" aria-selected={property.id === state.activeHotelId}>
            <strong>{property.name}</strong><span>{property.city} · {property.tier}{property.roomCount != null ? ` · ${property.roomCount} rooms` : ''}</span>
          </Link>
        </li>
      ))}
    </ul> : null}
  </div>;
}
