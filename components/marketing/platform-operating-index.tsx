'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Database, ImageOff, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '@/components/theme/theme-provider';
import type { SupplierVisual } from '@/lib/registry/supplier-visuals';

export type PlatformDirectoryRecord = {
  id: string;
  name: string;
  itemType: string;
  category: string;
  subcategory: string | null;
  unitOfMeasure: string | null;
  image: string | null;
  imageSource: 'directory' | 'fallback' | 'specification';
};

export type PlatformOperatingArea = {
  id: string;
  index: string;
  title: string;
  description: string;
  count: number;
  records: PlatformDirectoryRecord[];
  visuals: SupplierVisual[];
};

export function PlatformOperatingIndex({ areas, totalRecords, databaseAvailable }: {
  areas: PlatformOperatingArea[];
  totalRecords: number;
  databaseAvailable: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const { mode, toggleMode } = useTheme();
  const safeIndex = Math.min(activeIndex, Math.max(0, areas.length - 1));
  const activeArea = areas[safeIndex] ?? null;
  const leadRecord = activeArea?.records.find((record) => record.image) ?? activeArea?.records[0] ?? null;
  const activeSupplierVisual = activeArea?.visuals[0] ?? null;
  const previewImage = leadRecord?.image ?? activeSupplierVisual?.images[0] ?? null;
  const previewSource = leadRecord?.imageSource === 'directory' ? 'Directory media' : activeSupplierVisual ? activeSupplierVisual.name : null;
  const nextMode = mode === 'light' ? 'dark' : 'light';

  return <section className="hv-arch-hero" aria-labelledby="platform-title">
    <div className="shell hv-arch-grid">
      <div className="hv-arch-primary">
        <div className="hv-arch-kicker-row">
          <p className="hv-arch-kicker">PLATFORM / OPERATING ARCHITECTURE</p>
          <button type="button" className="hv-arch-theme" onClick={toggleMode} aria-label={`Use ${nextMode} theme`}>
            {mode === 'light' ? <Moon size={14} aria-hidden="true" /> : <Sun size={14} aria-hidden="true" />}
            <span>{mode === 'light' ? 'Dark' : 'Light'}</span>
          </button>
        </div>

        <h1 id="platform-title">Seven operating areas. One accountable chain.</h1>
        <p className="hv-arch-lead">Requirements move from reviewed specifications to an authorized action without losing the record, the owner or the evidence.</p>
        <div className="hv-arch-actions">
          <Link href="/register" className="btn btn-blue">Join the network <ArrowRight size={15} aria-hidden="true" /></Link>
          <Link href="/marketplace" className="hv-arch-text-link">Open the live catalogue <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>

        <div className="hv-arch-preview" aria-live="polite">
          <div className="hv-arch-preview-media">
            {previewImage ? (
              // Database media can live on an approved external host, so the browser loads the reviewed URL directly.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewImage} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            ) : (
              <div className="hv-arch-specification">
                <ImageOff size={24} aria-hidden="true" />
                <span>{leadRecord?.category.replaceAll('_', ' ') ?? 'Reviewed record'}</span>
                <strong>{leadRecord?.unitOfMeasure ?? 'Specification'}</strong>
              </div>
            )}
            <span className="hv-arch-preview-index">{activeArea?.index ?? '00'} / 07</span>
            {previewSource ? <span className="hv-arch-preview-source">{leadRecord?.imageSource === 'directory' ? <Database size={12} aria-hidden="true" /> : null}{previewSource}</span> : null}
          </div>

          <div className="hv-arch-preview-body">
            <div className="hv-arch-preview-head">
              <div>
                <span>Selected area</span>
                <h2>{activeArea?.title ?? 'Operating preview'}</h2>
              </div>
              <strong>{activeArea?.count ?? 0}<small> records</small></strong>
            </div>
            <p>{activeArea?.description ?? 'Choose an operating area to inspect reviewed records.'}</p>
            <div className="hv-arch-records">
              {activeArea?.records.length ? activeArea.records.slice(0, 3).map((record) => (
                <Link href={`/marketplace/${record.id}`} key={record.id}>
                  <span>{record.name}</span>
                  <small>{record.unitOfMeasure ?? record.subcategory ?? record.category.replaceAll('_', ' ')}</small>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              )) : <p className="hv-arch-no-records">No reviewed records are published in this area yet.</p>}
            </div>
          </div>
        </div>
      </div>

      <aside className="hv-arch-index" aria-label="Seven operating areas">
        <header className="hv-arch-index-head">
          <span>Operating index</span>
          <span>{databaseAvailable ? `${totalRecords} live records` : 'Directory unavailable'}</span>
        </header>
        <div className="hv-arch-index-list">
          {areas.map((area, index) => <button
            type="button"
            key={area.id}
            className={index === safeIndex ? 'is-active' : ''}
            aria-pressed={index === safeIndex}
            onMouseEnter={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
            onClick={() => setActiveIndex(index)}
          >
            <span className="hv-arch-index-number">{area.index}</span>
            <span className="hv-arch-index-name">
              <strong>{area.title}</strong>
              <small>{area.visuals.length ? `${area.visuals.length} authenticated supplier visuals` : 'Specification records only'}</small>
            </span>
            <span className="hv-arch-index-count">{area.count}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>)}
        </div>
        <p className="hv-arch-index-note">Hover, focus or select an area. Preview data comes from published DirectoryProfile records only.</p>
      </aside>
    </div>
  </section>;
}
