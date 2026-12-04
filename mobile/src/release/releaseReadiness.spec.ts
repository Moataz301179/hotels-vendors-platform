import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const scriptPath = fileURLToPath(new URL("../../scripts/release-readiness.mjs", import.meta.url));
const script = readFileSync(scriptPath, "utf8");
const eas = JSON.parse(readFileSync(new URL("../../eas.json", import.meta.url), "utf8")) as {
  build: Record<string, { distribution?: string; env?: Record<string, string> }>;
};

function runGate(flags: { visual?: string; devSignIn?: string } = {}) {
  const env = { ...process.env };
  delete env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW;
  delete env.EXPO_PUBLIC_HOVIN_DEV_SIGNIN;
  if (flags.visual !== undefined) env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW = flags.visual;
  if (flags.devSignIn !== undefined) env.EXPO_PUBLIC_HOVIN_DEV_SIGNIN = flags.devSignIn;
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
    expect(script).toContain('build.${profileName}.env.${VISUAL_REVIEW_KEY} must be "0"');
    expect(script).toContain('normalized !== "0"');
  });

  it("passes with the flag explicitly disabled", () => {
    const result = runGate({ visual: "0" });
    expect(result.status).toBe(0);
  });

  it("blocks a store-bound release for truthy and non-zero flag values", () => {
    for (const flag of ["1", "2", "true"]) {
      const result = runGate({ visual: flag });
      expect(result.status, `flag=${flag}`).toBe(1);
      expect(result.stdout + result.stderr).toContain("EXPO_PUBLIC_HOVIN_VISUAL_REVIEW");
    }
  });
});

describe("release readiness preview dev-sign-in guard", () => {
  it("pins dev sign-in off in production and on for internal dev/preview profiles", () => {
    expect(eas.build.production?.env?.EXPO_PUBLIC_HOVIN_DEV_SIGNIN).toBe("0");
    expect(eas.build.development?.env?.EXPO_PUBLIC_HOVIN_DEV_SIGNIN).toBe("1");
    expect(eas.build.preview?.env?.EXPO_PUBLIC_HOVIN_DEV_SIGNIN).toBe("1");
  });

  it("keeps the preview profile internal and free of a baked API origin", () => {
    expect(eas.build.preview?.distribution).toBe("internal");
    expect(eas.build.preview?.env?.EXPO_PUBLIC_HOVIN_API_ORIGIN).toBeUndefined();
  });

  it("asserts production pinning and internal distribution in the script itself", () => {
    expect(script).toContain('eas.json build.production.env.${DEV_SIGNIN_KEY} must be "0"');
    expect(script).toContain('build.preview.distribution to be \\"internal\\"');
  });

  it("blocks a store-bound check when the shell enables either dev flag", () => {
    for (const devSignIn of ["1", "2", "true"]) {
      const result = runGate({ devSignIn });
      expect(result.status, `devSignIn=${devSignIn}`).toBe(1);
      expect(result.stdout + result.stderr).toContain("EXPO_PUBLIC_HOVIN_DEV_SIGNIN");
    }
  });

  it("passes with both dev flags explicitly disabled", () => {
    const result = runGate({ visual: "0", devSignIn: "0" });
    expect(result.status).toBe(0);
  });
});
