import { type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import { colors } from "../theme";

/**
 * Primary app canvas: a solid matte charcoal near-black (owner direction
 * 2026-12-29). No gradient wash, no glassmorphism, no blur — one flat matte
 * ground; black OLED widget boxes and restrained neon frames sit on top.
 */
export function FieldShade({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: ViewStyle;
  testID?: string;
}) {
  return (
    <View testID={testID} style={[{ flex: 1, backgroundColor: colors.paper }, style]}>
      {children}
    </View>
  );
}
