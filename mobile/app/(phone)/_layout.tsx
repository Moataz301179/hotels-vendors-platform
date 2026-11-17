import { Redirect, Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import { ScreenState } from "../../src/components/ui";
import { Wordmark } from "../../src/components/ui";
import { colors, fonts } from "../../src/theme";

export default function PhoneLayout() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  useEffect(() => {
    if (phone.home?.plan.workspace === "desk") router.replace("/desk");
  }, [phone.home, router]);
  if (!phone.isLoaded) return <ScreenState title={t("state.loading")} />;
  if (!phone.isSignedIn) return <Redirect href="/sign-in" />;
  if (phone.phase === "config") return <ScreenState title={t("state.error")} action={t("action.retry")} onPress={() => void phone.refresh()} />;
  if (phone.phase === "loading" || !phone.home) {
    if (phone.phase === "offline") return <ScreenState title={t("state.offline")} action={t("action.retry")} onPress={() => void phone.refresh()} />;
    if (phone.phase === "error") return <ScreenState title={t("state.error")} action={t("action.retry")} onPress={() => void phone.refresh()} />;
    return <ScreenState title={t("state.loading")} />;
  }
  if (phone.home.plan.workspace === "desk") return <ScreenState title={t("state.loading")} />;
  const alerts = phone.home.plan.capabilities.includes("notifications");
  const isHotel = phone.home.plan.workspace === "hotel";
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.chrome },
        headerTintColor: colors.chromeText,
        headerTitle: () => <Wordmark width={112} />,
        tabBarStyle: { backgroundColor: colors.chrome, borderTopColor: colors.frame, borderTopWidth: 1, height: 58, paddingBottom: 6, paddingTop: 4 },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.bodyRegular, fontSize: 11, letterSpacing: 0.2 },
        sceneStyle: { backgroundColor: colors.paperDeep },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("nav.today"), tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "home" : "home-outline"} color={typeof color === "string" ? color : colors.ink} size={size} /> }} />
      {/* Buyer IA (MaxAB/Cartona pattern): Home · Catalog · Orders · Alerts · Account.
          Work is the supplier workspace; the assistant stays a route, not a tab. */}
      <Tabs.Screen name="catalog" options={{ title: t("nav.catalog"), href: isHotel ? undefined : null, tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "grid" : "grid-outline"} color={typeof color === "string" ? color : colors.ink} size={size} /> }} />
      <Tabs.Screen name="orders" options={{ title: t("nav.orders"), href: isHotel ? undefined : null, tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "receipt" : "receipt-outline"} color={typeof color === "string" ? color : colors.ink} size={size} /> }} />
      <Tabs.Screen name="work" options={{ title: t("nav.work"), href: isHotel ? null : undefined, tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "grid" : "grid-outline"} color={typeof color === "string" ? color : colors.ink} size={size} /> }} />
      <Tabs.Screen name="assistant" options={{ title: t("nav.ai"), href: null, tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "sparkles" : "sparkles-outline"} color={typeof color === "string" ? color : colors.ink} size={size} /> }} />
      <Tabs.Screen name="alerts" options={{ title: t("nav.alerts"), href: alerts ? undefined : null, tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "notifications" : "notifications-outline"} color={typeof color === "string" ? color : colors.ink} size={size} /> }} />
      <Tabs.Screen name="account" options={{ title: t("nav.account"), tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "person-circle" : "person-circle-outline"} color={typeof color === "string" ? color : colors.ink} size={size} /> }} />
    </Tabs>
  );
}
