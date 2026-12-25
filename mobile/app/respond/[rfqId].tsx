import { useCallback, useEffect, useState } from "react"; import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { HovinApiError, isRetryableReceiptFailure, type SupplierRequest } from "../../src/api/hovin";
import { readDraft, saveDraft, deleteDraft } from "../../src/sync/offlineQueue";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import { ScreenState, T, Button, Field, Pan } from "../../src/components/ui";
import { useRef } from "react";

type Draft = { unitPrice: string; deliveryFee: string; taxAmount: string; leadTime: string };

export default function Respond() {
  const { rfqId } = useLocalSearchParams<{ rfqId: string }>();
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  const [request, setRequest] = useState<SupplierRequest | null>(null);
  const [draft, setDraft] = useState<Draft>({ unitPrice: "", deliveryFee: "0", taxAmount: "0", leadTime: "" });
  const [note, setNote] = useState<string | undefined>();
  const [phase, setPhase] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  async function submit() {
    if (!rfqId || busyRef.current) return;
    const unitPrice = Number(draft.unitPrice);
    const deliveryFee = Number(draft.deliveryFee || 0);
    const taxAmount = Number(draft.taxAmount || 0);
    const leadTimeDays = draft.leadTime === "" ? undefined : Number(draft.leadTime);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) { setNote(t("state.error")); return; }
    if (!Number.isFinite(deliveryFee) || !Number.isFinite(taxAmount)) { setNote(t("state.error")); return; }
    busyRef.current = true;
    setBusy(true);
    setNote(undefined);
    try {
      await phone.client().submitQuote({
        rfqId,
        unitPrice,
        quantity: request?.requestedQty ?? 0,
        deliveryFee,
        taxAmount,
        ...(leadTimeDays !== undefined && Number.isFinite(leadTimeDays) ? { leadTimeDays } : {}),
      });
      if (phone.database && phone.accountId) await deleteDraft(phone.database, phone.accountId, `quote:${rfqId}`);
      router.back();
    } catch (error) {
      const retryable = isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0);
      setNote(
        retryable
          ? t("state.offline")
          : error instanceof HovinApiError && error.status === 409
            ? t("quote.conflict")
            : error instanceof HovinApiError
              ? error.code
              : t("state.error"),
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const load = useCallback(async (signal?: { cancelled: boolean }) => {
    if (!rfqId) return;
    if (phone.database && phone.accountId) {
      const stored = await readDraft<Draft>(phone.database, phone.accountId, `quote:${rfqId}`);
      if (stored && !signal?.cancelled) setDraft(stored);
    }
    try {
      const result = await phone.client().supplierRequests();
      const match = result.rfqs.find((item) => item.id === rfqId) ?? null;
      if (signal?.cancelled) return;
      setRequest(match);
      setPhase(match ? "ready" : "error");
    } catch (error) {
      if (signal?.cancelled) return;
      setPhase(isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0) ? "offline" : "error");
    }
  }, [phone.accountId, phone.client, phone.database, rfqId]);

  useEffect(() => {
    const signal = { cancelled: false };
    void load(signal);
    return () => { signal.cancelled = true; };
  }, [load]);

  useEffect(() => {
    if (!phone.database || !phone.accountId || !rfqId || phase !== "ready") return;
    void saveDraft(phone.database, phone.accountId, `quote:${rfqId}`, draft);
  }, [draft, phone.database, phone.accountId, rfqId, phase]);

  if (!phone.home?.plan.capabilities.includes("supplier-response")) return <ScreenState title={t("state.error")} />;
  const retry = () => { setPhase("loading"); void load(); };
  if (phase === "offline") return <ScreenState title={t("state.offline")} action={t("action.retry")} onPress={retry} />;
  if (!request) return <ScreenState title={phase === "error" ? t("state.error") : t("state.loading")} action={phase === "error" ? t("action.retry") : undefined} onPress={retry} />;

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <T kind="title">{request.product?.name ?? request.itemName ?? "Request"}</T>
      <T kind="caption">
        {`${request.requestedQty} ${request.product?.unitOfMeasure ?? ""} requested`}
      </T>
      <Pan style={{ padding: 16, gap: 12 }}>
        <Field label="Unit price" value={draft.unitPrice} onChangeText={(unitPrice) => setDraft((d) => ({ ...d, unitPrice }))} keyboardType="decimal-pad" />
        <Field label="Delivery fee" value={draft.deliveryFee} onChangeText={(deliveryFee) => setDraft((d) => ({ ...d, deliveryFee }))} keyboardType="decimal-pad" />
        <Field label="Tax amount" value={draft.taxAmount} onChangeText={(taxAmount) => setDraft((d) => ({ ...d, taxAmount }))} keyboardType="decimal-pad" />
        <Field label="Lead time (days)" value={draft.leadTime} onChangeText={(leadTime) => setDraft((d) => ({ ...d, leadTime }))} keyboardType="number-pad" />
      </Pan>
      {note ? <T kind="caption">{note}</T> : null}
      <Button
        label={busy ? "Sending quote..." : "Send quote"}
        disabled={busy}
        onPress={() => { void submit(); }}
      />
      <Button label="Back" tone="quiet" onPress={() => router.back()} />
    </View>
  );
}
