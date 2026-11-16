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
  const { language } = useLocale();
  const router = useRouter();
  const { highlight } = useLocalSearchParams<{ highlight?: string }>();
  const arabic = language === "ar";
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
    return <ScreenState title={arabic ? "هذا الحساب لا يملك صلاحية عرض طلبات الأسعار." : "This account cannot view RFQs."} />;
  }
  if (phase === "offline") return <ScreenState title={arabic ? "لا اتصال بالسجلات." : "Cannot reach account records."} action={arabic ? "حاول مجدداً" : "Try again"} onPress={() => void load()} />;
  if (phase === "error") return <ScreenState title={arabic ? "تعذّر تحميل طلبات الأسعار." : "Could not load RFQs."} action={arabic ? "حاول مجدداً" : "Try again"} onPress={() => void load()} />;
  if (!requests) return <ScreenState title={arabic ? "جارٍ تحميل طلبات الأسعار…" : "Loading RFQs…"} />;

  return (
    <Page testID="screen-buyer-rfqs" refreshing={refreshing} onRefresh={() => void load()}>
      <T kind="title">{arabic ? "طلبات الأسعار" : "RFQs"}</T>
      <T kind="body" tone="muted">{arabic ? "طلبات هذا الحساب وحالتها المسجّلة. تبقى هوية المورّد محجوبة." : "Requests and recorded status for this account. Vendor identity remains sealed."}</T>
      {requests.length === 0 ? <Notice>{arabic ? "لا طلبات أسعار مسجّلة لهذا الحساب." : "No RFQs have been recorded for this account."}</Notice> : (
        <View style={{ gap: space.sm }}>
          {requests.map((request) => (
            <Pressable
              key={request.id}
              testID={`rfq-${request.id}`}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/quotes", params: { rfqId: request.id, name: request.productName || request.itemName || "" } })}
              style={{ backgroundColor: colors.card, borderColor: request.id === highlight ? colors.ink : colors.frame, borderWidth: 1, borderRadius: 16, padding: space.md, gap: space.xs }}
            >
              <T kind="headline">{request.productName || request.itemName || `${arabic ? "طلب" : "Request"} ${request.id.slice(0, 8)}`}</T>
              <T kind="caption" tone="muted">{`${arabic ? "الكمية" : "Quantity"}: ${request.requestedQty}${request.unitOfMeasure ? ` ${request.unitOfMeasure}` : ""}`}</T>
              <T kind="caption" tone="muted">{`${arabic ? "الحالة" : "Status"}: ${request.status}`}</T>
              <T kind="caption" tone="muted">{new Date(request.createdAt).toLocaleString(arabic ? "ar-EG" : "en-US")}</T>
              <T kind="caption">{arabic ? "عرض العروض المسجّلة ←" : "View recorded quotes →"}</T>
            </Pressable>
          ))}
        </View>
      )}
      {phone.home.plan.capabilities.includes("compare-quotes") ? <Button label={arabic ? "عرض العروض المسجّلة" : "View recorded quotes"} tone="quiet" onPress={() => router.push("/quotes")} /> : null}
    </Page>
  );
}
