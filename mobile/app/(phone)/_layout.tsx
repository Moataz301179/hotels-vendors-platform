import { Redirect, Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, type ComponentProps } from "react";
import { Pressable, Text, View, type ColorValue } from "react-native";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import { ScreenState } from "../../src/components/ui";
import { Wordmark } from "../../src/components/ui";
import { colors, fonts } from "../../src/theme";
import { BootSplash } from "../../src/components/BootSplash";
import { receivingTabs } from "../../src/navigation/receiving-tabs";
import { motionDuration, useReduceMotion } from "../../src/motion";

/**
 * Navigation is classified by receiving state, not by consumer commerce
 * functions. The rejected strip was Home · Catalog · Orders · Alerts · Account
 * (a MaxAB/Cartona buyer pattern). The classification itself lives in
 * `src/navigation/receiving-tabs.ts` so the no-auth review gallery renders the
 * exact same tabs as production.
 *
 * Hotel receivers get Receipts → Inspection → Variances → AP handoff
 * (procurement/finance terminology, not consumer labels). Supplier and carrier
 * workspaces keep their own operational states, never a consumer catalogue
 * taxonomy. Account stays reachable as a header action, not a tab.
 */
export default function PhoneLayout() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (phone.home?.plan.workspace === "desk") router.replace("/desk");
  }, [phone.home, router]);

  if (!phone.isLoaded) return <BootSplash />;
  if (!phone.isSignedIn) return <Redirect href="/sign-in" />;
  if (phone.phase === "config") return <BootSplash />;
  if (phone.phase === "loading" || !phone.home) {
    const failureDetail = phone.failure
      ? phone.failure.code === "HOVIN_ROLE_NOT_ALLOWED"
        ? t("state.roleRestricted")
        : phone.failure.code === "WORKSPACE_ACCESS_UNCONFIRMED"
          ? t("state.workspaceUnconfirmed")
          : `${t("state.reason")} HTTP ${phone.failure.status} ${phone.failure.code}`
      : undefined;
    if (phone.phase === "offline")
      return (
        <ScreenState
          title={t("state.offline")}
          detail={failureDetail}
          action={t("action.retry")}
          onPress={() => void phone.refresh()}
          secondaryLabel={t("action.switchAccount")}
          onSecondary={() => { void phone.signOut().catch(() => undefined).finally(() => router.replace("/sign-in")); }}
        />
      );
    if (phone.phase === "error")
      return (
        <ScreenState
          title={t("state.error")}
          detail={failureDetail}
          action={t("action.retry")}
          onPress={() => void phone.refresh()}
          secondaryLabel={t("action.switchAccount")}
          onSecondary={() => { void phone.signOut().catch(() => undefined).finally(() => router.replace("/sign-in")); }}
        />
      );
    return <BootSplash />;
  }
  if (phone.home.plan.workspace === "desk") return <BootSplash />;

  const tabs = receivingTabs({
    workspace: phone.home.plan.workspace,
    canAlert: phone.home.plan.capabilities.includes("notifications"),
    unread: phone.home.unread,
  });

  type IconName = ComponentProps<typeof Ionicons>["name"];
  const tabIcon = (on: IconName, off: IconName) => {
    function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
      return <Ionicons name={focused ? on : off} size={size} color={typeof color === "string" ? color : colors.ink} />;
    }
    return TabIcon;
  };

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.chrome },
        headerTintColor: colors.chromeText,
        headerTitle: () => <Wordmark width={112} />,
        headerRight: () => (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Pressable
              onPress={() => router.push("/account")}
              accessibilityRole="button"
              accessibilityLabel={t("nav.account")}
              testID="header-account"
              hitSlop={8}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                minHeight: 44,
                paddingHorizontal: 6,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Ionicons name="person-circle-outline" size={20} color={colors.chromeText} />
              <Text style={{ color: colors.chromeText, fontFamily: fonts.bodyMedium, fontSize: 12 }}>
                {t("nav.account")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => { void phone.signOut().catch(() => undefined).finally(() => router.replace("/sign-in")); }}
              accessibilityRole="button"
              accessibilityLabel={t("action.signOut")}
              testID="header-sign-out"
              hitSlop={8}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 6,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ color: colors.chromeText, fontFamily: fonts.bodyMedium, fontSize: 12 }}>
                {t("action.signOut")}
              </Text>
            </Pressable>
          </View>
        ),
        tabBarStyle: { backgroundColor: colors.chrome, borderTopColor: colors.frame, borderTopWidth: 1, height: 58, paddingBottom: 6, paddingTop: 4 },
        tabBarActiveTintColor: colors.chromeText,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 0.2 },
        sceneStyle: { backgroundColor: colors.paperDeep },
        // Pre-mount every tab once so switching tabs renders its content
        // immediately instead of paying a cold mount + fetch per switch
        // (owner report 2026-12-29: no loading latency inside the app).
        lazy: false,
        animation: reduceMotion ? "none" : "fade",
        transitionSpec: reduceMotion ? undefined : { animation: "timing", config: { duration: motionDuration.ui } },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.titleKey),
            href: tab.visible ? undefined : null,
            tabBarIcon: tabIcon(tab.on, tab.off),
            tabBarBadge: tab.badge,
          }}
        />
      ))}
      {/* Destinations, never classifications. */}
      <Tabs.Screen name="account" options={{ href: null }} />
      <Tabs.Screen name="assistant" options={{ href: null }} />
      <Tabs.Screen name="catalog" options={{ href: null }} />
      <Tabs.Screen name="stock" options={{ href: null }} />
      <Tabs.Screen name="count" options={{ href: null }} />
      <Tabs.Screen name="funding-task" options={{ href: null }} />
    </Tabs>
  );
}
