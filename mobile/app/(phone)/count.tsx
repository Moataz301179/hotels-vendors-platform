import { useState } from 'react';
import { useRouter } from 'expo-router';
import { HovinApiError } from '../../src/api/hovin';
import { Button, Field, Notice, T } from '../../src/components/ui';
import { Page } from '../../src/screens/surfaces';
import { useLocale } from '../../src/i18n';
import { usePhoneContext } from '../../src/session/usePhone';

export default function StockCount() {
  const phone = usePhoneContext();
  const router = useRouter();
  const { t } = useLocale();
  const [barcode, setBarcode] = useState('');
  const [locationName, setLocationName] = useState('');
  const [observed, setObserved] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ id: string; status: string } | null>(null);

  const resolve = async () => {
    if (busy) return;
    setBusy(true); setNote('');
    try {
      const reply = await phone.client().resolveBarcode(barcode.trim());
      setResult({ id: reply.product.id, status: `matched: ${reply.product.name}` });
    } catch (error) {
      setNote(error instanceof HovinApiError ? error.code : 'Barcode lookup failed.');
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (busy || !result) return;
    const quantity = Number(observed);
    if (!Number.isInteger(quantity) || quantity < 0) { setNote('Enter a whole observed quantity, 0 or more.'); return; }
    setBusy(true); setNote('');
    try {
      const reply = await phone.client().submitPhysicalCount({
        productId: result.id,
        clientSubmissionId: `cnt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
        observedQuantity: quantity,
        barcode: barcode.trim() || undefined,
        capturedAt: new Date().toISOString(),
        locationName: locationName.trim() || undefined,
      });
      setNote(reply.message);
      setResult({ id: reply.count.id, status: reply.count.status });
      setObserved('');
    } catch (error) {
      setNote(error instanceof HovinApiError ? error.code : 'Count failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page testID="screen-stock-count">
      <T kind="title">Stock count</T>
      <T kind="body" tone="muted">Scan or type the product barcode, enter what you see on the shelf. The observation is server-validated and reviewed before it updates stock.</T>
      <Field label="Barcode / SKU" value={barcode} onChangeText={setBarcode} />
      <Field label="Storage location (optional)" value={locationName} onChangeText={setLocationName} />
      <Button label={busy ? 'Looking up…' : 'Find product'} tone="blue" onPress={() => void resolve()} disabled={busy} testID="resolve-count" />
      {result && <Notice>{result.status}</Notice>}
      <Field label="Observed quantity" value={observed} onChangeText={setObserved} keyboardType="number-pad" />
      {note ? <Notice tone={note.startsWith('Count') ? undefined : 'danger'}>{note}</Notice> : null}
      <Button label={busy ? 'Saving…' : 'Record count'} onPress={() => void submit()} disabled={busy || !result} testID="record-count" />
      <Button label={t('action.back')} tone="quiet" onPress={() => router.back()} />
    </Page>
  );
}
