import { useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import { useRouter } from "expo-router";
import { HovinApiError } from "../../src/api/hovin";
import { Button, Field, Notice, T } from "../../src/components/ui";
import { Page } from "../../src/screens/surfaces";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";

export default function StockCount() {
  const phone = usePhoneContext();
  const router = useRouter();
  const { t } = useLocale();
  const [barcode, setBarcode] = useState("");
  const [product, setProduct] = useState<{ id: string; name: string } | null>(null);
  const [observed, setObserved] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const pendingCount = useRef<{ scope: string; id: string; capturedAt: string } | null>(null);

  const resolve = async () => {
    if (busy) return;
    setBusy(true); setNote("");
    try {
      const reply = await phone.client().resolveBarcode(barcode.trim());
      setProduct({ id: reply.product.id, name: reply.product.name });
    } catch (error) {
      setProduct(null);
      setNote(error instanceof HovinApiError ? error.code : "Barcode lookup failed.");
    } finally { setBusy(false); }
  };

  const submit = async () => {
    if (busy || !product) return;
    const quantity = Number(observed);
    if (!Number.isInteger(quantity) || quantity < 0) { setNote("Enter a whole observed quantity, 0 or more."); return; }
    setBusy(true); setNote("");
    try {
      const scope = `${product.id}:${quantity}`;
      if (pendingCount.current?.scope !== scope) {
        pendingCount.current = { scope, id: Crypto.randomUUID(), capturedAt: new Date().toISOString() };
      }
      const reply = await phone.client().submitPhysicalCount({
        productId: product.id,
        clientSubmissionId: pendingCount.current.id,
        observedQuantity: quantity,
        barcode: barcode.trim() || undefined,
        capturedAt: pendingCount.current.capturedAt,
      });
      pendingCount.current = null;
      setNote(`${reply.message} ${reply.count.status}`);
      setObserved("");
    } catch (error) {
      setNote(error instanceof HovinApiError ? error.code : "Count failed.");
    } finally { setBusy(false); }
  };

  return (
    <Page testID="screen-stock-count">
      <T kind="title">Stock count</T>
      <T kind="body" tone="muted">Scan or type the product barcode and enter what you see. The observation is reviewed before it updates stock.</T>
      <Field label="Product barcode" value={barcode} onChangeText={(value) => { setBarcode(value); setProduct(null); }} />
      <Button label={busy ? "Looking up…" : "Find product"} tone="blue" onPress={() => void resolve()} disabled={busy || !barcode.trim()} testID="resolve-count" />
      {product ? <Notice>{`Matched: ${product.name}`}</Notice> : null}
      <Field label="Observed quantity" value={observed} onChangeText={setObserved} keyboardType="number-pad" />
      {note ? <Notice tone={note.startsWith("Count recorded") ? undefined : "danger"}>{note}</Notice> : null}
      <Button label={busy ? "Saving…" : "Record count"} onPress={() => void submit()} disabled={busy || !product} testID="record-count" />
      <Button label={t("action.back")} tone="quiet" onPress={() => router.back()} />
    </Page>
  );
}
