import { View } from "react-native";
import { HovinLoader } from "./HovinLoader";

/**
 * HOVIN boot screen (owner direction 2026-12-29): the HOVIN logo at its size,
 * still, on the black screen while the account loads. No sentence, no spinner,
 * no brand wordmark — the launch sequence hands over to this same black screen
 * and HOVIN mark, so the transition is seamless.
 */
export function BootSplash() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#000000" }}>
      <HovinLoader width={244} tone="light" />
    </View>
  );
}
