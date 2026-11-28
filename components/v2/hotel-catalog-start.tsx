'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, ChevronDown, Search, ScanBarcode, SearchX } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import { OPERATING_GROUPS, operatingCategory } from '@/lib/directory/operating-category';
import { addProductToRequestList, setRequestListQuantity, type RequestListItem } from '@/lib/procurement/request-list';

type Product = { id: string; name: string; sku: string; category: string; subcategory?: string | null; images: string[]; unitOfMeasure: string; unitPrice?: number | null; currency?: string; pricingMode?: string; minOrderQty?: number; rfqThresholdQty?: number | null; requestForQuote?: boolean; canBuyNow?: boolean };
type RfqResponse = { rfq?: unknown; rfqs?: unknown[]; error?: string; action?: string; message?: string };
type FixedPriceResponse = { order?: { orderNumber?: string; id?: string }; error?: string; message?: string; idempotent?: boolean };
const SUBCATEGORIES: Record<string, string[]> = {
  'Restaurants & bars': ['Food, beverage & kitchen operations', 'Kitchen equipment & food preparation', 'Table service, buffetware & bar supplies', 'Food packaging & disposables'],
  'Housekeeping & laundry': ['Cleaning tools & consumables', 'Linen, towels & textile care'],
  'Guest rooms & amenities': ['In-room amenities & replenishment', 'In-room equipment & replenishment'],
  'Engineering & maintenance': ['Building systems & replacement parts'],
  'Furniture, fixtures & outdoor': ['Rooms, lobby & outdoor furniture'],
  'Hotel services': ['Maintenance, compliance & specialist services'],
  'Safety & compliance': ['Inspection & protection'],
  'Hotel technology': ['Systems & audiovisual'],
  'Uniforms & workwear': ['Staff clothing'],
};

function Qty({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return <div className="qty-stepper compact" aria-label={`Quantity for ${label}`}>
    <button type="button" onClick={() => onChange(Math.max(1, value - 1))} aria-label={`Decrease ${label}`}>−</button>
    <span>{value}</span>
    <button type="button" onClick={() => onChange(value + 1)} aria-label={`Increase ${label}`}>+</button>
  </div>;
}

function ProductCard({ product, onAddRfq, onBuyNow, busy }: { product: Product; onAddRfq: (p: Product, qty: number) => void; onBuyNow: (p: Product, qty: number) => void; busy: boolean }) {
  const [qty, setQty] = useState(Math.max(1, product.minOrderQty ?? 1));
  const [failed, setFailed] = useState(false);
  const img = product.images[0];
  const fixed = product.canBuyNow && typeof product.unitPrice === 'number';
  const requiresRfqAtQty = fixed && product.pricingMode === 'HYBRID' && !!product.rfqThresholdQty && qty >= product.rfqThresholdQty;
  return <article className="card hv-catalog-card">
    <div className="hv-catalog-card-image">
      {img && !failed ? <img src={`${img}${img.includes('?') ? '&' : '?'}w=320`} alt={product.name} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <div className="hv-catalog-card-image-fallback">Image pending review</div>}
    </div>
    <div className="hv-catalog-card-body">
      <span className="pill">{fixed ? 'Listed price' : 'RFQ'}</span>
      <h3>{product.name}</h3>
      <p className="muted">{product.sku} · {product.unitOfMeasure}</p>
      {fixed ? <div className="hv-price"><strong>{Number(product.unitPrice).toLocaleString()} {product.currency || 'EGP'}</strong><small className="muted"> / {product.unitOfMeasure}</small></div> : <div className="hv-price"><strong>Request for quote</strong><small className="muted">Vendor confirms commercial terms</small></div>}
      {requiresRfqAtQty && <p className="muted hv-inline-note">Quantity {qty} meets RFQ threshold ({product.rfqThresholdQty}+). Request quote for this volume.</p>}
      <div className="hv-catalog-card-actions">
        <Qty value={qty} onChange={setQty} label={product.name} />
        {fixed && !requiresRfqAtQty
          ? <button type="button" className="btn btn-blue" disabled={busy} onClick={() => onBuyNow(product, qty)}>Buy now</button>
          : <button type="button" className="btn btn-blue" disabled={busy} onClick={() => onAddRfq(product, qty)}>{fixed ? 'Request quote' : 'Add to RFQ'}</button>}
        {fixed && !requiresRfqAtQty && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => onAddRfq(product, qty)}>Add to RFQ</button>}
      </div>
    </div>
  </article>;
}

