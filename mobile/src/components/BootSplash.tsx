import { LinearGradient } from "expo-linear-gradient";
import { View } from "react-native";
import { colors, space } from "../theme";
import { HovinLoader } from "./HovinLoader";

/**
 * HOVIN boot screen (owner direction 2026-12-29): the HOVIN logo with a slow
 * 3D settle on the OLED ground while the account loads. No sentence, no
 * spinner, and no HOTELS VENDORS brand wordmark — the app is HOVIN.
 */
export function BootSplash() {
  return (
    <LinearGradient
      colors={[colors.paperMid, colors.paperDeep, colors.chrome]}
      style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xl }}
    >
      <View style={{ alignItems: "center", gap: 20 }}>
        <HovinLoader width={188} />
      </View>
    </LinearGradient>
  );
}
