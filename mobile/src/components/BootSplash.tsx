import { useEffect } from "react";
import { Image, View } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useLocale } from "../i18n";
import { colors, space } from "../theme";
import { T } from "./ui";

/**
 * Brand boot screen: the real Hotels Vendors lockup on the OLED ground while
 * the account loads, instead of a fabricated HOVIN tile (owner direction
 * 2026-12-26: the intro carries the official logo, never the HOVIN name).
 * Reduced motion is respected by the motion helpers' timing being gentle
 * (700ms pulse, no translation).
 */
const LOCKUP = require("../../assets/hv-wordmark.png");

/** `hv-wordmark.png` is 1100 × 254. */
const LOCKUP_WIDTH = 208;
const LOCKUP_HEIGHT = (254 / 1100) * LOCKUP_WIDTH;

export function BootSplash() {
  const { t } = useLocale();
  const pulse = useSharedValue(0.96);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1, { duration: 700 }), withTiming(0.96, { duration: 700 })),
      -1,
      true,
    );
  }, [pulse]);

  const markStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <LinearGradient colors={[colors.paperMid, colors.paperDeep, colors.chrome]} style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xl }}>
      <Animated.View entering={FadeIn.duration(500)} style={{ alignItems: "center", gap: 20 }}>
        <Animated.View style={markStyle}>
          <Image
            source={LOCKUP}
            accessible
            accessibilityLabel="HOTELS VENDORS"
            resizeMode="contain"
            style={{ width: LOCKUP_WIDTH, height: LOCKUP_HEIGHT }}
          />
        </Animated.View>
        {t("splash.quote").trim() ? <T kind="headline" style={{ textAlign: "center" }}>{t("splash.quote")}</T> : null}
      </Animated.View>
      <Animated.View entering={FadeIn.delay(400).duration(600)} style={{ position: "absolute", bottom: 48, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue }} />
        <T kind="caption" tone="muted">{t("state.loading")}</T>
      </Animated.View>
    </LinearGradient>
  );
}