export function HotelCatalogStart() {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [rfqList, setRfqList] = useState<RequestListItem[]>([]);
  const [cardQtyTick, setCardQtyTick] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const scanRef = useRef<HTMLInputElement | null>(null);

  async function load(nextQ = q) {
    setBusy(true);
    try {
      const p = await requestJson<{ products: Product[] }>(`/api/v2/marketplace?q=${encodeURIComponent(nextQ)}`);
      setProducts(p.products);
      setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load catalog.'); }
    finally { setBusy(false); }
  }

  useEffect(() => { void load(''); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = useMemo(() => (products ?? []).filter((p) => {
    const area = operatingCategory(p.category);
    if (group && area.group !== group) return false;
    if (subcategory && (area.subcategory ?? '') !== subcategory) return false;
    return true;
  }), [products, group, subcategory]);

  function addRfq(p: Product, quantity: number) {
    setRfqList((cur) => addProductToRequestList(cur, p, quantity));
    setMsg(`${p.name} added to RFQ list.`);
    setCardQtyTick((t) => t + 1);
  }

  async function createRfqs() {
    setBusy(true); setMsg(''); setError('');
    try {
      for (const item of rfqList) {
        await requestJson<RfqResponse>('/api/v2/rfq', { method: 'POST', headers: { 'x-idempotency-key': crypto.randomUUID() }, body: JSON.stringify({ productId: item.id, quantity: item.quantity }) });
      }
      setMsg(`${rfqList.length} RFQ request${rfqList.length === 1 ? '' : 's'} recorded.`);
      setRfqList([]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to create RFQ.'); }
    finally { setBusy(false); }
  }

  async function buyNow(p: Product, quantity: number) {
    setBusy(true); setMsg(''); setError('');
    try {
      const res = await requestJson<FixedPriceResponse>('/api/v2/orders/fixed-price', {
        method: 'POST',
        headers: { 'x-idempotency-key': crypto.randomUUID() },
        body: JSON.stringify({ productId: p.id, quantity }),
      });
      setMsg(res.order?.orderNumber ? `Fixed-price order ${res.order.orderNumber} created and sent for approval.` : 'Fixed-price order created and sent for approval.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to create fixed-price order.'); }
    finally { setBusy(false); }
  }

  function onPhotoSearch(file: File | null) {
    if (!file) return;
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    if (base) { setQ(base); void load(base); setMsg(`Searching by photo filename: ${base}. Mobile HOVIN can attach scanned/photo evidence directly.`); }
  }
  function onScan(file: File | null) {
    if (!file) return;
    const code = file.name.replace(/\.[^.]+$/, '').replace(/\D+/g, '').trim();
    if (code) { setQ(code); void load(code); setMsg(`Searching by scanned code ${code}. Mobile HOVIN scanner can add matched products to RFQ.`); }
  }

  const groups = OPERATING_GROUPS.filter((g) => SUBCATEGORIES[g]);

  return <section className="hv-catalog-shell">
    <div className="hv-catalog-layout">
      <aside className="hv-catalog-sidebar card" aria-label="Catalog categories">
        <div className="eyebrow">Categories</div>
        <h2>Browse by department</h2>
        <button type="button" className={`hv-cat-btn${!group ? ' is-active' : ''}`} onClick={() => { setGroup(''); setSubcategory(''); }}>All categories</button>
        {groups.map((g) => <div key={g} className="hv-cat-group">
          <button type="button" className={`hv-cat-btn${group === g ? ' is-active' : ''}`} onClick={() => { setGroup(group === g ? '' : g); setSubcategory(''); }}>
            <span>{g}</span><ChevronDown size={14} aria-hidden="true" />
          </button>
          {group === g && <div className="hv-subcats">{(SUBCATEGORIES[g] ?? []).map((s) => <button key={s} type="button" className={`hv-subcat-btn${subcategory === s ? ' is-active' : ''}`} onClick={() => setSubcategory(subcategory === s ? '' : s)}>{s}</button>)}</div>}
        </div>)}
      </aside>

      <div className="hv-catalog-main">
        <section className="card hv-catalog-search">
          <div><div className="eyebrow">Controlled sourcing</div><h1>Search supplies. Buy listed items or request quotes.</h1><p className="muted">Find verified hotel supplies by name, SKU, photo, or barcode. Buy vendor-listed prices immediately through the controlled order flow, or add items to an RFQ list for sealed quotes.</p></div>
          <div className="hv-search-row">
            <label className="hv-search-input"><Search size={16} aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search towels, housekeeping chemicals, SKU, or barcode..." onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void load(q); } }} /></label>
            <button type="button" className="btn btn-blue" onClick={() => void load(q)}>Search</button>
            <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}><Camera size={16} /> Photo</button>
            <button type="button" className="btn btn-ghost" onClick={() => scanRef.current?.click()}><ScanBarcode size={16} /> Scan code</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhotoSearch(e.target.files?.[0] ?? null)} />
            <input ref={scanRef} type="file" accept="image/*" hidden onChange={(e) => onScan(e.target.files?.[0] ?? null)} />
          </div>
          <div className="hv-hero-chips" aria-label="Quick categories">
            {groups.slice(0,6).map((g) => <button key={g} type="button" className={`btn ${group===g?'btn-blue':'btn-ghost'}`} onClick={()=>{setGroup(group===g?'':g); setSubcategory('');}}>{g}</button>)}
          </div>
          <div className="hv-search-filters">
            <label>Category<select value={group} onChange={(e) => { setGroup(e.target.value); setSubcategory(''); }}><option value="">All categories</option>{groups.map((g) => <option key={g} value={g}>{g}</option>)}</select></label>
            <label>Subcategory<select value={subcategory} onChange={(e) => setSubcategory(e.target.value)} disabled={!group}><option value="">{group ? 'All subcategories' : 'Select category first'}</option>{(SUBCATEGORIES[group] ?? []).map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
            <div className="hv-filter-note muted">Listed price = controlled direct purchase. RFQ = sealed vendor quotes. Photo/barcode upload supported; live HOVIN mobile scanning can add items directly.</div>
          </div>
        </section>

        {msg && <div className="workspace-status" role="status">{msg}</div>}
        {error && <div className="workspace-status" role="alert">{error} <button className="btn btn-ghost" onClick={() => void load()}>Retry</button></div>}

        <section className="card hv-rfq-list" aria-labelledby="rfq-list-title">
          <div><div className="eyebrow">RFQ list</div><h2 id="rfq-list-title">Items ready for controlled request</h2><p className="muted">Listed-price items can be bought now directly. RFQ items, or listed items you want negotiated at volume, can be collected here.</p></div>
          {rfqList.length ? <>
            <div className="hv-rfq-items">{rfqList.map((item) => <div key={item.id} className="hv-rfq-item"><div><strong>{item.name}</strong><small>{item.sku} · {item.unitOfMeasure}</small></div><Qty value={item.quantity} onChange={(n) => setRfqList((cur) => setRequestListQuantity(cur, item.id, n))} label={item.name} /><button type="button" className="btn btn-ghost" onClick={() => setRfqList((cur) => cur.filter((x) => x.id !== item.id))}>Remove</button></div>)}</div>
            <button type="button" className="btn btn-blue" disabled={busy} onClick={() => void createRfqs()}>{busy ? 'Creating RFQs…' : `Create ${rfqList.length} RFQ request${rfqList.length === 1 ? '' : 's'}`}</button>
          </> : <p className="muted">No RFQ items yet. Use “Buy now” for listed prices, or add items to RFQ for sealed quotes.</p>}
        </section>

        <section aria-label="Catalog products">
          <div className="workspace-section-heading"><div><span className="eyebrow">Catalog</span><h2>{group || 'All operating areas'}{subcategory ? ` / ${subcategory}` : ''}</h2></div><div className="muted">{visible.length} item{visible.length === 1 ? '' : 's'}</div></div>
          {products === null ? <div className="grid3" aria-busy="true">{[0,1,2,3,4,5].map((i) => <div key={i} className="card hv-catalog-skeleton" />)}</div>
          : visible.length === 0 ? <div className="card" style={{ padding: 28 }}><SearchX aria-hidden="true" /><h3>No catalog items match</h3><p className="muted">Try another search, clear filters, or use photo/scan search. You can also record a sourcing need from the full marketplace workspace.</p><Link href="/workspace/marketplace" className="btn btn-ghost">Open full sourcing workspace</Link></div>
          : <div className="grid3 hv-catalog-grid" key={cardQtyTick}>{visible.map((product) => <ProductCard key={product.id} product={product} onAddRfq={addRfq} onBuyNow={(p,qty)=>{void buyNow(p,qty);}} busy={busy} />)}</div>}
        </section>
      </div>
    </div>
  </section>;
}
