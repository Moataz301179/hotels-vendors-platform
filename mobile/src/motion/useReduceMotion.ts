import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Device-level reduce-motion preference.
 * When true: skip nonessential motion; keep state changes readable and immediate.
 */
export function useReduceMotion(): boolean {
  return useReduceMotionPreference() ?? false;
}

/**
 * The same preference, but `null` until the platform has answered.
 * Surfaces that must show their end state instantly (the launch sequence)
 * wait for the answer instead of starting motion and cutting it short.
 */
export function useReduceMotionPreference(): boolean | null {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    // A launch surface must never wait on the platform indefinitely.
    const fallback = setTimeout(() => {
      if (mounted) setReduceMotion((current) => current ?? false);
    }, 350);
    return () => {
      mounted = false;
      clearTimeout(fallback);
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}
