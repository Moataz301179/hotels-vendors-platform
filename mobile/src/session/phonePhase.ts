/** Session phase vocabulary and the one blocking surface each phase may show. */
export type PhonePhase = "loading" | "ready" | "offline" | "error" | "config";

export type PhoneBlockingSurface = "boot" | "config" | "offline" | "error";

/**
 * A missing or invalid API origin is a configuration failure, not a slow
 * network. It must never be hidden behind an indefinite boot splash.
 */
export function phoneBlockingSurface(phase: PhonePhase): PhoneBlockingSurface {
  switch (phase) {
    case "config":
      return "config";
    case "offline":
      return "offline";
    case "error":
      return "error";
    case "loading":
    case "ready":
      return "boot";
  }
}
