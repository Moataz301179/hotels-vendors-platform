import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, View } from "react-native";
import { useNavigation, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePhoneContext } from "../../src/session/usePhone";
import { useLocale } from "../../src/i18n";
import { colors, neon, neonIconTile, space } from "../../src/theme";
import { Button, Notice, Pan, ScreenState, T } from "../../src/components/ui";
import { HovinLoader } from "../../src/components/HovinLoader";
import { Page } from "../../src/screens/surfaces";
import type { AdminAutonomy, AdminMonitor } from "../../src/api/hovin";

/** Apple-style dashboard accents from the owner's reference (2026-12-29). */
const AC = {
  green: "#30D158",
  greenWash: "rgba(48,209,88,0.14)",
  greenFrame: "rgba(48,209,88,0.45)",
  amber: "#FFB020",
  amberWash: "rgba(255,176,32,0.16)",
  amberFrame: "rgba(255,176,32,0.5)",
  greyTile: "rgba(242,238,232,0.08)",
  greyFrame: "rgba(242,238,232,0.16)",
  pulse: "#A77BD4",
  // Raised light-on-black card surfaces (owner direction 2026-12-29): cards
  // must read as a lighter panel with symbols and icons, not black-on-black.
  card: "#1B1B22",
  cardAlt: "#20202A",
  telemetry: "#1A1824",
  tileGrey: "rgba(242,238,232,0.16)",
  tilePurple: "rgba(122,78,156,0.34)",
  tileGreen: "rgba(48,209,88,0.22)",
  tileAmber: "rgba(255,176,32,0.22)",
} as const;

type Tone = "purple" | "grey" | "green" | "amber";

type Metric = {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: number;
  suffix?: string;
  tone?: Tone;
  path: string;
};

function toneColors(tone: Tone) {
  if (tone === "green") return { tint: AC.green, bg: AC.tileGreen, border: AC.greenFrame };
  if (tone === "amber") return { tint: AC.amber, bg: AC.tileAmber, border: AC.amberFrame };
  if (tone === "grey") return { tint: colors.ink, bg: AC.tileGrey, border: "rgba(242,238,232,0.22)" };
  return { tint: "#C9A7F0", bg: AC.tilePurple, border: "rgba(122,78,156,0.6)" };
}

