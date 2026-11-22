import { describe, expect, it } from "vitest";
import { phoneBlockingSurface } from "./phonePhase";

describe("phone blocking surface", () => {
  it("shows the configuration failure surface instead of a boot splash", () => {
    expect(phoneBlockingSurface("config")).toBe("config");
  });

  it("keeps honest retry surfaces for connection and load failures", () => {
    expect(phoneBlockingSurface("offline")).toBe("offline");
    expect(phoneBlockingSurface("error")).toBe("error");
  });

  it("reserves the boot splash for genuine loading states", () => {
    expect(phoneBlockingSurface("loading")).toBe("boot");
    expect(phoneBlockingSurface("ready")).toBe("boot");
  });
});
