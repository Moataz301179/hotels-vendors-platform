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
import { launchSequence } from "../launch/timeline";
import { useReduceMotionPreference } from "../motion";
import { fonts } from "../theme";

/**
 * HOVIN launch sequence on a black screen (owner direction 2026-12-29):
 *
 *   1. the HOTELS VENDORS lockup fades up in the centre,
 *   2. the HV logo fades out while the slogan stays,
 *   3. "LEAPING THE MARKET" is the last thing to fade,
 *   4. the HOVIN logo appears at its size and remains on the black screen
 *      until the session is ready, then the surface dissolves.
 *
 * The whole pass finishes inside 1.5s (well under three seconds). Reduce
 * Motion shows the HOVIN end state after a short hold. Durations come from
 * `launch/timeline`.
 */

const HV_MARK: ImageSourcePropType = require("../../assets/hv-mark.png");
/** `hovin-wordmark.png` is 900 × 276. */
const HOVIN_LOGO: ImageSourcePropType = require("../../assets/hovin-wordmark.png");
const HOVIN_WIDTH = 244;
const HOVIN_HEIGHT = (276 / 900) * HOVIN_WIDTH;

type Props = {
  /** The session (or the auth timeout) is settled enough to leave the launch surface. */
  ready: boolean;
  /** Called once the surface has dissolved; the caller unmounts it. */
  onHidden: () => void;
};

export function LaunchSequence({ ready, onHidden }: Props) {
  const preference = useReduceMotionPreference();
  const [settled, setSettled] = useState(false);

  const fade = useRef(new Animated.Value(1)).current;
  const hv = useRef(new Animated.Value(0)).current;
  const slogan = useRef(new Animated.Value(0)).current;
  const hovin = useRef(new Animated.Value(0)).current;
  const hovinScale = useRef(new Animated.Value(0.97)).current;

  const onHiddenRef = useRef(onHidden);
  onHiddenRef.current = onHidden;
  const nativeSplashHidden = useRef(false);

  const handleFirstLayout = useCallback(() => {
    if (nativeSplashHidden.current) return;
    nativeSplashHidden.current = true;
    // The launch ground is painted: release the native splash on this frame.
    void SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (preference === null) return;

    if (preference) {
      // Reduce Motion: HOVIN logo end state, held still, then dissolved.
      hv.setValue(0);
      slogan.setValue(0);
      hovin.setValue(1);
      hovinScale.setValue(1);
      const hold = setTimeout(() => setSettled(true), launchSequence.reduceMotionHold);
      return () => clearTimeout(hold);
    }

    hv.setValue(1);
    slogan.setValue(1);
    hovin.setValue(0);
    hovinScale.setValue(0.97);

    const sequence = Animated.sequence([
      // 1. HV lockup visible, 2. logo fades out, 3. slogan is last to fade.
      Animated.parallel([
        Animated.timing(hv, {
          toValue: 0,
          duration: launchSequence.strokeRight.duration,
          delay: launchSequence.strokeRight.start,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(slogan, {
          toValue: 0,
          duration: launchSequence.letters.duration,
          delay: launchSequence.letters.start,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      // 4. HOVIN logo appears and remains.
      Animated.parallel([
        Animated.timing(hovin, {
          toValue: 1,
          duration: launchSequence.lockSettle.duration,
          delay: launchSequence.lockSettle.start - launchSequence.letters.start,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(hovinScale, {
          toValue: 1,
          duration: launchSequence.lockSettle.duration,
          delay: launchSequence.lockSettle.start - launchSequence.letters.start,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);

    let hold: ReturnType<typeof setTimeout> | undefined;
    sequence.start(({ finished }) => {
      if (!finished) return;
      hold = setTimeout(() => setSettled(true), launchSequence.hold);
    });
    return () => {
      sequence.stop();
      if (hold) clearTimeout(hold);
    };
  }, [preference, hv, slogan, hovin, hovinScale]);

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

  return (
    <Animated.View
      onLayout={handleFirstLayout}
      style={[StyleSheet.absoluteFill, styles.ground, { opacity: fade }]}
    >
      <View style={styles.center} pointerEvents="none">
        {/* HOTELS VENDORS lockup — fades out first, slogan stays behind. */}
        <Animated.View
          accessible
          accessibilityLabel="HOTELS VENDORS"
          style={[styles.hvRow, { opacity: hv }]}
        >
          <Image source={HV_MARK} style={styles.hvMark} resizeMode="contain" accessible={false} />
          <Text style={styles.hvName}>HOTELS VENDORS</Text>
        </Animated.View>

        {/* Slogan — the last thing to fade. */}
        <Animated.View style={[styles.sloganSlot, { opacity: slogan }]}>
          <Text style={styles.slogan}>LEAPING THE MARKET</Text>
        </Animated.View>

        {/* HOVIN logo — appears at its size and remains on the black screen. */}
        <Animated.View
          accessible
          accessibilityLabel="HOVIN"
          style={[
            styles.hovinSlot,
            { opacity: hovin, transform: [{ scale: hovinScale }] },
          ]}
        >
          <Image source={HOVIN_LOGO} style={styles.hovinLogo} resizeMode="contain" accessible={false} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ground: {
    backgroundColor: "#000000",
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
  hvRow: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  hvMark: {
    width: 44,
    height: 52,
  },
  hvName: {
    color: "#FFFFFF",
    fontFamily: fonts.displayBold,
    fontSize: 23,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  sloganSlot: {
    position: "absolute",
    top: "54%",
    alignSelf: "center",
  },
  slogan: {
    color: "rgba(255,255,255,0.82)",
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 2.2,
  },
  hovinSlot: {
    position: "absolute",
    width: HOVIN_WIDTH,
    height: HOVIN_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  hovinLogo: {
    width: HOVIN_WIDTH,
    height: HOVIN_HEIGHT,
  },
});
