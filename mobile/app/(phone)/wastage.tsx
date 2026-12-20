import { useState } from 'react';
import { useRouter } from 'expo-router';
import { HovinApiError } from '../../src/api/hovin';
import { Button, Field, Notice, T } from '../../src/components/ui';
import { Page } from '../../src/screens/surfaces';
import { useLocale } from '../../src/i18n';
import { usePhoneContext } from '../../src/session/usePhone';

const REASONS = ['SPOILAGE','EXPIRED','BREAKAGE','QUALITY','OVERPRODUCTION','CONTAMINATION','OTHER'] as const;
type Reason = typeof REASONS[number];

export default function WastageCapture() {
  const phone = usePhoneContext();
  const router = useRouter();
  const { t } = useLocale();
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('piece');
  const [reason, setReason] = useState<Reason>('SPOILAGE');
  const [notes, setNotes] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const quantityNumber = Number(quantity);
    if (!productId.trim() || !Number.isFinite(quantityNumber) || quantityNumber <= 0) {
      setNote('Enter a product and a positive quantity.');
      return;
    }
    setBusy(true); setNote('');
    try {
      const reply = await phone.client().submitWastage({
        productId: productId.trim(),
        quantity: quantityNumber,
        unitOfMeasure: unit.trim() || 'piece',
        reason,
        notes: notes.trim() || undefined,
        capturedAt: new Date().toISOString(),
      });
      setNote(reply.message);
      setQuantity('');
      setNotes('');
    } catch (error) {
      setNote(error instanceof HovinApiError ? error.code : 'Wastage capture failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page testID="screen-wastage">
      <T kind="title">Record wastage</T>
      <T kind="body" tone="muted">Log a loss of usable stock. The entry is tenant-scoped, audited, and reviewed before it affects inventory.</T>
      <Field label="Product ID (or scan later)" value={productId} onChangeText={setProductId} />
      <Field label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" />
      <Field label="Unit of measure" value={unit} onChangeText={setUnit} />
      <Field label="Reason" value={reason} onChangeText={(value) => setReason((REASONS as readonly string[]).includes(value) ? (value as Reason) : reason)} />
      <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
      {note ? <Notice tone={note.startsWith('Wastage') ? undefined : 'danger'}>{note}</Notice> : null}
      <Button label={busy ? 'Saving…' : 'Record wastage'} onPress={() => void submit()} disabled={busy} testID="save-wastage" />
      <Button label={t('action.back')} tone="quiet" onPress={() => router.back()} />
    </Page>
  );
}
