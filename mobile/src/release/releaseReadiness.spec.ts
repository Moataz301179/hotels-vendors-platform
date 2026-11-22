import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const scriptPath = fileURLToPath(new URL("../../scripts/release-readiness.mjs", import.meta.url));
const script = readFileSync(scriptPath, "utf8");
const eas = JSON.parse(readFileSync(new URL("../../eas.json", import.meta.url), "utf8")) as {
  build: Record<string, { env?: Record<string, string> }>;
};

function runGate(flag: string | undefined) {
  const env = { ...process.env };
  delete env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW;
  if (flag !== undefined) env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW = flag;
  return spawnSync(process.execPath, [scriptPath], { env, encoding: "utf8" });
}

describe("release readiness visual-review guard", () => {
  it("pins the visual-review flag off in release-bound EAS profiles", () => {
    for (const name of ["production", "preview"]) {
      expect(eas.build[name]?.env?.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW).toBe("0");
    }
  });

  it("asserts the EAS profile pins in the script itself", () => {
    expect(script).toContain("EXPO_PUBLIC_HOVIN_VISUAL_REVIEW");
    expect(script).toContain("build.${profileName}.env.${VISUAL_REVIEW_KEY} must be \"0\"");
    expect(script).toContain('normalized !== "0"');
  });

  it("passes with the flag explicitly disabled", () => {
    const result = runGate("0");
    expect(result.status).toBe(0);
  });

  it("blocks a store-bound release for truthy and non-zero flag values", () => {
    for (const flag of ["1", "2", "true"]) {
      const result = runGate(flag);
      expect(result.status, `flag=${flag}`).toBe(1);
      expect(result.stdout + result.stderr).toContain("EXPO_PUBLIC_HOVIN_VISUAL_REVIEW");
    }
  });
});
