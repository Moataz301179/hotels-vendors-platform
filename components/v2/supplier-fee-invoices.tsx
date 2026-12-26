'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

/** Supplier fee documents, on the shared operational primitives. */

type FeeInvoice = {
  id: string;
  feeNumber: string;
  orderNumber: string | null;
  hotelName: string | null;
  currency: string;
  feeBase: string;
  appliedRate: string;
  feeAmount: string;
  status: string;
  issuedAt: string;
};

const copy = {
  en: {
    eyebrow: 'Fee documents',
    title: 'Fees raised after delivery',
    body: 'Each delivered order raises one fee document against your Vendor account at 1% of the merchandise subtotal, excluding VAT and delivery.',
    loading: 'Loading fee documents…',
    empty: 'No fee document has been raised after delivery.',
    emptyHint: 'A fee document is raised only after an order is delivered and accepted.',
    feeDocument: 'Fee document',
    order: 'Hotel / order',
    base: 'Merchandise subtotal',
    rate: 'Rate',
    amount: 'Supplier fee',
    status: 'Status',
    issued: 'Issued',
    error: 'Unable to load your fee documents.',
  },
  ar: {
    eyebrow: 'مستندات الرسوم',
    title: 'الرسوم الصادرة بعد التسليم',
    body: 'يصدر مستند رسوم واحد لكل طلب مُسلّم على حساب المورّد بنسبة ١٪ من سعر البضاعة، باستثناء ضريبة القيمة المضافة والتوصيل.',
    loading: 'جارٍ تحميل مستندات الرسوم…',
    empty: 'لم يصدر مستند رسوم بعد التسليم.',
    emptyHint: 'يصدر مستند الرسوم فقط بعد تسليم الطلب وقبوله.',
    feeDocument: 'مستند الرسوم',
    order: 'الفندق / الطلب',
    base: 'سعر البضاعة',
    rate: 'النسبة',
    amount: 'رسم المورّد',
    status: 'الحالة',
    issued: 'تاريخ الإصدار',
    error: 'تعذر تحميل مستندات الرسوم.',
  },
} as const;

export function SupplierFeeInvoices() {
  const { locale, dir } = useLanguage();
  const t = copy[locale === 'ar' ? 'ar' : 'en'];
  const [invoices, setInvoices] = useState<FeeInvoice[] | null>(null);
  const [error, setError] = useState('');

  const money = (value: string | number) =>
    Number(value).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const statusLabel = (value: string) => (value === 'ISSUED' && locale === 'ar' ? 'صادر' : value);

  useEffect(() => {
    requestJson<{ invoices: FeeInvoice[] }>('/api/v2/supplier/fee-invoices')
      .then((data) => setInvoices(data.invoices ?? []))
      .catch(() => setError(t.error));
  }, [t.error]);

  const columns: OpsColumn[] = [
    { key: 'fee', label: t.feeDocument },
    { key: 'order', label: t.order },
    { key: 'base', label: t.base, align: 'right' },
    { key: 'rate', label: t.rate, align: 'right' },
    { key: 'amount', label: t.amount, align: 'right' },
    { key: 'status', label: t.status },
    { key: 'issued', label: t.issued },
  ];

  return (
    <div dir={dir}>
      <OpsSection title={t.title} count={invoices?.length} hint={t.body}>
        {error ? (
          <div className="workspace-status" role="alert">{error}</div>
        ) : invoices === null ? (
          <p className="ops-toolbar-summary" role="status">{t.loading}</p>
        ) : (
          <OpsTable
            columns={columns}
            rows={invoices.map((invoice) => ({
              key: invoice.id,
              cells: {
                fee: <strong>{invoice.feeNumber}</strong>,
                order: (
                  <>
                    <strong>{invoice.hotelName ?? '—'}</strong>
                    {invoice.orderNumber ? <><br /><small className="muted">{invoice.orderNumber}</small></> : null}
                  </>
                ),
                base: `${money(invoice.feeBase)} ${invoice.currency}`,
                rate: `${Number(invoice.appliedRate).toFixed(2)}%`,
                amount: <strong>{`${money(invoice.feeAmount)} ${invoice.currency}`}</strong>,
                status: <Chip label={statusLabel(invoice.status)} />,
                issued: new Date(invoice.issuedAt).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-GB'),
              },
            }))}
            empty={<OpsEmpty title={t.empty} hint={t.emptyHint} />}
          />
        )}
      </OpsSection>
    </div>
  );
}
