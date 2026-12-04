import "react-native-gesture-handler";
import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts as useJakarta,
} from "@expo-google-fonts/plus-jakarta-sans";
import { SplashScreen, Stack } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Text, View } from "react-native";
import { LocaleProvider, useLocale } from "../src/i18n";
import { useReduceMotion } from "../src/motion";
import { ClerkAppSessionProvider, DevAppSessionProvider } from "../src/session/appSession";
import { PhoneProvider } from "../src/session/usePhone";
import { ConfigSurface } from "../src/screens/surfaces";
import { runtimeDevSignInEnabled } from "../src/release/devSignInRuntime";
import { visualReviewEnabled } from "../src/release/visualReview";
import { colors, fonts } from "../src/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
// Hard defense: the no-auth gallery bypass may never compile into a release
// path. A leaked EXPO_PUBLIC_* flag in production still gets Clerk + tenant
// session enforcement below.
const visualReview = visualReviewEnabled({
  isDev: typeof __DEV__ !== "undefined" && __DEV__,
  flag: process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW,
});
// Gallery wins; the two bypasses are never active in the same build.
const devSignIn = runtimeDevSignInEnabled();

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
      <Stack.Screen name="dev-sign-in" options={{ headerShown: false }} />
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
 * Launch lockup supplied in the splash mockups: the approved HOVIN wordmark
 * with the parent signature beneath it, on the brand charcoal field. It holds
 * until Plus Jakarta Sans is ready, so the first painted frame is branded
 * rather than a blank rectangle.
 */
/**
 * Launch intro, built from the UI Pro Max "Subtle" motion tier and filtered
 * through the owner's design rules (no glass, no gradients, no OLED smear):
 *
 * - Entrance: opacity + 12px rise, 420ms cubic-out (power1.out), 0.98 → 1 scale.
 * - Signature: 300ms fade, 80ms after the logo starts.
 * - Loading trace: one 64px hairline with a 22px cobalt segment, 1400ms
 *   sine-in-out loop — the database's Loading/Skeleton subtle preset
 *   (1200–1600ms, sine.inOut), killed on unmount.
 * - Only two elements move plus the loading indicator; transforms/opacity only.
 * - Reduced motion: the same lockup, held still.
 */
function LaunchLockup() {
  const reduceMotion = useReduceMotion();
  const logoOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const logoRise = useRef(new Animated.Value(reduceMotion ? 0 : 12)).current;
  const logoScale = useRef(new Animated.Value(reduceMotion ? 1 : 0.98)).current;
  const tagOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const sweep = useRef(new Animated.Value(-22)).current;

  useEffect(() => {
    if (reduceMotion) return;

    const entrance = Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(logoRise, { toValue: 0, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(logoScale, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    entrance.start();

    const tag = Animated.sequence([
      Animated.delay(80),
      Animated.timing(tagOpacity, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    tag.start();

    const trace = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 64, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(sweep, { toValue: -22, duration: 0, useNativeDriver: true }),
      ]),
    );
    trace.start();

    return () => {
      entrance.stop();
      tag.stop();
      trace.stop();
    };
  }, [reduceMotion, logoOpacity, logoRise, logoScale, tagOpacity, sweep]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper, gap: 18 }}>
      <Animated.View style={{ opacity: logoOpacity, transform: [{ translateY: logoRise }, { scale: logoScale }] }}>
        <Image
          accessibilityLabel="HOVIN, by HotelsVendors"
          source={require("../assets/hovin-wordmark.png")}
          style={{ width: 240, height: 89, resizeMode: "contain" }}
        />
      </Animated.View>
      <Animated.View style={{ alignItems: "center", gap: 12, opacity: tagOpacity }}>
        <Text style={{ color: colors.muted, fontSize: 11, letterSpacing: 2.8, textTransform: "uppercase" }}>
          By HOTELSVENDORS
        </Text>
        {reduceMotion ? null : (
          <View style={{ width: 64, height: 2, borderRadius: 0, overflow: "hidden", backgroundColor: colors.line }}>
            <Animated.View
              style={{ width: 22, height: 2, borderRadius: 0, backgroundColor: colors.blue, transform: [{ translateX: sweep }] }}
            />
          </View>
        )}
      </Animated.View>
    </View>
  );
}

export default function RootLayout() {
  const [jakartaLoaded] = useJakarta({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const fontsLoaded = jakartaLoaded;
  const [launchHoldDone, setLaunchHoldDone] = useState(false);

  useEffect(() => {
    // 1.5s lets the 420ms entrance, the 80ms stagger and one full 1400ms
    // trace cycle play once before handing over.
    if (!fontsLoaded) return;
    const timer = setTimeout(() => setLaunchHoldDone(true), 1500);
    return () => clearTimeout(timer);
  }, [fontsLoaded]);

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded || !launchHoldDone) {
    return <LaunchLockup />;
  }

  const tree = (
    <LocaleProvider>
      <Direction>
        <AppStack />
      </Direction>
    </LocaleProvider>
  );
  if (visualReview) return tree;
  if (devSignIn) {
    // Preview-only: no ClerkProvider and no publishable key needed. The
    // operator supplies the non-production origin on the device.
    return (
      <DevAppSessionProvider>
        <PhoneProvider>{tree}</PhoneProvider>
      </DevAppSessionProvider>
    );
  }
  if (!publishableKey) {
    return (
      <LocaleProvider>
        <ConfigSurface />
      </LocaleProvider>
    );
  }
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <ClerkAppSessionProvider>
        <PhoneProvider>{tree}</PhoneProvider>
      </ClerkAppSessionProvider>
    </ClerkProvider>
  );
}
