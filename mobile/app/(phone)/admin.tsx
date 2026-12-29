import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { usePhoneContext } from "../../src/session/usePhone";
import { useLocale } from "../../src/i18n";
import { colors, neon, neonIconTile, space } from "../../src/theme";
import { Button, Notice, Pan, ScreenState, T } from "../../src/components/ui";
import { HovinLoader } from "../../src/components/HovinLoader";
import { Page } from "../../src/screens/surfaces";
import type { AdminAutonomy, AdminMonitor } from "../../src/api/hovin";

type Metric = {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: number;
  path: string;
};

/**
 * Administrator network desk, on the phone.
 *
 * Administrators were previously handed off to Safari for every tab, which
 * meant the role responsible for the network had no mobile surface at all
 * (owner report 2026-12-27). This screen reads the same endpoints the web desk
 * uses: the live counts, and the records the autonomy policy escalated with the
 * reasons it escalated them.
 *
 * Policy changes, authority-matrix edits and bulk operations stay on the web
 * desk. Every figure the server returns is a tappable card: the queue of work
 * waiting for a person, and the whole registry — hotels, suppliers, the full
 * catalogue and the orders executed (owner direction 2026-12-29). Opening a
 * card mints a short-lived Clerk ticket for this signed-in actor, so the web
 * desk opens as the same person instead of landing on an empty sign-in page.
 * Sign out stays on the phone.
 */
