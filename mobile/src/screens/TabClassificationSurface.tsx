import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useWindowDimensions } from "react-native";
import { useLocale } from "../i18n";
import type { MessageKey } from "../i18n/messages";
import { receivingTabs, type ReceivingTab } from "../navigation/receiving-tabs";
import { colors, fonts, space } from "../theme";
import { T, Wordmark } from "../components/ui";

/**
 * No-auth visual review of the receiving classification. Every label, icon,
 * visibility rule and badge comes from `receivingTabs()`, the same model the
 * authenticated `(phone)` layout renders — so this preview cannot drift.
 */
const FRAMES: { workspace: "hotel" | "supplier" | "carrier-code"; labelKey: MessageKey; hint: string }[] = [
  { workspace: "hotel", labelKey: "nav.inbound", hint: "Receipt queue · Inspection · Variances · AP handoff" },
  { workspace: "supplier", labelKey: "nav.requests", hint: "RFQs · Fulfilment · Activity" },
  { workspace: "carrier-code", labelKey: "nav.shipments", hint: "Shipments · Activity" },
];

function TabBar({ tabs, activeIndex }: { tabs: ReceivingTab[]; activeIndex: number }) {
  const { t } = useLocale();
  return (
    <View style={{
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-around",
      backgroundColor: colors.chrome,
      borderTopWidth: 1,
      borderTopColor: colors.frame,
      height: 58,
      paddingTop: 6,
      paddingBottom: 6,
    }}>
      {tabs.map((tab, index) => {
        const active = index === activeIndex;
        const tint = active ? colors.blue : colors.muted;
        return (
          <View key={tab.name} style={{ flex: 1, alignItems: "center", gap: 3 }}>
            <View>
              <Ionicons name={active ? tab.on : tab.off} size={21} color={tint} />
              {tab.badge ? (
                <View style={{
                  position: "absolute", top: -4, right: -9, minWidth: 16, height: 16,
                  borderRadius: 8, backgroundColor: colors.blue, alignItems: "center", justifyContent: "center",
                  paddingHorizontal: 3,
                }}>
                  <T kind="caption" style={{ color: colors.onBlue, fontSize: 10, lineHeight: 13 }}>{tab.badge}</T>
                </View>
              ) : null}
            </View>
            <T kind="caption" style={{ color: tint, fontFamily: fonts.bodyMedium, fontSize: 11, letterSpacing: 0.2, textAlign: "center" }}>
              {t(tab.titleKey)}
            </T>
          </View>
        );
      })}
    </View>
  );
}

function Frame({ workspace, labelKey, hint }: { workspace: "hotel" | "supplier" | "carrier-code"; labelKey: MessageKey; hint: string }) {
  const { t } = useLocale();
  const tabs = receivingTabs({ workspace, canAlert: true, unread: 2 });
  const visible = tabs.filter((tab) => tab.visible);
  return (
    <View style={{ width: 360, maxWidth: "100%", gap: 8 }}>
      <View style={{ paddingHorizontal: 4 }}>
        <T kind="label">{t(labelKey)}</T>
        <T kind="caption" tone="muted">{hint}</T>
      </View>
      <View style={{
        height: 250,
        borderRadius: 20,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: colors.frame,
        backgroundColor: colors.paperDeep,
        justifyContent: "space-between",
      }}>
        {/* Chrome header — same furniture as the authenticated layout. */}
        <View style={{
          height: 54,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          backgroundColor: colors.chrome,
        }}>
          <Wordmark width={112} />
          <Ionicons name="person-circle-outline" size={22} color={colors.chromeText} />
        </View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Ionicons name="scan-outline" size={28} color={colors.blue} />
          <T kind="label" tone="muted">Receiving classification</T>
        </View>
        <TabBar tabs={visible} activeIndex={0} />
      </View>
    </View>
  );
}

export function TabClassificationSurface({ testID = "screen-tabs" }: { testID?: string }) {
  const { width } = useWindowDimensions();
  const row = width >= 1000;
  return (
    <ScrollView testID={testID} contentContainerStyle={{
      padding: space.lg,
      gap: space.xl,
      alignItems: "center",
      backgroundColor: colors.paper,
      flexGrow: 1,
    }}>
      <View style={{ gap: 4, alignItems: "center" }}>
        <T kind="title">Receiving classification</T>
        <T kind="caption" tone="muted">Visual review · not a live account · labels and rules from the production tab model</T>
      </View>
      <View style={{ flexDirection: row ? "row" : "column", gap: space.xl, flexWrap: "wrap", justifyContent: "center" }}>
        {FRAMES.map((frame) => <Frame key={frame.workspace} {...frame} />)}
      </View>
    </ScrollView>
  );
}
