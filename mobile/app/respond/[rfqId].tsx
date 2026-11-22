import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { SupplierRequest } from "../../src/api/hovin";
import { deleteDraft, readDraft, saveDraft } from "../../src/sync/offlineQueue";
import {
  buildQuotePayload,
  classifyQuoteFailure,
  type QuoteDraft,
  type QuoteFailureState,
} from "../../src/quotes/quoteSubmission";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import { Page } from "../../src/screens/surfaces";
import { Button, Field, Notice, Pan, ScreenState, T } from "../../src/components/ui";

type Phase = "loading" | "ready" | "submitting" | "sent" | "offline" | QuoteFailureState;

export default function Respond() {
  const { rfqId } = useLocalSearchParams<{ rfqId: string }>();
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  const [request, setRequest] = useState<SupplierRequest | null>(null);
  const [draft, setDraft] = useState<QuoteDraft>({ unitPrice: "", deliveryFee: "0", taxAmount: "0", leadTime: "" });
  const [phase, setPhase] = useState<Phase>("loading");
  const [notice, setNotice] = useState<string | undefined>();
  const [reloadNonce, setReloadNonce] = useState(0);
  const busy = useRef(false);

  useEffect(() => {
    if (!rfqId) return;
    let cancelled = false;
    void (async () => {
      if (phone.database && phone.accountId) {
        const stored = await readDraft<QuoteDraft>(phone.database, phone.accountId, `quote:${rfqId}`);
        if (stored && !cancelled) setDraft(stored);
      }
      try {
        const result = await phone.client().supplierRequests();
        const match = result.rfqs.find((item) => item.id === rfqId) ?? null;
        if (cancelled) return;
        setRequest(match);
        setPhase(match ? "ready" : "not-found");
      } catch (error) {
        if (!cancelled) setPhase(classifyQuoteFailure(error));
      }
    })();
    return () => { cancelled = true; };
  }, [phone.database, phone.accountId, phone.client, rfqId, reloadNonce]);

  useEffect(() => {
    if (!phone.database || !phone.accountId || !rfqId || phase !== "ready") return;
    void saveDraft(phone.database, phone.accountId, `quote:${rfqId}`, draft);
  }, [draft, phone.database, phone.accountId, rfqId, phase]);

  const retryLoad = () => {
    setPhase("loading");
    setNotice(undefined);
    setReloadNonce((value) => value + 1);
  };

  if (!phone.home?.plan.capabilities.includes("supplier-response")) return <ScreenState title={t("state.error")} />;
  if (phase === "loading") return <ScreenState title={t("state.loading")} />;
  if (phase === "offline") {
    return <ScreenState title={t("respond.offline")} action={t("action.retry")} onPress={retryLoad} />;
  }
  if (phase === "error") {
    return <ScreenState title={t("respond.error")} action={t("action.retry")} onPress={retryLoad} />;
  }
  if (phase === "forbidden" || phase === "not-found" || phase === "conflict") {
    return <ScreenState title={t(`respond.${phase}`)} action={t("action.back")} onPress={() => router.back()} />;
  }
  if (phase === "sent") {
    return <ScreenState title={t("respond.sent")} action={t("action.back")} onPress={() => router.back()} />;
  }
  if (!request || !rfqId) return <ScreenState title={t("state.loading")} />;

  const update = (field: keyof QuoteDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    if (notice) setNotice(undefined);
  };

  const submit = () => {
    if (busy.current || phase !== "ready") return;
    const built = buildQuotePayload(rfqId, request, draft);
    if (!built.ok) {
      setNotice(t("respond.invalid"));
      return;
    }
    busy.current = true;
    setNotice(undefined);
    setPhase("submitting");
    void (async () => {
      try {
        await phone.client().submitQuote(built.payload);
        setPhase("sent");
        // The draft is local-only. Drop it only after the server confirmed the
        // response; every failure path leaves the operator's figures in place.
        if (phone.database && phone.accountId) {
          try {
            await deleteDraft(phone.database, phone.accountId, `quote:${rfqId}`);
          } catch {
            // Best effort. A surviving draft is safe: it holds no workflow state.
          }
        }
      } catch (error) {
        const failure = classifyQuoteFailure(error);
        setPhase(failure);
        setNotice(t(`respond.${failure}`));
      } finally {
        busy.current = false;
      }
    })();
  };

  const itemName = request.itemName ?? request.product?.name ?? t("fact.requests");

  return (
    <Page>
      <T kind="caption" tone="muted">{t("respond.title")}</T>
      <T kind="title">{itemName}</T>
      <Notice>{t("respond.neutral")}</Notice>
      <Pan style={{ gap: 14 }}>
        <T kind="caption" tone="muted">{`${t("respond.quantity")}: ${request.requestedQty}`}</T>
        <Field
          label={t("respond.price")}
          value={draft.unitPrice}
          onChangeText={(value) => update("unitPrice", value)}
          keyboardType="decimal-pad"
          editable={phase === "ready"}
          testID="quote-unit-price"
        />
        <Field
          label={t("respond.delivery")}
          value={draft.deliveryFee}
          onChangeText={(value) => update("deliveryFee", value)}
          keyboardType="decimal-pad"
          editable={phase === "ready"}
          testID="quote-delivery-fee"
        />
        <Field
          label={t("respond.tax")}
          value={draft.taxAmount}
          onChangeText={(value) => update("taxAmount", value)}
          keyboardType="decimal-pad"
          editable={phase === "ready"}
          testID="quote-tax-amount"
        />
        <Field
          label={t("respond.lead")}
          value={draft.leadTime}
          onChangeText={(value) => update("leadTime", value)}
          keyboardType="number-pad"
          editable={phase === "ready"}
          testID="quote-lead-time"
        />
        {phase === "submitting" ? <Notice>{t("respond.submitting")}</Notice> : null}
        {notice ? <Notice tone="danger">{notice}</Notice> : null}
        <Button label={t("respond.submit")} onPress={submit} disabled={phase !== "ready"} testID="submit-quote" />
      </Pan>
    </Page>
  );
}
