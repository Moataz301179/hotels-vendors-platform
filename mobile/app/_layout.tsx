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
import { PhoneProvider } from "../src/session/usePhone";
import { ConfigSurface } from "../src/screens/surfaces";
import { colors, fonts } from "../src/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const visualReview = process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW === "1";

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
 * Launch intro: the approved HOVIN wordmark with the parent signature beneath
 * it, on the brand charcoal field. The logo rises and fades in, the signature
 * follows, and a fine cobalt trace sweeps under it while the session and fonts
 * settle. Reduced-motion users get the same lockup, held still.
 */
function LaunchLockup() {
  const reduceMotion = useReduceMotion();
  const logoOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const logoRise = useRef(new Animated.Value(reduceMotion ? 0 : 14)).current;
  const logoScale = useRef(new Animated.Value(reduceMotion ? 1 : 0.98)).current;
  const tagOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const sweep = useRef(new Animated.Value(-22)).current;

  useEffect(() => {
    if (reduceMotion) return;
    const entrance = Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(logoRise, { toValue: 0, duration: 640, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(logoScale, { toValue: 1, duration: 640, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    entrance.start(({ finished }) => {
      if (!finished) return;
      Animated.timing(tagOpacity, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    });
    const trace = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 64, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(sweep, { toValue: -22, duration: 0, useNativeDriver: true }),
      ]),
    );
    trace.start();
    return () => {
      entrance.stop();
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
          <View style={{ width: 64, height: 2, borderRadius: 1, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.14)" }}>
            <Animated.View
              style={{
                width: 22,
                height: 2,
                borderRadius: 1,
                backgroundColor: colors.blue,
                transform: [{ translateX: sweep }],
              }}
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
    // Start the hold only once the brand font is ready. Long enough for the
    // entrance and trace to complete once, then hand over to the app.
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
  if (!publishableKey) {
    return (
      <LocaleProvider>
        <ConfigSurface />
      </LocaleProvider>
    );
  }
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache} __experimental_disableNativeClientSync>
      <PhoneProvider>{tree}</PhoneProvider>
    </ClerkProvider>
  );
}
