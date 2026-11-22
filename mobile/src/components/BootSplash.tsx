import { useMemo } from "react";
import { StyleSheet, View, type TextStyle, type ViewStyle } from "react-native";
import Animated, { Keyframe } from "react-native-reanimated";
import { useLocale } from "../i18n";
import { bootDistance, bootEasing, bootSequence } from "../motion/BootSequence";
import { useReduceMotion } from "../motion/useReduceMotion";
import { colors, space } from "../theme";
import { T, Wordmark } from "./ui";

type Step = { readonly delay: number; readonly duration: number };

function rise(step: Step, distance: number) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateY: distance }] },
    100: { opacity: 1, transform: [{ translateY: 0 }], easing: bootEasing.enter },
  })
    .duration(step.duration)
    .delay(step.delay);
}

function fade(step: Step) {
  return new Keyframe({
    0: { opacity: 0 },
    100: { opacity: 1, easing: bootEasing.standard },
  })
    .duration(step.duration)
    .delay(step.delay);
}

function drawRule(step: Step) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ scaleX: 0 }] },
    100: { opacity: 1, transform: [{ scaleX: 1 }], easing: bootEasing.enter },
  })
    .duration(step.duration)
    .delay(step.delay);
}

/**
 * HOVIN boot screen: a deliberate architectural reveal — hairline, wordmark,
 * one editorial line, and a quiet loading status. One-shot, under 1 s, and
 * transform/opacity only. No pulse, spinner, bouncing mark or decorative loop.
 * Reduced motion skips straight to the settled state.
 */
export function BootSplash() {
  const { t, isRtl } = useLocale();
  const reduceMotion = useReduceMotion();

  const motion = useMemo(() => {
    if (reduceMotion) return null;
    return {
      rule: drawRule(bootSequence.rule),
      wordmark: rise(bootSequence.wordmark, bootDistance.rise),
      quote: rise(bootSequence.quote, bootDistance.marker),
      credit: fade(bootSequence.credit),
      status: rise(bootSequence.status, bootDistance.marker),
    };
  }, [reduceMotion]);

  return (
    <View style={styles.root}>
      <View style={styles.stack}>
        <Animated.View entering={motion?.rule} style={styles.rule} />
        <Animated.View entering={motion?.wordmark}>
          <Wordmark width={156} />
        </Animated.View>
        <Animated.View entering={motion?.quote}>
          <T kind="headline" tone="muted" style={styles.quote}>{t("splash.quote")}</T>
        </Animated.View>
        <Animated.View entering={motion?.credit}>
          <T kind="caption" tone="muted" style={styles.credit}>{t("splash.credit")}</T>
        </Animated.View>
      </View>

      <Animated.View
        entering={motion?.status}
        style={[styles.status, { flexDirection: isRtl ? "row-reverse" : "row" }]}
      >
        <View style={styles.statusRule} />
        <T kind="caption" tone="muted">{t("state.loading")}</T>
      </Animated.View>
    </View>
  );
}

type BootStyles = {
  root: ViewStyle;
  stack: ViewStyle;
  rule: ViewStyle;
  quote: TextStyle;
  credit: TextStyle;
  status: ViewStyle;
  statusRule: ViewStyle;
};

const styles = {
  root: {
    flex: 1,
    backgroundColor: colors.paperMid,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xl,
  },
  stack: {
    alignItems: "center",
    gap: space.md,
  },
  rule: {
    width: 72,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    transformOrigin: "left",
  },
  quote: { textAlign: "center", maxWidth: 280 },
  credit: { textAlign: "center" },
  status: {
    position: "absolute",
    bottom: 48,
    alignItems: "center",
    gap: space.sm,
  },
  statusRule: {
    width: 16,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
  },
} satisfies BootStyles;
