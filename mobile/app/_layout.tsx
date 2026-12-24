import "react-native-gesture-handler";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts as useJakarta,
} from "@expo-google-fonts/plus-jakarta-sans";
import { SplashScreen, Stack } from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { LaunchSequence } from "../src/components/LaunchSequence";
import { LocaleProvider, useLocale } from "../src/i18n";
import { useReduceMotion } from "../src/motion";
import { PhoneProvider } from "../src/session/usePhone";
import { ConfigSurface } from "../src/screens/surfaces";
import { colors, fonts } from "../src/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const visualReview = process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW === "1";
const AUTH_STARTUP_TIMEOUT_MS = 8_000;

function Direction({ children }: { children: ReactNode }) {
  const { isRtl } = useLocale();
  return <View style={{ flex: 1, direction: isRtl ? "rtl" : "ltr" }}>{children}</View>;
}

function AppStack() {
  const { t } = useLocale();
  const reduceMotion = useReduceMotion();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.chrome },
        headerTintColor: colors.chromeText,
        headerTitleStyle: { color: colors.chromeText, fontFamily: fonts.displaySemibold },
        contentStyle: { backgroundColor: colors.paper },
        animation: reduceMotion ? "fade" : "slide_from_right",
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(phone)" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="review" options={{ headerShown: false, animation: "none" }} />
      <Stack.Screen name="catalog" options={{ title: t("catalog.title") }} />
      <Stack.Screen name="rfqs" options={{ title: t("work.rfqs") }} />
      <Stack.Screen name="quotes" options={{ title: t("quotes.title") }} />
      <Stack.Screen name="orders" options={{ title: t("orders.title") }} />
      <Stack.Screen name="requests" options={{ title: t("work.requests") }} />
      <Stack.Screen name="order/[id]" options={{ title: t("tracking.referred") }} />
      <Stack.Screen name="receive/[orderId]" options={{ title: t("receive.title") }} />
      <Stack.Screen name="respond/[rfqId]" options={{ title: t("respond.title") }} />
      <Stack.Screen name="desk" options={{ title: t("desk.title"), headerShown: false }} />
    </Stack>
  );
}

/**
 * Holds the launch surface until the mark has played and the session has
 * settled — so the next thing the receiver sees is either Clerk's own
 * sign-in or home, never a loading screen. A stalled Clerk session releases
 * the surface after 8s rather than trapping the user on the logo.
 */
function LaunchGate({ onHidden }: { onHidden: () => void }) {
  const { isLoaded } = useAuth();
  const [authSettled, setAuthSettled] = useState(false);

  useEffect(() => {
    if (isLoaded) setAuthSettled(true);
  }, [isLoaded]);

  useEffect(() => {
    if (authSettled) return;
    const timer = setTimeout(() => setAuthSettled(true), AUTH_STARTUP_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [authSettled]);

  return <LaunchSequence ready={authSettled} onHidden={onHidden} />;
}

export default function RootLayout() {
  const [jakartaLoaded, jakartaError] = useJakarta({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const fontsReady = jakartaLoaded || Boolean(jakartaError);
  const [launchDone, setLaunchDone] = useState(false);
  const finishLaunch = useCallback(() => setLaunchDone(true), []);

  const tree = (
    <LocaleProvider>
      <Direction>
        <AppStack />
      </Direction>
    </LocaleProvider>
  );

  useEffect(() => {
    // Surfaces with no launch sequence must still release the native splash.
    if (visualReview || !publishableKey) void SplashScreen.hideAsync();
  }, []);

  if (visualReview) return tree;
  if (!publishableKey) {
    return (
      <LocaleProvider>
        <ConfigSurface />
      </LocaleProvider>
    );
  }

  const launchVisible = fontsReady && !launchDone;

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <PhoneProvider>
        <LocaleProvider>
          <View style={{ flex: 1, backgroundColor: colors.paper }}>
            <Direction>
              <AppStack />
            </Direction>
            {launchVisible ? <LaunchGate onHidden={finishLaunch} /> : null}
          </View>
        </LocaleProvider>
      </PhoneProvider>
    </ClerkProvider>
  );
}
