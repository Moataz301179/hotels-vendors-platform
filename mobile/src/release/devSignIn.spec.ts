import { describe, expect, it } from "vitest";
import { devSignInEnabled } from "./devSignIn";

describe("preview dev-sign-in gate", () => {
  it("allows only the exact flag value", () => {
    expect(devSignInEnabled({ flag: "1" })).toBe(true);
    for (const flag of [undefined, "", "0", "2", "true", " 1 "]) {
      expect(devSignInEnabled({ flag }), `flag=${String(flag)}`).toBe(false);
    }
  });

  it("never combines the operator form with the no-auth gallery", () => {
    expect(devSignInEnabled({ flag: "1", visualReview: true })).toBe(false);
  });

  it("refuses unknown runtime environments but allows internal mobile channels", () => {
    expect(devSignInEnabled({ flag: "1", executionEnvironment: "standalone" })).toBe(true);
    expect(devSignInEnabled({ flag: "1", executionEnvironment: "storeClient" })).toBe(true);
    expect(devSignInEnabled({ flag: "1", executionEnvironment: "bare" })).toBe(true);
    expect(devSignInEnabled({ flag: "1", executionEnvironment: "web" })).toBe(false);
    expect(devSignInEnabled({ flag: "1", executionEnvironment: "unknown" })).toBe(false);
  });
});
