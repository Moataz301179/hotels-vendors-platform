import { describe, expect, it } from "vitest";
import { visualReviewEnabled } from "./visualReview";

describe("visual review bypass", () => {
  it("allows the gallery only in a development build with the flag set", () => {
    expect(visualReviewEnabled({ isDev: true, flag: "1" })).toBe(true);
  });

  it("cannot bypass auth in a production build, even if the flag leaks", () => {
    expect(visualReviewEnabled({ isDev: false, flag: "1" })).toBe(false);
  });

  it("stays off for absent, zero and unexpected flag values", () => {
    expect(visualReviewEnabled({ isDev: true, flag: undefined })).toBe(false);
    expect(visualReviewEnabled({ isDev: true, flag: "0" })).toBe(false);
    expect(visualReviewEnabled({ isDev: true, flag: "2" })).toBe(false);
    expect(visualReviewEnabled({ isDev: true, flag: "true" })).toBe(false);
  });
});
