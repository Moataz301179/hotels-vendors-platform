import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { HovinApiError, isRetryableReceiptFailure, type BuyerRequest } from "../src/api/hovin";
import { Button, Notice, ScreenState, T } from "../src/components/ui";
import { useLocale } from "../src/i18n";
import { Page } from "../src/screens/surfaces";
import { usePhoneContext } from "../src/session/usePhone";
import { colors, space } from "../src/theme";
import { Pressable, View } from "react-native";

export default function BuyerRequests() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  const { highlight } = useLocalSearchParams<{ highlight?: string }>();
  const [requests, setRequests] = useState<BuyerRequest[] | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await phone.client().buyerRequests();
      setRequests(result.rfqs);
      setPhase("ready");
    } catch (error) {
      setPhase(isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0) ? "offline" : "error");
    } finally {
      setRefreshing(false);
    }
  }, [phone.client]);

  useEffect(() => { void load(); }, [load]);

  if (!phone.home?.permissions.includes("order:read")) {
    return <ScreenState title={t("rfqs.denied")} />;
  }
  if (phase === "offline") return <ScreenState title={t("rfqs.offline")} action={t("action.retry")} onPress={() => void load()} />;
  if (phase === "error") return <ScreenState title={t("rfqs.error")} action={t("action.retry")} onPress={() => void load()} />;
  if (!requests) return <ScreenState title={t("rfqs.loading")} />;

  return (
    <Page testID="screen-buyer-rfqs" refreshing={refreshing} onRefresh={() => void load()}>
      <T kind="title">{t("rfqs.title")}</T>
      <T kind="body" tone="muted">{t("rfqs.subtitle")}</T>
      {requests.length === 0 ? <Notice>{t("rfqs.empty")}</Notice> : (
        <View style={{ gap: space.sm }}>
          {requests.map((request) => (
            <Pressable
              key={request.id}
              testID={`rfq-${request.id}`}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/quotes", params: { rfqId: request.id, name: request.productName || request.itemName || "" } })}
              style={{ backgroundColor: colors.card, borderColor: request.id === highlight ? colors.ink : colors.frame, borderWidth: 1, borderRadius: 16, padding: space.md, gap: space.xs }}
            >
              <T kind="headline">{request.productName || request.itemName || `${t("rfqs.fallback")} ${request.id.slice(0, 8)}`}</T>
              <T kind="caption" tone="muted">{`${t("rfqs.quantity")}: ${request.requestedQty}${request.unitOfMeasure ? ` ${request.unitOfMeasure}` : ""}`}</T>
              <T kind="caption" tone="muted">{`${t("rfqs.status")}: ${request.status}`}</T>
              <T kind="caption" tone="muted">{new Date(request.createdAt).toLocaleString("en-US")}</T>
              <T kind="caption">{t("rfqs.view")}</T>
            </Pressable>
          ))}
        </View>
      )}
      {phone.home.plan.capabilities.includes("compare-quotes") ? <Button label={t("rfqs.viewButton")} tone="quiet" onPress={() => router.push("/quotes")} /> : null}
    </Page>
  );
}
