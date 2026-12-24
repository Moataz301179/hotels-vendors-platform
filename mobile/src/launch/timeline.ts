/**
 * HOVIN launch sequence timing.
 *
 * One pass, no loop, no tap:
 *   1. the V tick is drawn along its two strokes,
 *   2. the wordmark letters settle around the drawn tick,
 *   3. one statement line fades up beneath it.
 *
 * The sequence must stay inside 1.2–1.8s. Screens and components import these
 * values; do not invent launch durations elsewhere.
 */
export const launchSequence = {
  /** V tick, first stroke: the shoulder of the left arm down to the apex. */
  strokeLeft: { start: 40, duration: 280 },
  /** V tick, second stroke: apex up to the tip, the dot arrives with it. */
  strokeRight: { start: 250, duration: 420 },
  /** HOVIN letters settle in around the drawn tick. */
  letters: { start: 380, duration: 420 },
  /** Whole lockup eases down a hair — the "settle", not a fade. */
  lockSettle: { start: 380, duration: 840 },
  /** One-line statement fades up beneath the settled wordmark. */
  statement: { start: 940, duration: 300 },
  /** A beat on the finished lockup before the handover begins. */
  hold: 90,
  /** Dissolve into Clerk's own surface or the home screen. */
  handover: 180,
  /** Reduce Motion: end state held still, then a short dissolve. */
  reduceMotionHold: 420,
  reduceMotionHandover: 120,
} as const;

type Phase = { start: number; duration: number };

const endOf = (phase: Phase) => phase.start + phase.duration;

/** When the last element of the mark reaches its end state. */
export const launchSequenceMs = Math.max(
  endOf(launchSequence.strokeLeft),
  endOf(launchSequence.strokeRight),
  endOf(launchSequence.letters),
  endOf(launchSequence.lockSettle),
  endOf(launchSequence.statement),
);

/** Mark + hold + dissolve, for the normal motion path. */
export const launchHandoverMs = launchSequenceMs + launchSequence.hold + launchSequence.handover;

/** Mark + hold + dissolve, for the Reduce Motion path. */
export const launchReduceMotionMs =
  launchSequence.reduceMotionHold + launchSequence.reduceMotionHandover;
