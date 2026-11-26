import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Check, ClipboardCheck, PackageCheck, ShieldCheck } from 'lucide-react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { publicMarketplaceDirectoryProfileWhere } from '@/lib/directory/public-marketplace';
import { MarketplaceSelectionAction } from '@/components/marketing/marketplace-selection-action';
import { operatingCategory } from '@/lib/directory/operating-category';
import { groupLabel, listingArabicName } from '@/lib/directory/listing-visual';
import { publicDirectoryFields, publicDirectorySpecifications, publicDirectoryText } from '@/lib/directory/public-directory-profile';
import { specCopy } from '@/lib/directory/spec-copy';
import { IMAGES_ENABLED } from '@/lib/directory/image-flag';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export default async function MarketplaceReferencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const lang = cookieStore.get('hv_locale')?.value === 'ar' ? 'ar' : 'en';
  const ar = lang === 'ar';
  const tx = (en: string, arText: string) => (ar ? arText : en);

  const entry = await prisma.directoryProfile.findFirst({
    where: { ...publicMarketplaceDirectoryProfileWhere, id },
    select: {
      id: true, itemType: true, name: true, nameAr: true, category: true,
      subcategory: true, description: true, unitOfMeasure: true, purchaseUnit: true,
      images: true, attributes: true,
    },
  }).catch(() => null);

  if (!entry) notFound();
  const fields = publicDirectoryFields(entry);
  if (!fields) notFound();

  const copy = specCopy(fields.name);
  const title = ar ? (copy?.titleAr ?? listingArabicName(fields.name, fields.nameAr) ?? fields.name) : (copy?.titleEn ?? fields.name);
  const altTitle = ar ? (copy?.titleEn ?? fields.name) : (copy?.titleAr ?? listingArabicName(fields.name, fields.nameAr) ?? '');
  const description = ar ? (copy?.descAr ?? publicDirectoryText(entry.description) ?? '') : (copy?.descEn ?? publicDirectoryText(entry.description) ?? '');
  const area = operatingCategory(fields.category, fields.name);
  const specifications = publicDirectorySpecifications(entry.attributes);
  const material = specifications.material ?? null;
  const image = IMAGES_ENABLED ? (Array.isArray(entry.images) && typeof entry.images[0] === 'string' ? entry.images[0] : null) : null;

  const steps = [
    { n: '01', t: tx('Add to hotel list', 'أضف إلى قائمة الفندق'), d: tx('Set quantity. No price, no vendor, no payment.', 'حدد الكمية. بلا سعر، بلا مورد، بلا دفع.') },
    { n: '02', t: tx('Request quotes', 'اطلب العروض'), d: tx('A sealed RFQ goes to qualified suppliers.', 'يُرسل طلب عرض سعر محكم إلى الموردين المؤهلين.') },
    { n: '03', t: tx('Approve & order', 'اعتمد واطلب'), d: tx('Approve the chosen quote, then issue the PO.', 'اعتمد العرض المختار ثم أصدر أمر الشراء.') },
  ];

  return <main style={{ background: '#FFFFFF', color: '#4C404E', minHeight: '100vh' }}>
    <section style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px 96px' }}>
      <Link href="/marketplace" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#6B5A70', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>
        <ArrowLeft size={16} aria-hidden="true" /> {tx('Back to catalogue', 'العودة إلى الكتالوج')}
      </Link>

      <style>{`@media(max-width:860px){.hv-ref-grid{grid-template-columns:1fr !important}}`}</style>
      <div className="hv-ref-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 32, marginTop: 28, alignItems: 'start' }}>
        <div style={{ border: '1px solid var(--hv-border-subtle)', borderRadius: 16, background: 'var(--hv-bg-surface)', overflow: 'hidden', minHeight: 360, display: 'grid', placeItems: 'center' }}>
          {image ? <Image src={image} alt="" width={720} height={720} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ display: 'grid', placeItems: 'center', gap: 12, padding: 48, color: '#6B5A70' }}><PackageCheck size={64} aria-hidden="true" /><span style={{ fontSize: 13, color: 'var(--hv-text-secondary)' }}>{tx('Reviewed specification', 'مواصفة مراجعة')}</span></div>}
        </div>

        <div style={{ display: 'grid', gap: 20 }}>
          <div>
            <p style={{ margin: 0, color: '#6B5A70', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }}>{groupLabel(area.group)}{fields.subcategory ? ` · ${fields.subcategory}` : ''}</p>
            <h1 style={{ margin: '10px 0 6px', fontSize: 'clamp(28px,3.6vw,44px)', lineHeight: 1.08, letterSpacing: '-.04em', fontFamily: 'var(--font-display, ui-serif, Georgia, serif)' }} lang={ar ? 'ar' : 'en'}>{title}</h1>
            {altTitle ? <p style={{ margin: 0, color: '#6B5A70', fontSize: 15 }} lang={ar ? 'en' : 'ar'} dir={ar ? 'ltr' : 'rtl'}>{altTitle}</p> : null}
          </div>

          <p style={{ margin: 0, color: 'var(--hv-text-secondary)', fontSize: 15, lineHeight: 1.7 }} lang={ar ? 'ar' : 'en'}>{description || tx('A reviewed HoReCa specification ready for a controlled procurement requirement.', 'مواصفة HoReCa مراجعة وجاهزة لمتطلب شراء منضبط.')}</p>

          <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 12, margin: 0 }}>
            {[ [tx('Unit', 'الوحدة'), fields.unitOfMeasure ?? tx('Set in request', 'تحدد في الطلب')],
               [tx('Buying mode', 'طريقة الشراء'), fields.purchaseUnit ?? tx('Quantity in request', 'الكمية في الطلب')],
               [tx('Type', 'النوع'), entry.itemType === 'SERVICE' ? tx('Service', 'خدمة') : tx('Product', 'منتج')] ].map(([k,v]) => (
              <div key={String(k)} style={{ padding: '14px 16px', border: '1px solid var(--hv-border-subtle)', borderRadius: 12, background: 'var(--hv-bg-surface)' }}>
                <dt style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#6B5A70', marginBottom: 6 }}>{k}</dt>
                <dd style={{ margin: 0, fontSize: 14, color: 'var(--hv-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{v}</dd>
              </div>
            ))}
          </dl>
          {material ? <p style={{ margin: 0, fontSize: 13, color: 'var(--hv-text-secondary)' }}><strong style={{ color: '#6B5A70' }}>{tx('Material', 'المادة')}:</strong> {material}</p> : null}

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <MarketplaceSelectionAction className="btn btn-blue" itemId={entry.id} category={fields.category} subcategory={fields.subcategory} label={tx('Add to hotel list', 'أضف إلى قائمة الفندق')} />
            <Link href="/marketplace" style={{ color: '#6B5A70', fontSize: 14, textDecoration: 'none' }}>{tx('Browse more specifications', 'تصفح مواصفات أخرى')}</Link>
          </div>

          <div style={{ display: 'grid', gap: 10, padding: '18px 0 0', borderTop: '1px solid var(--hv-border-subtle)' }}>
            {steps.map(s => <div key={s.n} style={{ display: 'grid', gridTemplateColumns: '40px 1fr', gap: 12, alignItems: 'start' }}>
              <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#F3EEF5', color: '#4C404E', border:'1px solid #D8D5DB', display: 'inline-grid', placeItems: 'center', fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{s.n}</span>
              <div><strong style={{ display: 'block', fontSize: 14, color: 'var(--hv-text-primary)' }}>{s.t}</strong><span style={{ fontSize: 13, color: 'var(--hv-text-secondary)' }}>{s.d}</span></div>
            </div>)}
          </div>

          <p style={{ margin: 0, display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12, color: 'var(--hv-text-secondary)', lineHeight: 1.6 }}>
            <ShieldCheck size={15} aria-hidden="true" style={{ flex: 'none', marginTop: 2, color: '#6B5A70' }} />
            {tx('Vendor-neutral specification. Vendor identity, availability, private terms and order records are not public.', 'مواصفة محايدة للمورد. هوية المورد والتوافر والشروط الخاصة وسجلات الطلبات ليست عامة.')}
          </p>
        </div>
      </div>
    </section>
  </main>;
}
