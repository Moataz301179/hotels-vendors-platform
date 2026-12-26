import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePhoneContext } from "../../src/session/usePhone";
import { useLocale } from "../../src/i18n";
import { colors, space } from "../../src/theme";
import { Notice, Pan, ScreenState, T } from "../../src/components/ui";
import { Page } from "../../src/screens/surfaces";
import type { AdminAutonomy, AdminMonitor } from "../../src/api/hovin";

/**
 * Administrator network desk, on the phone.
 *
 * Administrators were previously handed off to Safari for every tab, which
 * meant the role responsible for the network had no mobile surface at all
 * (owner report 2026-12-27). This screen reads the same endpoints the web desk
 * uses: the live counts, and the records the autonomy policy escalated with the
 * reasons it escalated them.
 *
 * Read-only by design. Policy changes, authority-matrix edits and bulk
 * operations stay on the web desk; the phone is for seeing state and handling
 * an exception.
 */
export default function AdminHome() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const [monitor, setMonitor] = useState<AdminMonitor | null>(null);
  const [autonomy, setAutonomy] = useState<AdminAutonomy | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const client = phone.client();
      const [nextMonitor, nextAutonomy] = await Promise.all([client.adminMonitor(), client.adminAutonomy()]);
      setMonitor(nextMonitor);
      setAutonomy(nextAutonomy);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("state.error"));
    } finally {
      setRefreshing(false);
    }
  }, [phone, t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!monitor && !error) return <ScreenState title={t("state.loading")} />;

  const waiting = monitor
    ? [
        { id: "approvals", icon: "checkmark-done-outline" as const, label: t("admin.approvals"), value: monitor.approvals.waiting },
        { id: "listings", icon: "file-tray-outline" as const, label: t("admin.listings"), value: monitor.catalog.pendingReview },
        { id: "suppliers", icon: "business-outline" as const, label: t("admin.suppliersPending"), value: monitor.suppliers.pending },
        { id: "returns", icon: "return-down-back-outline" as const, label: t("admin.returns"), value: monitor.returns.open },
        { id: "eta", icon: "document-text-outline" as const, label: t("admin.eta"), value: monitor.errors.etaFailed },
        { id: "accounts", icon: "people-outline" as const, label: t("admin.accounts"), value: monitor.accounts.pending },
      ]
    : [];

  const network = monitor
    ? [
        { id: "orders", label: t("admin.orders"), value: monitor.orders.total },
        { id: "suppliersTotal", label: t("admin.suppliers"), value: monitor.suppliers.total },
        { id: "live", label: t("admin.listingsLive"), value: monitor.catalog.active },
        { id: "requests", label: t("admin.requests"), value: monitor.requests.open },
      ]
    : [];

  const exceptions = autonomy?.candidates.filter((candidate) => candidate.decision.action === "ESCALATE") ?? [];

  return (
    <Page testID="screen-admin" refreshing={refreshing} onRefresh={() => void load()}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(122,78,156,0.16)", borderWidth: 1, borderColor: colors.frame }}>
          <Ionicons name="shield-checkmark-outline" size={22} color={colors.blue} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="headline">{t("admin.title")}</T>
          {monitor ? <T kind="caption" tone="muted">{`${monitor.activity.last24h} · ${t("admin.events24h")}`}</T> : null}
        </View>
      </View>

      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Pan style={{ gap: space.md }}>
        <T kind="label" tone="muted">{t("admin.waiting")}</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {waiting.map((item) => (
            <View
              key={item.id}
              style={{
                flexBasis: "47%",
                flexGrow: 1,
                gap: 4,
                padding: 12,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: item.value > 0 ? colors.blue : colors.frame,
                backgroundColor: colors.card,
              }}
            >
              <Ionicons name={item.icon} size={16} color={item.value > 0 ? colors.blue : colors.muted} />
              <T kind="title">{String(item.value)}</T>
              <T kind="caption" tone="muted">{item.label}</T>
            </View>
          ))}
        </View>
      </Pan>

      <Pan style={{ gap: space.md }}>
        <T kind="label" tone="muted">{t("admin.networkSection")}</T>
        {network.map((item) => (
          <View key={item.id} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <T kind="body" tone="muted">{item.label}</T>
            <T kind="headline">{String(item.value)}</T>
          </View>
        ))}
      </Pan>

      <Pan style={{ gap: space.sm }}>
        <T kind="label" tone="muted">{t("admin.exceptions")}</T>
        {autonomy === null ? (
          <T kind="caption" tone="muted">{t("state.loading")}</T>
        ) : exceptions.length === 0 ? (
          <T kind="caption" tone="muted">{t("admin.none")}</T>
        ) : (
          exceptions.map((candidate) => (
            <View key={`${candidate.entity}-${candidate.id}`} style={{ gap: 3, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
              <T kind="body">{candidate.label}</T>
              <T kind="caption" tone="muted">
                {`${candidate.supplier ? `${candidate.supplier} · ` : ""}${candidate.detail}`}
              </T>
              <T kind="caption" tone="muted">{candidate.decision.reasons.join(" ")}</T>
            </View>
          ))
        )}
      </Pan>
    </Page>
  );
}
