import { createContext, useContext, useRef, type ComponentRef, type ReactNode } from "react";
import { useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useReduceMotion } from "./useReduceMotion";

/**
 * Scroll-linked card reveal (owner direction 2026-12-29): cards are not all
 * present at once — as the page scrolls down, each card fades and rises into
 * place with the scroll position. Reduce Motion keeps cards static.
 */
export const ScrollYContext = createContext<SharedValue<number> | null>(null);

export function ScrollReveal({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const scrollY = useContext(ScrollYContext);
  const reduceMotion = useReduceMotion();
  const { height: windowHeight } = useWindowDimensions();
  const wrapper = useRef<ComponentRef<typeof Animated.View>>(null);
  // Content-space Y of the card, measured once (window Y + scroll offset).
  const contentY = useSharedValue<number | null>(null);

  const animatedStyle = useAnimatedStyle(() => {
    if (reduceMotion || !scrollY || contentY.value === null) {
      return { opacity: 1, transform: [{ translateY: 0 }] };
    }
    const position = contentY.value - scrollY.value;
    const progress = interpolate(
      position,
      [windowHeight * 0.98, windowHeight * 0.7],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: progress,
      transform: [{ translateY: interpolate(progress, [0, 1], [22, 0]) }],
    };
  }, [reduceMotion, windowHeight]);

  return (
    <Animated.View
      ref={wrapper}
      style={[style, animatedStyle]}
      onLayout={() => {
        requestAnimationFrame(() => {
          wrapper.current?.measureInWindow((_x, y) => {
            if (contentY.value === null) {
              contentY.value = y + (scrollY?.value ?? 0);
            }
          });
        });
      }}
    >
      {children}
    </Animated.View>
  );
}
