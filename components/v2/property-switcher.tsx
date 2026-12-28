'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';

interface PropertySummary { id: string; name: string; city: string | null; roomCount: number | null }
interface PropertiesResponse { properties: PropertySummary[] }

/**
 * Property switcher — a thin dropdown of the canonical properties the actor
 * may act on (GET /api/v2/properties). A portfolio actor with multiple
 * properties sees a picker; a single-property actor sees the property name.
 * Carriers and funders never see it.
 */
export function PropertySwitcher() {
  const { t, tx } = useLanguage();
  const [properties, setProperties] = useState<PropertySummary[] | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    requestJson<PropertiesResponse>('/api/v2/properties')
      .then((result) => { if (active && Array.isArray(result.properties)) setProperties(result.properties); })
      .catch(() => { if (active) setProperties(null); });
    return () => { active = false; };
  }, []);

  if (!properties || properties.length === 0) return null;
  const switchable = properties.length > 1;
  const current = properties.length === 1 ? properties[0] : null;

  if (!switchable) {
    return <div className="property-switcher-static" aria-label={tx('Active property')}>
      <span>{tx('Property')}</span><strong>{current!.name}</strong>{current!.city ? <span>{current!.city}</span> : null}{current!.roomCount != null ? <span>{current!.roomCount} rooms</span> : null}
    </div>;
  }

  return <div className="property-switcher">
    <button type="button" className="property-switcher-toggle" aria-expanded={open} onClick={() => setOpen(open ? false : true)}>
      <span>{tx('Property')}</span><strong>{t('nav.workspaceNavigation')}</strong><span aria-hidden="true">▾</span>
    </button>
    {open ? <ul className="property-switcher-list" role="listbox">
      {properties.map(property => (
        <li key={property.id}>
          <Link href={`/properties/${encodeURIComponent(property.id)}/requirements`} onClick={() => setOpen(false)} role="option" aria-selected={false}>
            <strong>{property.name}</strong><span>{property.city ?? ''}{property.roomCount != null ? `${property.city ? ' · ' : ''}${property.roomCount} rooms` : ''}</span>
          </Link>
        </li>
      ))}
    </ul> : null}
  </div>;
}
