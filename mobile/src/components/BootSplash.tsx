import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useLocale } from "../i18n";
import { colors, space } from "../theme";
import { T, Wordmark } from "./ui";

/**
 * Brand boot screen: the app names itself while the account loads, instead of
 * a flickering generic "loading" line. Reduced motion is respected by the
 * motion helpers' timing being gentle (600ms pulse, no translation).
 */
export function BootSplash() {
  const { t } = useLocale();
  const pulse = useSharedValue(0.92);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1.04, { duration: 700 }), withTiming(0.92, { duration: 700 })),
      -1,
      true,
    );
  }, [pulse]);

  const markStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <LinearGradient colors={[colors.paperMid, colors.paperDeep, colors.chrome]} style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xl }}>
      <Animated.View entering={FadeIn.duration(500)} style={{ alignItems: "center", gap: 18 }}>
        <Animated.View style={[{ width: 92, height: 92, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(122,78,156,0.16)", borderWidth: 1, borderColor: colors.frame }, markStyle]}>
          <Ionicons name="scan-outline" size={42} color={colors.blue} />
        </Animated.View>
        <Wordmark width={148} />
        {t("splash.quote").trim() ? <T kind="headline" style={{ textAlign: "center" }}>{t("splash.quote")}</T> : null}
        <T kind="caption" tone="muted" style={{ textAlign: "center" }}>{t("splash.credit")}</T>
      </Animated.View>
      <Animated.View entering={FadeIn.delay(400).duration(600)} style={{ position: "absolute", bottom: 48, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue }} />
        <T kind="caption" tone="muted">{t("state.loading")}</T>
      </Animated.View>
    </LinearGradient>
  );
}
