import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { SplashScreen } from "expo-router";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useLocale } from "../i18n";
import { launchSequence } from "../launch/timeline";
import { useReduceMotionPreference } from "../motion";
import { colors, fonts } from "../theme";

/**
 * HOVIN launch surface.
 *
 * One branded pass over the approved wordmark asset, then the surface
 * dissolves into whatever the session decided (Clerk's own sign-in, or home):
 *
 *   1. the V tick is drawn along its two strokes — the real letterform from the
 *      asset, not a stand-in mark laid next to it,
 *   2. the HOVIN letters settle around the tick,
 *   3. one statement line fades up beneath it.
 *
 * The wordmark is the approved `hovin-wordmark.png`, sliced into HO | V | IN
 * windows so the V can be drawn while the letters arrive. Each tick stroke is a
 * clip corridor that grows along the stroke and carries an un-rotated copy of
 * the wordmark, so the purple that appears is the brand purple from the asset.
 *
 * No spinner, no tap, no loop. Reduce Motion renders the end state at once.
 */

const WORDMARK: ImageSourcePropType = require("../../assets/hovin-wordmark.png");

/** `hovin-wordmark.png` is 900 × 276. */
const ASSET_WIDTH = 900;
const ASSET_HEIGHT = 276;
const LOCKUP_WIDTH = 240;
const LOCKUP_HEIGHT = (ASSET_HEIGHT / ASSET_WIDTH) * LOCKUP_WIDTH;
const UNIT = LOCKUP_WIDTH / ASSET_WIDTH;

/** Slice windows over the single wordmark asset: HO | V | IN. */
const SLICE = {
  ho: { start: 0, end: 420 },
  v: { start: 420, end: 710 },
  in: { start: 710, end: ASSET_WIDTH },
} as const;

/** Asset pixel → laid-out pixel, inside the V window. */
const vx = (assetX: number) => (assetX - SLICE.v.start) * UNIT;
const vy = (assetY: number) => assetY * UNIT;

const V_SLICE_WIDTH = (SLICE.v.end - SLICE.v.start) * UNIT;

/** Measured on the asset: the tick's apex, its left shoulder, its dot. */
const APEX = { x: vx(515), y: vy(271) };
const SHOULDER = { x: vx(461.5), y: vy(150) };
const DOT_END = { x: vx(678), y: vy(2) };

/** The clip starts just behind the stroke's first point and ends just past its last. */
const CORRIDOR_BACK = 10;
const CORRIDOR_END = 6;
const CORRIDOR_THICKNESS = 20;

type Point = { x: number; y: number };

/**
 * A corridor is the stroke's own clip window: it grows from the stroke's first
 * point along the stroke, carrying an un-rotated copy of the wordmark. Because
 * it only reveals inside its own band, the other arm is never touched.
 */
function corridor(from: Point, to: Point) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const ux = dx / length;
  const uy = dy / length;
  return {
    angle,
    length,
    anchor: { x: from.x - CORRIDOR_BACK * ux, y: from.y - CORRIDOR_BACK * uy },
  };
}

const LEFT_CORRIDOR = corridor(SHOULDER, APEX);
const RIGHT_CORRIDOR = corridor(APEX, DOT_END);

function Corridor({
  config,
  progress,
}: {
  config: ReturnType<typeof corridor>;
  progress: Animated.Value;
}) {
  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, config.length + CORRIDOR_BACK + CORRIDOR_END],
  });
  const top = config.anchor.y - CORRIDOR_THICKNESS / 2;
  return (
    <Animated.View
      style={[
        styles.corridor,
        {
          left: config.anchor.x,
          top,
          width,
          transform: [{ rotate: `${config.angle}deg` }],
        },
      ]}
    >
      <View
        style={[
          styles.corridorContent,
          {
            left: -config.anchor.x,
            top: -top,
            transformOrigin: `${config.anchor.x}px ${config.anchor.y}px`,
            transform: [{ rotate: `${-config.angle}deg` }],
          },
        ]}
      >
        <Image
          accessible={false}
          source={WORDMARK}
          resizeMode="contain"
          style={[styles.sliceImage, { left: -SLICE.v.start * UNIT }]}
        />
      </View>
    </Animated.View>
  );
}

