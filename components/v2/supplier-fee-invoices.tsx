'use client';
import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';

type FeeInvoice = { id: string; feeNumber: string; orderNumber: string | null; hotelName: string | null; currency: string; feeBase: string; appliedRate: string; feeAmount: string; status: string; issuedAt: string };

const copy = {
  en: { eyebrow:'Fee documents', title:'Fees raised after delivery', body:'Each delivered order raises one fee document against your Vendor account at 1% of the merchandise subtotal, excluding VAT and delivery.', loading:'Loading fee documents…', empty:'No fee document has been raised after delivery.', feeDocument:'Fee document', order:'Hotel / order', base:'Merchandise subtotal', rate:'Rate', amount:'Supplier fee', status:'Status', issued:'Issued', error:'Unable to load your fee documents.' },
  ar: { eyebrow:'مستندات الرسوم', title:'الرسوم الصادرة بعد التسليم', body:'يصدر مستند رسوم واحد لكل طلب مُسلّم على حساب المورّد بنسبة ١٪ من سعر البضاعة، باستثناء ضريبة القيمة المضافة والتوصيل.', loading:'جارٍ تحميل مستندات الرسوم…', empty:'لم يصدر مستند رسوم بعد التسليم.', feeDocument:'مستند الرسوم', order:'الفندق / الطلب', base:'سعر البضاعة', rate:'النسبة', amount:'رسم المورّد', status:'الحالة', issued:'تاريخ الإصدار', error:'تعذر تحميل مستندات الرسوم.' },
} as const;

export function SupplierFeeInvoices() {
  const { locale, dir } = useLanguage();
  const t = copy[locale === 'ar' ? 'ar' : 'en'];
  const money = (value: string | number) => Number(value).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const status = (value: string) => value === 'ISSUED' && locale === 'ar' ? 'صادر' : value;
  const [invoices, setInvoices] = useState<FeeInvoice[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    requestJson<{ invoices: FeeInvoice[] }>('/api/v2/supplier/fee-invoices')
      .then((data) => setInvoices(data.invoices ?? []))
      .catch(() => setError(t.error));
  }, []);
  return <section className="card" dir={dir} style={{ padding: 24, marginTop: 24 }} aria-labelledby="supplier-fee-documents">
    <div className="workspace-section-heading"><div><div className="eyebrow">{t.eyebrow}</div><h2 id="supplier-fee-documents">{t.title}</h2><p className="muted">{t.body}</p></div></div>
    {error ? <p className="workspace-status" role="alert">{error}</p>
      : invoices === null ? <p className="muted" role="status">{t.loading}</p>
      : invoices.length === 0 ? <p className="muted">{t.empty}</p>
      : <div style={{ overflowX: 'auto' }}><table className="table fee-table"><thead><tr><th>{t.feeDocument}</th><th>{t.order}</th><th>{t.base}</th><th>{t.rate}</th><th>{t.amount}</th><th>{t.status}</th><th>{t.issued}</th></tr></thead><tbody>
          {invoices.map((invoice) => <tr key={invoice.id}><td data-label={t.feeDocument}><strong>{invoice.feeNumber}</strong></td><td data-label={t.order}><strong>{invoice.hotelName ?? '—'}</strong>{invoice.orderNumber?<small style={{display:'block'}}>{invoice.orderNumber}</small>:null}</td><td data-label={t.base}>{money(invoice.feeBase)} {invoice.currency}</td><td data-label={t.rate}>{Number(invoice.appliedRate).toFixed(2)}%</td><td data-label={t.amount}><strong>{money(invoice.feeAmount)} {invoice.currency}</strong></td><td data-label={t.status}>{status(invoice.status)}</td><td data-label={t.issued}>{new Date(invoice.issuedAt).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-GB')}</td></tr>)}
        </tbody></table></div>}
  </section>;
}
