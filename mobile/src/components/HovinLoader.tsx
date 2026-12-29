import { Image, StyleSheet, View } from "react-native";

/**
 * HOVIN mark shown while the app opens (owner direction 2026-12-29): the
 * HOVIN logo at its size, still — ivory on the black launch screen, dark ink
 * on the sand-beige app screens. No sentence, no rotation.
 */
const LOGO_LIGHT = require("../../assets/hovin-wordmark.png");
const LOGO_DARK = require("../../assets/hovin-wordmark-dark.png");

/** `hovin-wordmark.png` is 900 × 276. */
const RATIO = 276 / 900;

export const HOVIN_LOGO_WIDTH = 244;

export function HovinLoader({ width = HOVIN_LOGO_WIDTH, tone = "light" }: { width?: number; tone?: "light" | "dark" }) {
  return (
    <View style={styles.center} accessible accessibilityRole="image" accessibilityLabel="HOVIN">
      <Image
        source={tone === "light" ? LOGO_LIGHT : LOGO_DARK}
        resizeMode="contain"
        style={{ width, height: width * RATIO }}
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
});