function Slice({
  box,
  style,
  children,
  showImage = true,
}: {
  box: { start: number; end: number };
  style?: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  children?: ReactNode;
  /** The V window draws only through its corridors, never as a flat image. */
  showImage?: boolean;
}) {
  return (
    <Animated.View
      style={[styles.sliceWindow, { left: box.start * UNIT, width: (box.end - box.start) * UNIT }, style]}
    >
      {showImage ? (
        <Image
          accessible={false}
          source={WORDMARK}
          resizeMode="contain"
          style={[styles.sliceImage, { left: -box.start * UNIT }]}
        />
      ) : null}
      {children}
    </Animated.View>
  );
}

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
  const strokeLeft = useRef(new Animated.Value(0)).current;
  const strokeRight = useRef(new Animated.Value(0)).current;
  const letters = useRef(new Animated.Value(0)).current;
  const lockSettle = useRef(new Animated.Value(0)).current;
  const statement = useRef(new Animated.Value(0)).current;

  const onHiddenRef = useRef(onHidden);
  onHiddenRef.current = onHidden;
  const nativeSplashHidden = useRef(false);

  const handleFirstLayout = useCallback(() => {
    if (nativeSplashHidden.current) return;
    nativeSplashHidden.current = true;
    // The launch ground is painted: release the native splash on this frame so
    // there is no static logo flash before the mark is drawn.
    void SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (preference === null) return;

    if (preference) {
      // Reduce Motion: the finished lockup, instantly. Held still, then dissolved.
      strokeLeft.setValue(1);
      strokeRight.setValue(1);
      letters.setValue(1);
      lockSettle.setValue(1);
      statement.setValue(1);
      const hold = setTimeout(() => setSettled(true), launchSequence.reduceMotionHold);
      return () => clearTimeout(hold);
    }

    const sequence = Animated.parallel([
      Animated.timing(strokeLeft, {
        toValue: 1,
        duration: launchSequence.strokeLeft.duration,
        delay: launchSequence.strokeLeft.start,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(strokeRight, {
        toValue: 1,
        duration: launchSequence.strokeRight.duration,
        delay: launchSequence.strokeRight.start,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(letters, {
        toValue: 1,
        duration: launchSequence.letters.duration,
        delay: launchSequence.letters.start,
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
  }, [preference, letters, lockSettle, statement, strokeLeft, strokeRight]);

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

  const lettersRise = letters.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const statementRise = statement.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  const settleScale = lockSettle.interpolate({ inputRange: [0, 1], outputRange: [1.014, 1] });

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
            style={[styles.lockup, { transform: [{ scale: settleScale }] }]}
          >
            <Slice
              box={SLICE.ho}
              style={{ opacity: letters, transform: [{ translateY: lettersRise }] }}
            />
            <Slice box={SLICE.v} showImage={false}>
              <Corridor config={LEFT_CORRIDOR} progress={strokeLeft} />
              <Corridor config={RIGHT_CORRIDOR} progress={strokeRight} />
            </Slice>
            <Slice
              box={SLICE.in}
              style={{ opacity: letters, transform: [{ translateY: lettersRise }] }}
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
  sliceWindow: {
    position: "absolute",
    top: 0,
    height: LOCKUP_HEIGHT,
    overflow: "hidden",
  },
  sliceImage: {
    position: "absolute",
    top: 0,
    width: LOCKUP_WIDTH,
    height: LOCKUP_HEIGHT,
  },
  corridor: {
    position: "absolute",
    height: CORRIDOR_THICKNESS,
    overflow: "hidden",
    transformOrigin: "0px 50%",
  },
  corridorContent: {
    position: "absolute",
    width: V_SLICE_WIDTH,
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
