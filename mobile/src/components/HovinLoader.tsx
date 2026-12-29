import { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useReduceMotionPreference } from "../motion/useReduceMotion";

/**
 * HOVIN loading mark (owner direction 2026-12-29).
 *
 * The app is HOVIN, not the HOTELS VENDORS wordmark, and the loading surface
 * must not carry a sentence: the HOVIN logo itself, with a slow 3D settle
 * around its vertical axis, is the loader. Reduce Motion holds the finished
 * mark still — no rotation.
 */
const LOGO = require("../../assets/hovin-wordmark.png");

/** `hovin-wordmark.png` is 900 × 276. */
const RATIO = 276 / 900;

export function HovinLoader({ width = 168 }: { width?: number }) {
  const reduceMotion = useReduceMotionPreference();
  const tilt = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion === true) {
      tilt.value = 0;
      return;
    }
    tilt.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.cubic) }),
      ),
      -1,
      true,
    );
  }, [reduceMotion, tilt]);

  const markStyle = useAnimatedStyle(() => {
    const t = tilt.value;
    return {
      transform: [
        { perspective: 900 },
        { rotateX: `${(t * 14 - 7).toFixed(2)}deg` },
        { rotateY: `${(t * 30 - 15).toFixed(2)}deg` },
        { translateY: t * 4 - 2 },
      ],
    };
  });

  return (
    <View style={styles.center} accessible accessibilityRole="image" accessibilityLabel="HOVIN">
      <Animated.View style={[{ width, height: width * RATIO }, markStyle]}>
        <Image source={LOGO} resizeMode="contain" style={styles.image} accessible={false} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
