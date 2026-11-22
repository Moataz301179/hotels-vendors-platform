/**
 * HOVIN boot reveal — one-shot staging for the launch splash.
 *
 * Timings live in the motion layer so screens never invent their own numbers.
 * The full sequence completes in under 700 ms, never loops, and animates only
 * opacity and transform (no layout reads or writes).
 */
import { Easing } from "react-native-reanimated";

type Step = { readonly delay: number; readonly duration: number };

export const bootSequence = {
  /** Hairline draws first to establish the frame. */
  rule: { delay: 0, duration: 260 },
  /** Wordmark resolves over that frame. */
  wordmark: { delay: 90, duration: 300 },
  /** Editorial line and attribution settle last. */
  quote: { delay: 220, duration: 260 },
  credit: { delay: 300, duration: 240 },
  status: { delay: 380, duration: 240 },
} as const satisfies Record<string, Step>;

/** Small, one-directional travel; no bounce or overshoot. */
export const bootDistance = {
  rise: 8,
  marker: 6,
} as const;

const bezier = (x1: number, y1: number, x2: number, y2: number) =>
  Easing.bezier(x1, y1, x2, y2);

/** Calm decelerating curves shared by every boot step. */
export const bootEasing = {
  standard: bezier(0.2, 0, 0, 1),
  enter: bezier(0.05, 0.7, 0.1, 1),
} as const;
