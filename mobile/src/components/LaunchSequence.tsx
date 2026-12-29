import { useCallback, useEffect, useRef, useState } from "react";
import { SplashScreen } from "expo-router";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";
import { useLocale } from "../i18n";
import { launchSequence } from "../launch/timeline";
import { useReduceMotionPreference } from "../motion";
import { colors, fonts } from "../theme";

/**
 * HOVIN launch surface (owner direction 2026-12-29: the intro shows the HOVIN
 * logo — not the HOTELS VENDORS brand wordmark — with a slow 3D settle).
 *
 * One quiet pass over the logo, then the surface dissolves into whatever the
 * session decided (Clerk's own sign-in, or home):
 *
 *   1. the HOVIN logo fades up from the OLED ground (`strokeLeft` slot),
 *   2. the mark settles out of a perspective tilt (`lockSettle`),
 *   3. one statement line fades up beneath it, when copy exists.
 *
 * No spinner, no tap, no loop. Reduce Motion renders the end state at once.
 * Durations come from `launch/timeline` — do not invent them here.
 */

const WORDMARK: ImageSourcePropType = require("../../assets/hovin-wordmark.png");

/** `hovin-wordmark.png` is 900 × 276. */
const LOCKUP_WIDTH = 248;
const LOCKUP_HEIGHT = (276 / 900) * LOCKUP_WIDTH;

type Props = {
  /** The session (or the auth timeout) is settled enough to leave the launch surface. */
  ready: boolean;
  /** Called once the surface has dissolved; the caller unmounts it. */
  onHidden: () => void;
};

export function LaunchSequence({ ready, onHidden }: Props) {
  const { t } = useLocale();
  // Launch copy is intentionally not authored yet; an empty statement renders nothing.
  const quote = t("splash.quote").trim();
  const preference = useReduceMotionPreference();
  const [settled, setSettled] = useState(false);

  const fade = useRef(new Animated.Value(1)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const lockSettle = useRef(new Animated.Value(0)).current;
  const statement = useRef(new Animated.Value(0)).current;

  const onHiddenRef = useRef(onHidden);
  onHiddenRef.current = onHidden;
  const nativeSplashHidden = useRef(false);

  const handleFirstLayout = useCallback(() => {
    if (nativeSplashHidden.current) return;
    nativeSplashHidden.current = true;
    // The launch ground is painted: release the native splash on this frame so
    // there is no static logo flash before the mark appears.
    void SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (preference === null) return;

    if (preference) {
      // Reduce Motion: the finished lockup, instantly. Held still, then dissolved.
      reveal.setValue(1);
      lockSettle.setValue(1);
      statement.setValue(1);
      const hold = setTimeout(() => setSettled(true), launchSequence.reduceMotionHold);
      return () => clearTimeout(hold);
    }

    const sequence = Animated.parallel([
      Animated.timing(reveal, {
        toValue: 1,
        duration: launchSequence.strokeLeft.duration,
        delay: launchSequence.strokeLeft.start,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(lockSettle, {
        toValue: 1,
        duration: launchSequence.lockSettle.duration,
        delay: launchSequence.lockSettle.start,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(statement, {
        toValue: 1,
        duration: launchSequence.statement.duration,
        delay: launchSequence.statement.start,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    let hold: ReturnType<typeof setTimeout> | undefined;
    sequence.start(({ finished }) => {
      if (!finished) return;
      // Hold the finished mark for a beat before the surface dissolves.
      hold = setTimeout(() => setSettled(true), launchSequence.hold);
    });
    return () => {
      sequence.stop();
      if (hold) clearTimeout(hold);
    };
  }, [preference, lockSettle, reveal, statement]);

  useEffect(() => {
    if (!settled || !ready) return;
    const duration = preference
      ? launchSequence.reduceMotionHandover
      : launchSequence.handover;
    const dissolve = Animated.timing(fade, {
      toValue: 0,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    dissolve.start(({ finished }) => {
      if (finished) onHiddenRef.current();
    });
    return () => dissolve.stop();
  }, [fade, preference, ready, settled]);

  const revealRise = reveal.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const statementRise = statement.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  const settleScale = lockSettle.interpolate({ inputRange: [0, 1], outputRange: [1.04, 1] });
  // 3D settle: the HOVIN mark turns toward the viewer out of a perspective tilt.
  const settleTiltX = lockSettle.interpolate({ inputRange: [0, 1], outputRange: ["18deg", "0deg"] });
  const settleTiltY = lockSettle.interpolate({ inputRange: [0, 1], outputRange: ["-14deg", "0deg"] });

  return (
    <Animated.View
      onLayout={handleFirstLayout}
      style={[StyleSheet.absoluteFill, styles.ground, { opacity: fade }]}
    >
      <View style={styles.center}>
        <View style={styles.markGroup}>
          <Animated.View
            accessible
            accessibilityLabel="HOVIN"
            style={[
              styles.lockup,
              {
                opacity: reveal,
                transform: [
                  { perspective: 900 },
                  { translateY: revealRise },
                  { rotateX: settleTiltX },
                  { rotateY: settleTiltY },
                  { scale: settleScale },
                ],
              },
            ]}
          >
            <Image
              accessible={false}
              source={WORDMARK}
              resizeMode="contain"
              style={styles.lockupImage}
            />
          </Animated.View>
          {quote ? (
            <Animated.View
              style={[styles.statementSlot, { opacity: statement, transform: [{ translateY: statementRise }] }]}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.statement}>
                {quote}
              </Text>
            </Animated.View>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ground: {
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    elevation: 10,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
  },
  markGroup: {
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
  },
  lockup: {
    width: LOCKUP_WIDTH,
    height: LOCKUP_HEIGHT,
  },
  lockupImage: {
    width: LOCKUP_WIDTH,
    height: LOCKUP_HEIGHT,
  },
  statementSlot: {
    position: "absolute",
    top: LOCKUP_HEIGHT + 24,
    left: 32,
    right: 32,
    alignItems: "center",
  },
  statement: {
    color: colors.muted,
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.2,
    textAlign: "center",
  },
});