function initialsOf(name: string) {
  const parts = name.replace(/[^\p{L}\p{N} ]+/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "HV";
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

/** Seven-day activity pulse drawn with plain views — real daily counts only. */
function Sparkline({ primary, secondary }: { primary: number[]; secondary: number[] }) {
  const [width, setWidth] = useState(0);
  const height = 68;
  const pad = 8;
  const count = Math.max(primary.length, secondary.length, 2);
  const max = Math.max(1, ...primary, ...secondary);
  const points = (data: number[]) =>
    data.map((value, index) => ({
      x: (index / Math.max(1, count - 1)) * Math.max(0, width - pad * 2) + pad,
      y: height - pad - (value / max) * (height - pad * 2),
    }));
  const renderLine = (data: number[], color: string, dots: boolean) => {
    const pts = points(data);
    return (
      <>
        {pts.slice(1).map((p, i) => {
          const a = pts[i];
          const dx = p.x - a.x;
          const dy = p.y - a.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const angle = Math.atan2(dy, dx);
          return (
            <View
              key={`${color}-${i}`}
              style={{
                position: "absolute",
                left: a.x,
                top: a.y - 1,
                width: len,
                height: 2,
                borderRadius: 1,
                backgroundColor: color,
                transformOrigin: "0% 50%",
                transform: [{ rotate: `${angle}rad` }],
              }}
            />
          );
        })}
        {dots
          ? pts.map((p, i) => (
              <View
                key={`dot-${i}`}
                style={{ position: "absolute", left: p.x - 2.5, top: p.y - 2.5, width: 5, height: 5, borderRadius: 2.5, backgroundColor: color }}
              />
            ))
          : null}
      </>
    );
  };
  return (
    <View style={{ height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? (
        <>
          {renderLine(secondary, "rgba(242,238,232,0.28)", false)}
          {renderLine(primary, AC.pulse, true)}
        </>
      ) : null}
    </View>
  );
}

/**
 * Administrator network desk, on the phone (owner direction 2026-12-29).
 *
 * Apple-design dashboard layout from the owner's reference: identity header
 * with the HOVIN logo and role chip, a health pill, the telemetry card with
 * the 7-day pulse, the "waiting for review" grid with coloured icon tiles and
 * a pending badge, the ETA / returns status pills, then the catalogue and
 * supplier register breakdown. Every figure is a tappable card that opens the
 * web desk through a short-lived Clerk ticket minted for this actor.
 *
 * Register figures come from the catalogue of record and the supplier
 * register snapshot (owner update 2026-12-29: 2,943 items, Furniture 544,
 * Tableware 49, Food & beverage 292 with 59% produce, 397 suppliers), never
 * from the operational Product/Supplier tables. A phone build can reach an
 * older server before a deploy lands, so a missing counter falls back to zero.
 */
export default function AdminHome() {
  const phone = usePhoneContext();
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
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

  // While the desk is still loading, hide the tab header and tab bar so the
  // launch surface is only the HOVIN mark — no Account or Sign out controls
  // floating above the loader (owner report 2026-12-29).
  const booted = Boolean(monitor || error);
  useEffect(() => {
    navigation.setOptions({
      tabBarStyle: booted
        ? { backgroundColor: colors.chrome, borderTopColor: colors.frame, borderTopWidth: 1, height: 58, paddingBottom: 6, paddingTop: 4 }
        : { display: "none" },
    });
  }, [booted, navigation]);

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

  const registry = monitor?.registry;
  const etaFailed = monitor?.errors.etaFailed ?? 0;
  const etaHealthy = etaFailed === 0;

  const queue: Metric[] = monitor
    ? [
        { id: "accounts", icon: "people-outline", label: t("admin.accounts"), value: monitor.accounts.pending, tone: "purple", path: deskBase },
        { id: "listings", icon: "file-tray-outline", label: t("admin.listings"), value: monitor.catalog.pendingReview, tone: "grey", path: `${deskBase}/catalog/review` },
        { id: "suppliers", icon: "business-outline", label: t("admin.suppliersPending"), value: monitor.suppliers.pending, tone: "green", path: `${deskBase}/suppliers/review` },
      ]
    : [];
  const pendingTotal = queue.reduce((sum, item) => sum + item.value, 0) + (monitor?.returns.open ?? 0) + etaFailed;

  // Owner direction 2026-12-29: state the catalogue total and the supplier
  // register total for certain; the category breakdown (Furniture 544,
  // Tableware 49, Food & beverage 292, 59% fruit & vegetables) appears only
  // when the server supplies it, never as a misleading zero.
  const register: Metric[] = monitor
    ? [
        { id: "catalog", icon: "cube-outline", label: t("admin.listingsCatalog"), value: registry?.products ?? 0, tone: "purple", path: `${deskBase}/catalog/review` },
        { id: "suppliersRegistry", icon: "business-outline", label: t("admin.suppliers"), value: registry?.suppliers ?? 0, tone: "purple", path: `${deskBase}/suppliers/review` },
        ...((registry?.furniture ?? 0) > 0
          ? [{ id: "furniture", icon: "home-outline" as const, label: t("admin.furniture"), value: registry!.furniture, tone: "grey" as const, path: `${deskBase}/catalog/review` }]
          : []),
        ...((registry?.tableware ?? 0) > 0
          ? [{ id: "tableware", icon: "restaurant-outline" as const, label: t("admin.tableware"), value: registry!.tableware, tone: "grey" as const, path: `${deskBase}/catalog/review` }]
          : []),
        ...((registry?.foodAndBeverage ?? 0) > 0
          ? [{ id: "foodBeverage", icon: "nutrition-outline" as const, label: t("admin.foodBeverage"), value: registry!.foodAndBeverage, tone: "green" as const, path: `${deskBase}/catalog/review` }]
          : []),
        ...((registry?.produceSharePercent ?? 0) > 0
          ? [{ id: "produceShare", icon: "leaf-outline" as const, label: t("admin.produceShare"), value: registry!.produceSharePercent, suffix: "%", tone: "green" as const, path: `${deskBase}/catalog/review` }]
          : []),
        ...((registry?.areas ?? 0) > 0
          ? [{ id: "areas", icon: "grid-outline" as const, label: t("admin.areas"), value: registry!.areas, tone: "purple" as const, path: deskBase }]
          : []),
      ]
    : [];

  const exceptions = autonomy?.candidates.filter((candidate) => candidate.decision.action === "ESCALATE") ?? [];

  const queueCard = (item: Metric) => {
    const colorsFor = toneColors(item.tone ?? "purple");
    const key = `queue-${item.id}`;
    const busy = opening === key;
    return (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        accessibilityLabel={`${item.label}: ${item.value}`}
        testID={`admin-queue-${item.id}`}
        disabled={opening !== null}
        onPress={() => openDesk(item.path, key)}
        style={({ pressed }) => ({
          flexBasis: "48%",
          flexGrow: 0,
          minHeight: 118,
          gap: 8,
          padding: 14,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: "rgba(122,78,156,0.5)",
          backgroundColor: AC.card,
          ...neon.glow,
          opacity: pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colorsFor.bg, borderWidth: 1, borderColor: colorsFor.border }}>
            <Ionicons name={item.icon} size={19} color={colorsFor.tint} />
          </View>
          {busy ? <ActivityIndicator size="small" color={colors.blue} /> : <Ionicons name="chevron-forward" size={16} color={colors.muted} />}
        </View>
        <T kind="title" style={{ fontSize: 26, lineHeight: 30 }}>{String(item.value)}</T>
        <T kind="caption" tone="muted">{item.label}</T>
      </Pressable>
    );
  };

  const metricCard = (item: Metric) => {
    const colorsFor = toneColors(item.tone ?? "purple");
    const key = `metric-${item.id}`;
    const busy = opening === key;
    return (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        accessibilityLabel={`${item.label}: ${item.value}`}
        testID={`admin-metric-${item.id}`}
        disabled={opening !== null}
        onPress={() => openDesk(item.path, key)}
        style={({ pressed }) => ({
          flexBasis: "48%",
          flexGrow: 0,
          minHeight: 104,
          gap: 6,
          padding: 13,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: "rgba(122,78,156,0.42)",
          backgroundColor: AC.cardAlt,
          ...neon.glow,
          opacity: pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: colorsFor.bg, borderWidth: 1, borderColor: colorsFor.border }}>
            <Ionicons name={item.icon} size={15} color={colorsFor.tint} />
          </View>
          {busy ? <ActivityIndicator size="small" color={colors.blue} /> : <Ionicons name="chevron-forward" size={14} color={colors.muted} />}
        </View>
        <T kind="title" style={{ fontSize: 22, lineHeight: 26 }}>{`${item.value}${item.suffix ?? ""}`}</T>
        <T kind="caption" tone="muted">{item.label}</T>
      </Pressable>
    );
  };

  const accountName = phone.home?.account.name || phone.home?.account.email || t("nav.account");
  const accountEmail = phone.home?.account.email ?? "";
  const accountRole = phone.home?.account.role ?? "";
  const primarySeries = monitor?.activity.orderSeries ?? [];
  const auditSeries = monitor?.activity.auditSeries ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.paperDeep, paddingTop: insets.top }}>
    <Page testID="screen-admin" refreshing={refreshing} onRefresh={() => void load()}>
      {/* Single header row from the owner's reference: brand lockup · HOVIN
          tile · avatar (opens Account) · role pill. No name/email noise and no
          separate Account icon. */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Image source={require("../../assets/hv-wordmark.png")} resizeMode="contain" style={{ width: 102, height: 24 }} accessibilityLabel="HOTELS VENDORS" />
        <View style={{ backgroundColor: colors.cardWhite, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 4 }}>
          <Image source={require("../../assets/hovin-wordmark.png")} resizeMode="contain" style={{ width: 52, height: 17 }} accessibilityLabel="HOVIN" />
        </View>
        <View style={{ flex: 1 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("nav.account")}: ${accountName} ${accountEmail}`}
          testID="admin-identity"
          onPress={() => router.push("/account")}
          hitSlop={8}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, opacity: pressed ? 0.7 : 1 })}
        >
          <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: AC.greyTile, borderWidth: 1, borderColor: "rgba(242,238,232,0.22)" }}>
            <T kind="caption" style={{ color: colors.cardWhite, fontFamily: undefined }}>{initialsOf(accountName)}</T>
          </View>
          {accountRole ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: AC.amberWash, borderWidth: 1, borderColor: "rgba(255,176,32,0.45)" }}>
              <Ionicons name="shield-checkmark" size={11} color={AC.amber} />
              <T kind="caption" style={{ color: AC.amber, fontFamily: undefined, fontSize: 10, letterSpacing: 0.6 }}>{accountRole.toUpperCase()}</T>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Title + health pill */}
      <View style={{ gap: 10 }}>
        <T kind="hero" style={{ fontSize: 34, lineHeight: 40, letterSpacing: -0.9 }}>{t("admin.title")}</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: etaHealthy ? AC.greenWash : AC.amberWash, borderWidth: 1, borderColor: etaHealthy ? AC.greenFrame : AC.amberFrame }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: etaHealthy ? AC.green : AC.amber }} />
            <T kind="caption" style={{ color: etaHealthy ? AC.green : AC.amber, fontFamily: undefined }}>
              {etaHealthy ? t("admin.etaHealthy") : `${etaFailed} · ${t("admin.eta")}`}
            </T>
          </View>
        </View>
      </View>

      {error ? <Notice tone="danger">{error}</Notice> : null}
      {deskError ? <Notice tone="danger">{deskError}</Notice> : null}

      {/* Telemetry card with the 7-day pulse */}
      <Pan style={{ gap: 14, backgroundColor: AC.telemetry, borderColor: "rgba(122,78,156,0.5)" }}>
        <T kind="caption" tone="muted" style={{ letterSpacing: 1.1, fontFamily: undefined }}>{t("admin.telemetry").toUpperCase()}</T>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <T kind="hero" style={{ fontSize: 30, lineHeight: 34 }}>{String(registry?.suppliers ?? 0)}</T>
            <T kind="caption" tone="muted">{t("admin.suppliers")}</T>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <T kind="hero" style={{ fontSize: 30, lineHeight: 34 }}>{String(registry?.products ?? 0)}</T>
            <T kind="caption" tone="muted">{t("admin.listingsCatalog")}</T>
          </View>
        </View>
        <Sparkline primary={primarySeries} secondary={auditSeries} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: AC.pulse }} />
            <T kind="caption" tone="muted">{t("admin.pulseOrders")}</T>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: "rgba(242,238,232,0.4)" }} />
            <T kind="caption" tone="muted">{t("admin.pulseAudit")}</T>
          </View>
        </View>
      </Pan>

      {/* Waiting for review */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <T kind="label" tone="muted">{t("admin.waiting").toUpperCase()}</T>
        <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: AC.amberWash, borderWidth: 1, borderColor: AC.amberFrame }}>
          <T kind="caption" style={{ color: AC.amber, fontFamily: undefined }}>{`${pendingTotal} ${t("admin.pending")}`}</T>
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {queue.map(queueCard)}
      </View>

      {/* ETA failures and returns open pills */}
      <View style={{ flexDirection: "row", gap: 10 }}>
        {([
          { id: "eta", icon: etaHealthy ? "checkmark-circle" : "alert-circle", label: `${etaFailed} · ${t("admin.eta")}`, value: etaFailed, tone: etaHealthy ? "green" : "amber", path: `${deskBase}/catalog/review` },
          { id: "returns", icon: "return-down-back", label: `${monitor?.returns.open ?? 0} · ${t("admin.returns")}`, value: monitor?.returns.open ?? 0, tone: "grey", path: deskBase },
        ] as Array<{ id: string; icon: keyof typeof Ionicons.glyphMap; label: string; value: number; tone: Tone; path: string }>).map((pill) => {
          const colorsFor = toneColors(pill.tone);
          const key = `pill-${pill.id}`;
          return (
            <Pressable
              key={pill.id}
              accessibilityRole="button"
              accessibilityLabel={pill.label}
              testID={`admin-pill-${pill.id}`}
              disabled={opening !== null}
              onPress={() => openDesk(pill.path, key)}
              style={({ pressed }) => ({
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                minHeight: 46,
                paddingHorizontal: 12,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: "rgba(122,78,156,0.4)",
                backgroundColor: AC.card,
                opacity: pressed ? 0.82 : 1,
              })}
            >
              <Ionicons name={pill.icon} size={18} color={colorsFor.tint} />
              <T kind="caption" tone="muted" style={{ flex: 1 }}>{pill.label}</T>
              {opening === key ? <ActivityIndicator size="small" color={colors.blue} /> : null}
            </Pressable>
          );
        })}
      </View>

      {/* Catalogue and register */}
      <View style={{ gap: 4 }}>
        <T kind="label" tone="muted">{t("admin.networkSection").toUpperCase()}</T>
        <T kind="caption" tone="muted">{t("admin.registrySource")}</T>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {register.map(metricCard)}
      </View>

      {/* Exceptions that need a person */}
      <Pan style={{ gap: space.sm, backgroundColor: AC.cardAlt, borderColor: "rgba(122,78,156,0.4)" }}>
        <T kind="label" tone="muted">{t("admin.exceptions").toUpperCase()}</T>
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
    </View>
  );
}