export default function AdminHome() {
  const phone = usePhoneContext();
  const router = useRouter();
  const { t } = useLocale();
  const [monitor, setMonitor] = useState<AdminMonitor | null>(null);
  const [autonomy, setAutonomy] = useState<AdminAutonomy | null>(null);
  const [error, setError] = useState("");
  const [deskError, setDeskError] = useState("");
  const [opening, setOpening] = useState<string | null>(null);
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
  }, [phone.client, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const deskBase = phone.home?.plan.deskPath || "/admin";
  const openDesk = useCallback(
    (path: string, key: string) => {
      if (opening) return;
      const target = path.startsWith("/") ? path : `/${path}`;
      setDeskError("");
      setOpening(key);
      void phone
        .client()
        .webDeskLink(target)
        .then(({ url }) => Linking.openURL(url))
        .catch(() => setDeskError(t("admin.handoffFailed")))
        .finally(() => setOpening(null));
    },
    [opening, phone, t],
  );

  if (!monitor && !error) return <ScreenState title={t("state.loading")} />;

  const waiting: Metric[] = monitor
    ? [
        { id: "approvals", icon: "checkmark-done-outline", label: t("admin.approvals"), value: monitor.approvals.waiting, path: deskBase },
        { id: "listings", icon: "file-tray-outline", label: t("admin.listings"), value: monitor.catalog.pendingReview, path: `${deskBase}/catalog/review` },
        { id: "suppliers", icon: "business-outline", label: t("admin.suppliersPending"), value: monitor.suppliers.pending, path: `${deskBase}/suppliers/review` },
        { id: "returns", icon: "return-down-back-outline", label: t("admin.returns"), value: monitor.returns.open, path: deskBase },
        { id: "eta", icon: "document-text-outline", label: t("admin.eta"), value: monitor.errors.etaFailed, path: deskBase },
        { id: "accounts", icon: "people-outline", label: t("admin.accounts"), value: monitor.accounts.pending, path: deskBase },
      ]
    : [];

  // Owner direction 2026-12-29: the desk states the whole registry, not only
  // the pendings — hotels on the platform, suppliers in the register, every
  // product in the catalogue of record, and the orders the network executed.
  // Register figures come from the same counts as /api/v1/public-counts
  // (2,943 products and 326 register suppliers on 2026-12-29), never from the
  // operational tables. Each figure is a tappable card that opens the desk
  // section where that work lives. A phone build can reach an older server
  // before the deploy lands, so a missing counter falls back to zero instead
  // of crashing the desk.
  const network: Metric[] = monitor
    ? [
        { id: "hotels", icon: "bed-outline", label: t("admin.hotels"), value: monitor.hotels?.total ?? 0, path: deskBase },
        { id: "suppliersRegistry", icon: "business-outline", label: t("admin.suppliers"), value: monitor.registry?.suppliers ?? 0, path: `${deskBase}/suppliers/review` },
        { id: "suppliersWithCatalogue", icon: "storefront-outline", label: t("admin.suppliersWithCatalogue"), value: monitor.registry?.suppliersWithCatalogue ?? 0, path: `${deskBase}/suppliers/review` },
        { id: "catalog", icon: "cube-outline", label: t("admin.listingsCatalog"), value: monitor.registry?.products ?? 0, path: `${deskBase}/catalog/review` },
        { id: "areas", icon: "grid-outline", label: t("admin.areas"), value: monitor.registry?.areas ?? 0, path: deskBase },
        { id: "ordersExecuted", icon: "checkmark-circle-outline", label: t("admin.ordersExecuted"), value: monitor.orders?.delivered ?? 0, path: deskBase },
        { id: "orders", icon: "receipt-outline", label: t("admin.orders"), value: monitor.orders.total, path: deskBase },
      ]
    : [];

  const exceptions = autonomy?.candidates.filter((candidate) => candidate.decision.action === "ESCALATE") ?? [];

  const metricCard = (item: Metric, kind: "queue" | "metric") => {
    const busy = opening === `${kind}-${item.id}`;
    const accent = item.value > 0;
    return (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        accessibilityLabel={`${item.label}: ${item.value}`}
        testID={`admin-${kind}-${item.id}`}
        disabled={opening !== null}
        onPress={() => openDesk(item.path, `${kind}-${item.id}`)}
        style={({ pressed }) => ({
          flexBasis: "47%",
          flexGrow: 1,
          minHeight: 96,
          gap: 4,
          padding: 12,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: accent ? colors.blue : neon.frame,
          ...neon.glow,
          backgroundColor: colors.card,
          opacity: pressed ? 0.82 : opening && !busy ? 0.6 : 1,
        })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Ionicons name={item.icon} size={18} color={accent ? colors.blue : colors.muted} />
          {busy ? <ActivityIndicator size="small" color={colors.blue} /> : <Ionicons name="chevron-forward" size={14} color={colors.muted} />}
        </View>
        <T kind="title">{String(item.value)}</T>
        <T kind="caption" tone="muted">{item.label}</T>
      </Pressable>
    );
  };

  return (
    <Page testID="screen-admin" refreshing={refreshing} onRefresh={() => void load()}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
          <Ionicons name="shield-checkmark-outline" size={22} color={colors.blue} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="headline">{t("admin.title")}</T>
          {monitor ? <T kind="caption" tone="muted">{`${monitor.activity.last24h} · ${t("admin.events24h")}`}</T> : null}
        </View>
      </View>

      {phone.home ? (
        <Pan style={{ gap: space.xs }}>
          <T kind="caption" tone="muted">{t("nav.account")}</T>
          <T kind="body">{phone.home.account.name || phone.home.account.email || t("nav.account")}</T>
          {phone.home.account.email ? <T kind="caption" tone="muted">{phone.home.account.email}</T> : null}
          <T kind="caption" tone="muted">{`${t("account.role")}: ${phone.home.account.role}`}</T>
        </Pan>
      ) : null}

      {error ? <Notice tone="danger">{error}</Notice> : null}
      {deskError ? <Notice tone="danger">{deskError}</Notice> : null}

      <Pan style={{ gap: space.md }}>
        <T kind="label" tone="muted">{t("admin.waiting")}</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {waiting.map((item) => metricCard(item, "queue"))}
        </View>
      </Pan>

      <Pan style={{ gap: space.md }}>
        <T kind="label" tone="muted">{t("admin.networkSection")}</T>
        <T kind="caption" tone="muted">{t("admin.registrySource")}</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {network.map((item) => metricCard(item, "metric"))}
        </View>
      </Pan>

      <Pan style={{ gap: space.sm }}>
        <T kind="label" tone="muted">{t("admin.exceptions")}</T>
        {autonomy === null ? (
          <HovinLoader width={96} />
        ) : exceptions.length === 0 ? (
          <T kind="caption" tone="muted">{t("admin.none")}</T>
        ) : (
          exceptions.map((candidate) => (
            <Pressable
              key={`${candidate.entity}-${candidate.id}`}
              accessibilityRole="button"
              accessibilityLabel={candidate.label}
              testID={`admin-exception-${candidate.entity}-${candidate.id}`}
              onPress={() => openDesk(deskBase, `exception-${candidate.entity}-${candidate.id}`)}
              style={({ pressed }) => ({ gap: 3, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.lineSoft, opacity: pressed ? 0.82 : 1 })}
            >
              <T kind="body">{candidate.label}</T>
              <T kind="caption" tone="muted">
                {`${candidate.supplier ? `${candidate.supplier} · ` : ""}${candidate.detail}`}
              </T>
              <T kind="caption" tone="muted">{candidate.decision.reasons.join(" ")}</T>
            </Pressable>
          ))
        )}
      </Pan>
      <Button
        label={t("action.openDesk")}
        tone="quiet"
        onPress={() => openDesk(deskBase, "open-desk")}
        testID="admin-open-desk"
      />
      <Button
        label={t("action.signOut")}
        tone="quiet"
        onPress={() => { void phone.signOut().catch(() => undefined).finally(() => router.replace("/sign-in")); }}
        testID="admin-sign-out"
      />
    </Page>
  );
}
