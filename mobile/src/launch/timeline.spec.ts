import { describe, expect, it } from "vitest";
import {
  launchHandoverMs,
  launchReduceMotionMs,
  launchSequence,
  launchSequenceMs,
} from "./timeline";

const endOf = (phase: { start: number; duration: number }) => phase.start + phase.duration;

describe("HOVIN launch sequence — timing contract", () => {
  it("keeps the branded sequence inside the 1.2–1.8s budget", () => {
    expect(launchSequenceMs).toBeGreaterThanOrEqual(1_200);
    expect(launchSequenceMs).toBeLessThanOrEqual(1_800);
    expect(launchHandoverMs).toBeGreaterThanOrEqual(1_200);
    expect(launchHandoverMs).toBeLessThanOrEqual(1_800);
  });

  it("draws the tick before the letters and the letters before the statement", () => {
    expect(launchSequence.strokeLeft.start).toBeLessThan(launchSequence.strokeRight.start);
    expect(launchSequence.letters.start).toBeGreaterThan(launchSequence.strokeRight.start);
    expect(launchSequence.statement.start).toBeGreaterThan(endOf(launchSequence.letters));
  });

  it("lets the second stroke finish after the letters begin — one gesture, not a queue", () => {
    expect(endOf(launchSequence.strokeRight)).toBeGreaterThan(launchSequence.letters.start);
  });

  it("hands over quickly when Reduce Motion shows the end state", () => {
    expect(launchReduceMotionMs).toBeLessThan(1_000);
  });

  it("holds the finished mark before dissolving", () => {
    expect(launchSequence.hold).toBeGreaterThan(0);
    expect(launchSequence.handover).toBeGreaterThan(0);
  });
});
