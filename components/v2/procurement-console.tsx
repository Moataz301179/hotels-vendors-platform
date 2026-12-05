'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Search, SearchX } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import { addProductToRequestList, persistRequestList, readRequestList, removeRecordedRequestListItems, setRequestListQuantity, type RequestListItem } from '@/lib/procurement/request-list';
import { OPERATING_GROUPS, productOperatingCategory } from '@/lib/directory/operating-category';
import { ProcurementAssistant } from './procurement-assistant';

type Product = { id: string; name: string; sku: string; category: string; subcategory: string | null; images: string[]; unitOfMeasure: string; requestForQuote: boolean };
type Quote = { id: string; reference: string; quantity: number; currency: string; validUntil: string | null; rfq: { id: string; requestedQty: number; status: string; responseDeadline?: string | null; supplierGrantCount?: number; product: { id: string; name: string; sku: string; unitOfMeasure: string } | null }; cost: { productCost: number | null; deliveryCost: number | null; taxCost: number | null; totalCost: number | null; totalCostState: 'KNOWN' | 'INCOMPLETE' } };
type SourcingRequirement = { id: string; itemName: string | null; unitOfMeasure: string | null; requestedQty: number; status: string; matchingStatus: string; deliveryLocation: string | null; createdAt: string };
type MarketOffer = { reference: string; productName: string; unitPrice?: number | null; currency?: string; packSize?: string; leadTimeDays?: number | null };
type MarketCompareResponse = { comparison: { offers: MarketOffer[] } };
type CatalogueReference = { id: string; name: string; category: string; subcategory: string | null; unitOfMeasure: string | null; purchaseUnit: string | null };
type DirectoryResponse = { profiles: CatalogueReference[] };
type WorkbenchPanel = 'catalogue' | 'responses';

/** Visual operating-area tiles. Only tracked product-family photographs. */
const AREA_TILES: Record<string, { image: string }> = {
  'Restaurants & bars': { image: '/catalog/gastronorm-pan.jpg' },
  'Housekeeping & laundry': { image: '/catalog/cleaning-supplies.jpg' },
  'Guest rooms & amenities': { image: '/catalog/guest-amenities.jpg' },
  'Engineering & maintenance': { image: '/catalog/electrical-fixture.jpg' },
  'Furniture, fixtures & outdoor': { image: '/catalog/lobby-armchair.jpg' },
  'Hotel services': { image: '/catalog/facility-service.jpg' },
  'Safety & compliance': { image: '/catalog/fire-extinguisher.jpg' },
  'Hotel technology': { image: '/catalog/guest-tv.jpg' },
  'Uniforms & workwear': { image: '/catalog/chef-uniform.jpg' },
};

/** Technical or complex scopes get a longer response window by default. */
const TECHNICAL_GROUPS = new Set(['Engineering & maintenance', 'Furniture, fixtures & outdoor']);

const PRODUCT_IMAGE_HEIGHT = 'clamp(100px, 12vw, 150px)';

function ProductVisual({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);
  const image = product.images[0];
  const frame: React.CSSProperties = {
    height: PRODUCT_IMAGE_HEIGHT,
    display: 'grid',
    placeItems: 'center',
    background: '#f2f5f7',
    borderBottom: '1px solid #e2e8ea',
    overflow: 'hidden',
  };
  // A supplier can publish a file that carries no picture at all: a flat colour or a
  // blank frame. Showing that as the product image reads as a broken asset, so the
  // card falls back to the same honest label it uses when no image exists.
  function inspect(loaded: HTMLImageElement) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.drawImage(loaded, 0, 0, 32, 32);
      const { data } = context.getImageData(0, 0, 32, 32);
      let min = 255;
      let max = 0;
      for (let i = 0; i < data.length; i += 4) {
        const luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (luma < min) min = luma;
        if (luma > max) max = luma;
      }
      if (max - min < 6) setFailed(true);
    } catch {
      // A cross-origin or unreadable image is left as it is.
    }
  }
  if (!image || failed) return <div aria-label="Product image unavailable" style={{ ...frame, color: '#5f6b73', fontSize: 11, lineHeight: 1.5, padding: 12, textAlign: 'center' }}>Image pending review</div>;
  return (
    <div style={frame}>
      <img
        src={`${image}?w=320`}
        alt={product.name}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        onLoad={(event) => inspect(event.currentTarget)}
        style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain', padding: 8 }}
      />
    </div>
  );
}

