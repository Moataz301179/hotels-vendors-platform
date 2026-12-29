/**
 * HOVIN launch sequence timing (owner direction 2026-12-29).
 *
 * One pass on a black screen, under three seconds, no tap, no loop:
 *   1. HOTELS VENDORS lockup fades up in the centre (`strokeLeft`),
 *   2. the HV logo fades out while the slogan stays (`strokeRight`),
 *   3. the slogan "LEAPING THE MARKET" is the last thing to fade (`letters`),
 *   4. the HOVIN logo fades in at its size and remains (`lockSettle`, `statement`).
 *
 * Then the app opens. Screens import these values; do not invent durations.
 */
export const launchSequence = {
  /** HOTELS VENDORS lockup fades up in the centre. */
  strokeLeft: { start: 0, duration: 160 },
  /** HV logo fades out; the slogan stays behind. */
  strokeRight: { start: 340, duration: 280 },
  /** Slogan "LEAPING THE MARKET" fades last. */
  letters: { start: 600, duration: 280 },
  /** HOVIN logo fades in at its size and remains on the black screen. */
  lockSettle: { start: 820, duration: 420 },
  /** HOVIN logo settles (no movement, just presence). */
  statement: { start: 900, duration: 320 },
  /** A beat on the HOVIN logo before the handover begins. */
  hold: 40,
  /** Dissolve into Clerk's own surface or the home screen. */
  handover: 160,
  /** Reduce Motion: end state held still, then a short dissolve. */
  reduceMotionHold: 300,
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