function QuantityStepper({ value, onChange, label, compact }: { value: number; onChange: (next: number) => void; label: string; compact?: boolean }) {
  return <div className={compact ? 'qty-stepper compact' : 'qty-stepper'} aria-label={`Quantity for ${label}`}>
    <button type="button" onClick={() => onChange(Math.max(1, value - 1))} aria-label={`Decrease ${label} quantity`}>−</button>
    <span>{value}</span>
    <button type="button" onClick={() => onChange(value + 1)} aria-label={`Increase ${label} quantity`}>+</button>
  </div>;
}

export function ProcurementConsole() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [requirements, setRequirements] = useState<SourcingRequirement[]>([]);
  const [q, setQ] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [qty, setQty] = useState(1);
  const [requirement, setRequirement] = useState({ itemName: '', unitOfMeasure: 'piece', quantity: 1, deliveryLocation: '', responseWindowHours: 24, notes: '', catalogReferenceId: '' });
  const [selectedReference, setSelectedReference] = useState<CatalogueReference | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [marketOffers, setMarketOffers] = useState<MarketOffer[]>([]);
  const [requestList, setRequestList] = useState<RequestListItem[]>([]);
  const [references, setReferences] = useState<CatalogueReference[]>([]);
  const [activePanel, setActivePanel] = useState<WorkbenchPanel>('catalogue');
  const [cardQty, setCardQty] = useState<Record<string, number>>({});
  const [needOpen, setNeedOpen] = useState(false);
  const [windowHours, setWindowHours] = useState(24);
  const [earlyReason, setEarlyReason] = useState('');
  const requirementSubmissionKey = useRef<string | null>(null);
  const requestListRef = useRef<HTMLElement | null>(null);
  const requestListLoaded = useRef(false);
  useEffect(() => { setRequestList(readRequestList()); requestListLoaded.current = true; }, []);
  useEffect(() => { if (requestListLoaded.current) persistRequestList(requestList); }, [requestList]);

  async function load() {
    setBusy(true);
    try {
      const [p, c, r] = await Promise.all([
        requestJson<{ products: Product[] }>('/api/v2/marketplace?q=' + encodeURIComponent(q)),
        requestJson<{ quotes: Quote[] }>('/api/v2/quotes'),
        requestJson<{ rfqs: SourcingRequirement[] }>('/api/v2/rfq'),
      ]);
      setProducts(p.products); setQuotes(c.quotes); setRequirements(r.rfqs); setError('');
    } catch (loadError) { setError((loadError as Error).message); } finally { setBusy(false); }
  }

  useEffect(() => {
    let active = true;
    requestJson<DirectoryResponse>('/api/v2/directory').then((directory) => { if (active) setReferences(directory.profiles); }).catch(() => { if (active) setReferences([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URL(window.location.href).searchParams;
    const initialProduct = params.get('product') ?? '';
    const initialCategory = params.get('category') ?? '';
    const catalogReferenceId = params.get('catalogReference')?.trim() ?? '';
    Promise.all([
      requestJson<{ products: Product[] }>('/api/v2/marketplace?q=' + encodeURIComponent(initialProduct)),
      requestJson<{ quotes: Quote[] }>('/api/v2/quotes'),
      requestJson<{ rfqs: SourcingRequirement[] }>('/api/v2/rfq'),
      catalogReferenceId
        ? requestJson<DirectoryResponse>('/api/v2/directory?id=' + encodeURIComponent(catalogReferenceId))
        : Promise.resolve({ profiles: [] }),
    ]).then(([p, c, r, directory]) => {
      if (!active) return;
      setQ(initialProduct);
      if (initialCategory) setSelectedCategory(initialCategory);
      setProducts(p.products); setQuotes(c.quotes); setRequirements(r.rfqs);
      const reference = directory.profiles[0] ?? null;
      if (reference) {
        setSelectedReference(reference);
        setRequirement((current) => ({ ...current, catalogReferenceId: reference.id, itemName: reference.name, unitOfMeasure: reference.purchaseUnit ?? reference.unitOfMeasure ?? current.unitOfMeasure }));
        setNeedOpen(true);
      } else if (catalogReferenceId) {
        setError('That catalogue reference is no longer available. You can still record a new controlled requirement.');
      }
    }).catch((loadError) => { if (active) setError((loadError as Error).message); });
    return () => { active = false; };
  }, []);

  async function compare() {
    setBusy(true); setMarketOffers([]); setError('');
    try {
      const result = await requestJson<MarketCompareResponse>('/api/v2/marketplace/compare', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q, quantity: qty }) });
      setMarketOffers(result.comparison.offers);
      if (!result.comparison.offers.length) setMsg('No comparable public observations matched. Nothing was invented.');
    } catch (compareError) { setError((compareError as Error).message); } finally { setBusy(false); }
  }

  async function act(url: string, body: object, kind: 'rfq' | 'order') {
    setBusy(true); setMsg('');
    try {
      const result = await requestJson<{ order?: { orderNumber: string } }>(url, { method: 'POST', headers: kind === 'rfq' ? { 'content-type': 'application/json', 'x-idempotency-key': crypto.randomUUID() } : { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      setMsg(kind === 'rfq' ? 'Sealed sourcing request recorded. Comparable terms appear after vendors respond or the response window closes.' : `Order ${result.order?.orderNumber} recorded for approval.`);
      await load();
    } catch (actionError) { setMsg((actionError as Error).message); } finally { setBusy(false); }
  }

  async function submitRequirement(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMsg('');
    try {
      const { catalogReferenceId, ...requirementFields } = requirement;
      const idempotencyKey = requirementSubmissionKey.current ?? crypto.randomUUID();
      requirementSubmissionKey.current = idempotencyKey;
      await requestJson('/api/v2/rfq', { method: 'POST', headers: { 'content-type': 'application/json', 'x-idempotency-key': idempotencyKey }, body: JSON.stringify(catalogReferenceId ? { ...requirementFields, catalogReferenceId } : requirementFields) });
      requirementSubmissionKey.current = null;
      setRequirement({ itemName: '', unitOfMeasure: 'piece', quantity: 1, deliveryLocation: '', responseWindowHours: 24, notes: '', catalogReferenceId: '' });
      setSelectedReference(null);
      setMsg('Requirement recorded in the sealed sourcing queue. It is not sent to an unverified vendor.'); await load();
    } catch (submitError) { setError((submitError as Error).message); } finally { setBusy(false); }
  }

  function addToRequestList(product: Product) {
    const quantity = Math.max(1, Number(cardQty[product.id] ?? 1));
    setRequestList((current) => addProductToRequestList(current, product, quantity));
    setMsg(`${product.name} was added to your request list.`);
  }

  async function submitRequestList() {
    if (!requestList.length) return;
    setBusy(true); setError(''); setMsg('');
    const recordedProductIds: string[] = [];
    const submissionItems = requestList.map((item) => item.idempotencyKey ? item : { ...item, idempotencyKey: crypto.randomUUID() });
    setRequestList(submissionItems);
    try {
      for (const item of submissionItems) {
        await requestJson('/api/v2/rfq', {
          method: 'POST', headers: { 'content-type': 'application/json', 'x-idempotency-key': item.idempotencyKey! }, body: JSON.stringify({ productId: item.id, quantity: item.quantity, responseWindowHours: windowHours }),
        });
        recordedProductIds.push(item.id);
      }
      setRequestList((current) => removeRecordedRequestListItems(current, recordedProductIds));
      setMsg('Your sealed sourcing requests were recorded. Commercial responses appear here after they are received.');
      await load();
    } catch (submitError) {
      if (recordedProductIds.length) {
        setRequestList((current) => removeRecordedRequestListItems(current, recordedProductIds));
        setError(`${recordedProductIds.length} request${recordedProductIds.length === 1 ? '' : 's'} were recorded. The remaining selections stayed in your list so they are not submitted twice.`);
        await load();
      } else {
        setError(submitError instanceof Error ? submitError.message : 'Unable to record one or more sourcing requests.');
      }
    } finally { setBusy(false); }
  }

  const availableCategories = useMemo(() => [...new Set((products ?? []).map((product) => productOperatingCategory(product).code))].sort(), [products]);
  // An operating-area tile selects a group name, while a product carries a recorded
  // category code. Compare both, or every area tile looks like an empty catalogue.
  const visibleProducts = useMemo(() => products?.filter((product) => !selectedCategory || productOperatingCategory(product).code === selectedCategory || productOperatingCategory(product).group === selectedCategory), [products, selectedCategory]);
  const queuedRequirements = requirements.filter((item) => ['PENDING', 'QUEUED', 'QUOTED'].includes(item.status)).length;
  const earlyCandidate = quotes.find((quote) => quote.rfq.status === 'QUOTED' && Boolean(quote.rfq.responseDeadline) && new Date(quote.rfq.responseDeadline as string) > new Date() && (quote.rfq.supplierGrantCount ?? 0) === 1 && quote.cost.totalCost !== null && (!quote.validUntil || new Date(quote.validUntil) > new Date())) ?? null;
  const approvalReady = quotes.filter((quote) => quote.rfq.status === 'QUOTED' && !(quote.rfq.responseDeadline && new Date(quote.rfq.responseDeadline) > new Date()) && quote.cost.totalCost !== null).length;

  function chooseArea(group: string) {
    const next = selectedCategory === group ? '' : group;
    setSelectedCategory(next);
    if (next) {
      setRequirement((current) => ({
        ...current,
        itemName: '', catalogReferenceId: '',
        unitOfMeasure: 'piece',
        responseWindowHours: TECHNICAL_GROUPS.has(next) ? 72 : 24,
      }));
      setSelectedReference(null);
    }
  }

  function pickReference(reference: CatalogueReference) {
    setSelectedReference(reference);
    setRequirement((current) => ({ ...current, itemName: reference.name, unitOfMeasure: reference.unitOfMeasure || 'piece', catalogReferenceId: reference.id }));
    setNeedOpen(true);
  }

  const activeGroup = selectedCategory ? AREA_TILES[selectedCategory] : null;

  return <section style={{ marginTop: 28 }}>
    <ProcurementAssistant />
    <div className="workbench-statusrow">
      <Link className="workbench-status-pill" href="/orders?view=receiving"><strong>Receiving queue</strong><span>Confirm quantities and attach evidence</span></Link>
      <button type="button" className="workbench-status-pill" onClick={() => setActivePanel('catalogue')}><strong>Sourcing queue</strong><span>{queuedRequirements} in controlled sourcing</span></button>
      <button type="button" className={`workbench-status-pill${approvalReady || earlyCandidate ? ' with-count' : ''}`} onClick={() => setActivePanel('responses')}><strong>Approval review</strong><span>{approvalReady ? `${approvalReady} ready for decision` : earlyCandidate ? '1 response waiting' : 'No responses ready yet'}</span></button>
    </div>
    {(error || msg) && <div className="workspace-status" role={error ? 'alert' : 'status'}>{error || msg}{error && <button className="btn btn-ghost" onClick={() => void load()}>Retry</button>}</div>}
    {activePanel === 'catalogue' && <>
    <section className="card procurement-hero" aria-labelledby="catalog-hero-title">
      <div className="procurement-hero-copy">
        <span className="eyebrow">Catalogue</span>
        <h2 id="catalog-hero-title">Find the product. Add it once. Send one request.</h2>
        <p className="muted">Browse by operating area or search by name. Commercial terms and Vendor identity stay sealed until vendors respond.</p>
      </div>
      <form className="procurement-search" onSubmit={(event) => { event.preventDefault(); void load(); }} role="search">
        <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search by product name or SKU" aria-label="Search catalog" />
        <input type="number" min={1} step={1} value={qty} onChange={(event) => setQty(Number(event.target.value))} aria-label="Search quantity for comparison" className="procurement-search-qty" />
        <button className="btn btn-blue" disabled={busy} aria-label="Search catalog"><Search size={16} aria-hidden="true"/>Search</button>
        {q.trim().length >= 2 && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void compare()}>Compare market references</button>}
      </form>
    </section>


    <section className="workspace-catalog-browse" aria-label="Browse the catalogue by operating area">
      <div><span className="eyebrow">Shop by area</span><h2>Where is the product going?</h2></div>
      <div className="area-tile-grid">
        <button type="button" className={`area-tile${!selectedCategory ? ' is-active' : ''}`} onClick={() => chooseArea(selectedCategory)} aria-pressed={!selectedCategory}>
          <span className="area-tile-face" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 7h16M4 12h16M4 17h10"/></svg></span>
          <strong>All areas</strong><small>Everything reviewed</small>
        </button>
        {OPERATING_GROUPS.map((group) => {
          const tile = AREA_TILES[group];
          const active = selectedCategory === group;
          return <button type="button" key={group} className={`area-tile${active ? ' is-active' : ''}`} onClick={() => chooseArea(group)} aria-pressed={active}>
            <span className="area-tile-face" aria-hidden="true" style={tile ? { backgroundImage: `url(${tile.image})` } : undefined}></span>
            <strong>{group}</strong>
            <small>{active ? 'Selected' : 'Browse'}</small>
          </button>;
        })}
      </div>
      {(selectedCategory || q.trim().length >= 2) && <div className="workspace-filter-chips" style={{ marginTop: 12 }}>
        {selectedCategory && <button type="button" className="btn btn-blue" onClick={() => chooseArea(selectedCategory)} aria-pressed>{selectedCategory} · clear</button>}
        {availableCategories.length > 0 && <><span className="eyebrow" style={{ alignSelf: 'center' }}>Recorded categories:</span>{availableCategories.map((category) => <button type="button" key={category} className={`btn ${selectedCategory === category ? 'btn-blue' : 'btn-ghost'}`} onClick={() => setSelectedCategory(selectedCategory === category ? '' : category)} aria-pressed={selectedCategory === category}>{category.replaceAll('_', ' ')}</button>)}</>}
      </div>}
    </section>

    <section className="card workspace-request-list" ref={requestListRef} aria-labelledby="request-list-title">
      <div><div className="eyebrow">Your sourcing list</div><h2 id="request-list-title">Choose products, then send one clear request list.</h2><p className="muted">Selections create sealed RFQs. Vendors cannot see each other’s terms; nothing creates a purchase order until your approval.</p></div>
      {requestList.length ? <><div className="workspace-request-list-items">{requestList.map((item) => <div key={item.id} className="workspace-request-list-item"><div><strong>{item.name}</strong><small>{item.sku} · {item.unitOfMeasure}</small></div><QuantityStepper value={item.quantity} onChange={(next) => setRequestList((current) => setRequestListQuantity(current, item.id, next))} label={item.name} compact /><button type="button" className="btn btn-ghost" onClick={() => setRequestList((current) => setRequestListQuantity(current, item.id, 0))}>Remove</button></div>)}</div><label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', marginRight: 12 }}>Response window<select value={windowHours} onChange={(event) => setWindowHours(Number(event.target.value))}><option value={4}>Same day — 4 hours</option><option value={24}>Planned — 1 business day</option><option value={72}>Technical / complex — 3 days</option></select></label><button className="btn btn-blue" disabled={busy} onClick={() => void submitRequestList()}>{busy ? 'Recording requests…' : `Send ${requestList.length} sourcing request${requestList.length === 1 ? '' : 's'}`}</button></> : <div className="workspace-empty"><strong>No products selected yet.</strong><p>Use “Add” on a catalog card, then fine-tune the quantities here once — no retyping, one sealed request per item.</p></div>}
    </section>

    <details className="card procurement-need" open={needOpen} onToggle={(event) => setNeedOpen((event.target as HTMLDetailsElement).open)}>
      <summary><strong>Can’t find it in the catalogue?</strong><span>Record the need once — it goes to the sealed sourcing queue, not the public list.</span></summary>
      <form onSubmit={(event) => void submitRequirement(event)} className="workspace-form procurement-need-form">
        <div className="procurement-need-row">
          <label>Item or specification<input required maxLength={240} value={requirement.itemName} onChange={(event) => { setSelectedReference(null); setRequirement({ ...requirement, itemName: event.target.value, catalogReferenceId: '' }); }} placeholder="e.g. Hotel-grade bath towel, 70 × 140 cm" /></label>
          <QuantityStepper value={requirement.quantity} onChange={(next) => setRequirement({ ...requirement, quantity: next })} label="this requirement" compact />
        </div>
        <details className="procurement-need-more">
          <summary>More options — usually the defaults are right</summary>
          <label>Unit of measure<input required maxLength={80} value={requirement.unitOfMeasure} onChange={(event) => setRequirement({ ...requirement, unitOfMeasure: event.target.value })} placeholder="piece, carton, case" /></label>
          <label>Response window<select value={requirement.responseWindowHours} onChange={(event) => setRequirement({ ...requirement, responseWindowHours: Number(event.target.value) })}><option value={4}>Same day — 4 hours</option><option value={24}>Planned — 1 business day</option><option value={72}>Technical / complex — 3 days</option></select></label>
          <label>Delivery location <span className="muted">(optional)</span><input maxLength={240} value={requirement.deliveryLocation} onChange={(event) => setRequirement({ ...requirement, deliveryLocation: event.target.value })} /></label>
          <label>Requirement notes <span className="muted">(optional)</span><input maxLength={2000} value={requirement.notes} onChange={(event) => setRequirement({ ...requirement, notes: event.target.value })} /></label>
        </details>
        <button className="btn btn-blue" disabled={busy || !requirement.itemName.trim() || !requirement.unitOfMeasure.trim() || !Number.isInteger(requirement.quantity) || requirement.quantity < 1}>{busy ? 'Recording…' : selectedReference ? 'Create sealed sourcing request' : 'Send to sealed sourcing queue'}</button>
        {selectedReference && <p className="muted" style={{ margin: '8px 0 0' }}>From reference <strong>{selectedReference.name}</strong> — supplier-neutral; choosing it never reveals an organization or price.</p>}
        {references.length > 0 && <div className="procurement-reference-chips" aria-label="Reviewed specification suggestions">
          <span className="eyebrow">Reviewed references</span>
          {references.slice(0, 12).map((reference) => <button type="button" key={reference.id} className={`btn btn-ghost reference-chip${requirement.catalogReferenceId === reference.id ? ' is-active' : ''}`} onClick={() => pickReference(reference)}>{reference.name}</button>)}
        </div>}
      </form>
      {requirements.filter((item) => item.itemName !== null).length > 0 && <div style={{ overflowX: 'auto', marginTop: 20 }}><table className="table"><thead><tr><th>Requirement</th><th>Quantity</th><th>Matching</th><th>Status</th><th>Recorded</th></tr></thead><tbody>{requirements.filter((item) => item.itemName !== null).map((item) => <tr key={item.id}><td><strong>{item.itemName || 'Unlisted requirement'}</strong><br /><small className="muted">{item.unitOfMeasure || 'unit not stated'}{item.deliveryLocation ? ` · ${item.deliveryLocation}` : ''}</small></td><td>{item.requestedQty}</td><td>{item.matchingStatus.replaceAll('_', ' ')}</td><td>{item.status.replaceAll('_', ' ')}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>}
    </details>

    {marketOffers.length > 0 && <section className="card" style={{ padding: 24, marginTop: 18 }}><h2>Comparable market references</h2><p className="muted">Recorded public observations for research. They are not live offers; verify terms through an RFQ before buying.</p><div style={{ overflowX: 'auto' }}><table className="table"><thead><tr><th>Reference</th><th>Product</th><th>Observed price</th><th>Pack / delivery window</th></tr></thead><tbody>{marketOffers.map((offer) => <tr key={offer.reference}><td>{offer.reference}</td><td><strong>{offer.productName}</strong></td><td>{offer.unitPrice === null || offer.unitPrice === undefined ? 'Not stated' : `${offer.unitPrice.toLocaleString()} ${offer.currency || 'EGP'}`}</td><td>{offer.packSize || 'Not stated'} · {offer.leadTimeDays == null ? 'Not stated' : `${offer.leadTimeDays} days`}</td></tr>)}</tbody></table></div></section>}

    {!error && products === null ? <div className="grid3" aria-busy="true">{[0, 1, 2].map((index) => <div className="card product-skeleton" key={index}><div /><div /><div /></div>)}</div> : !visibleProducts || visibleProducts.length === 0 ? <div className="card" style={{ padding: 28, marginTop: 18 }}><SearchX aria-hidden="true" style={{ color: 'var(--muted)' }} /><h3>{q || selectedCategory || activeGroup ? 'Nothing matches here yet' : 'No verified supplier products are published yet'}</h3><p className="muted">{q || selectedCategory ? 'Try another area, clear the filters, or open “Can’t find it” above and record the need — the sealed queue routes it to verified vendors.' : 'The catalogue only shows products from verified suppliers with cleared provenance and publishable images. Nothing has met that bar yet, so there is nothing to present — this is not a loading problem. Product sourcing is in progress separately.'}</p></div> : <div className="grid3" style={{ marginTop: 18 }}>{visibleProducts?.map((product) => <article className="card" style={{ padding: 0, overflow: 'hidden' }} key={product.id}><ProductVisual product={product} /><div style={{ padding: 20 }}><span className="pill">{productOperatingCategory(product).code.replaceAll('_', ' ')}</span><h3>{product.name}</h3><p className="muted">{product.unitOfMeasure}</p><strong>Request for quote</strong><div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap', alignItems: 'center' }}><QuantityStepper value={cardQty[product.id] ?? 1} onChange={(next) => setCardQty((current) => ({ ...current, [product.id]: next }))} label={product.name} compact /><button className="btn btn-blue" disabled={busy} onClick={() => void addToRequestList(product)}>Add</button><button className="btn btn-ghost" disabled={busy} onClick={() => void act('/api/v2/rfq', { productId: product.id, quantity: Math.max(1, Number(cardQty[product.id] ?? 1)) }, 'rfq')}>Request now</button></div><small className="muted" style={{ display: 'block', marginTop: 10 }}>Commercial terms are evaluated as anonymized comparable offers.</small></div></article>)}</div>}
    {!error && products?.length === 0 && <div className="workspace-status"><h2>No verified listings match.</h2><p>Try another area, review market references, or record a controlled sourcing requirement.</p></div>}
    {!error && products && products.length > 0 && visibleProducts?.length === 0 && <div className="workspace-status"><h2>No reviewed listings in this area yet.</h2><p>Choose another area or record a controlled sourcing requirement.</p></div>}
    </>}
    {activePanel === 'responses' && <section className="card" style={{ padding: 24 }}><div className="eyebrow">Authorized comparison</div><h2>Sealed comparable responses</h2><p className="muted">Offers are anonymous and not ranked only by price. Review delivered total, tax, timing and specification fit; select after the response window closes.</p><div style={{ overflowX: 'auto' }}><table className="table"><thead><tr><th>Reference</th><th>Requested product</th><th>Quantity</th><th>Product cost</th><th>Delivery</th><th>Tax</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>{quotes.map((quote) => { const responseWindowOpen = Boolean(quote.rfq.responseDeadline && new Date(quote.rfq.responseDeadline) > new Date()); return <tr key={quote.id}><td><strong>{quote.reference}</strong></td><td><strong>{quote.rfq.product?.name || 'Product record unavailable'}</strong><br /><small className="muted">{quote.rfq.product?.sku || 'SKU unavailable'} · {quote.rfq.product?.unitOfMeasure || 'unit not stated'}</small></td><td>{quote.quantity}</td><td>{quote.cost.productCost === null ? 'Not stated' : quote.cost.productCost.toLocaleString()} {quote.currency}</td><td>{quote.cost.deliveryCost === null ? 'Not stated' : quote.cost.deliveryCost.toLocaleString()}</td><td>{quote.cost.taxCost === null ? 'Not stated' : quote.cost.taxCost.toLocaleString()}</td><td>{quote.cost.totalCost === null ? 'Incomplete' : quote.cost.totalCost.toLocaleString()}</td><td>{quote.rfq.status === 'QUOTED' && responseWindowOpen ? 'Responses open' : quote.rfq.status.replaceAll('_', ' ')}</td><td>{quote.rfq.status === 'QUOTED' && !responseWindowOpen && quote.cost.totalCost !== null && (!quote.validUntil || new Date(quote.validUntil) > new Date()) && <button className="btn btn-blue" disabled={busy} onClick={() => void act('/api/v2/quotes/accept', { quoteId: quote.id }, 'order')}>Select for approval</button>}</td></tr>; })}</tbody></table>{!quotes.length && !error && <p className="muted">No commercial responses received yet. Comparable terms appear after a vendor responds.</p>}{earlyCandidate && <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line)' }}><strong>Select now and close the supplier window early</strong><p className="muted" style={{ maxWidth: 720 }}>This ends the supplier&apos;s response window early for this request. It is recorded as a deliberate exception on the order and in the audit trail, with the reason you type below. It is only offered when a request is assigned to a single supplier; a competitive request keeps its sealed window.</p><input maxLength={500} value={earlyReason} onChange={(event) => setEarlyReason(event.target.value)} placeholder="Why is this decision being taken before the window closes? (at least 10 characters)" style={{ minWidth: 420, maxWidth: '100%' }} /><div style={{ marginTop: 10 }}><button className="btn btn-blue" disabled={busy || earlyReason.trim().length < 10} onClick={() => void act('/api/v2/quotes/accept', { quoteId: earlyCandidate.id, exceptionReason: earlyReason.trim() }, 'order')}>{busy ? 'Recording…' : 'Close the window and select this offer'}</button></div></div>}</div></section>}
    {requestList.length > 0 && activePanel === 'catalogue' && <div className="request-fab-wrap" aria-hidden={true}>
      <button type="button" className="btn btn-blue request-fab" onClick={() => requestListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
        {requestList.length} item{requestList.length === 1 ? '' : 's'} in the sourcing list · view ⌄
      </button>
    </div>}
  </section>;
}
