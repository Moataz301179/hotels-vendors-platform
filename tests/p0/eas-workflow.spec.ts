import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Contract for the HOVIN mobile EAS build pipeline.
 * - PRs run mobile gates only.
 * - Production EAS builds are manual (`workflow_dispatch`) or tag-driven
 *   (`hovin-v*`), never routine pushes to main.
 * - EXPO_TOKEN and a real EAS projectId are required before submission.
 * - Both platform builds use the production profile and are non-interactive.
 * - Each build URL is uploaded as a separate artifact keyed to the source SHA.
 */
const workflow = readFileSync(".github/workflows/hovin-mobile.yml", "utf8");
const easConfig = readFileSync("mobile/eas.json", "utf8");

describe("HOVIN mobile EAS build pipeline", () => {
  it("keeps production builds manual or tag-driven", () => {
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain('"hovin-v*"');
    expect(workflow).not.toMatch(/push:\s*\n\s*branches:\s*\n\s*-\s*main/);
  });

  it("keeps PR mobile gates independent of cloud builds", () => {
    expect(workflow).toContain("mobile-gates:");
    expect(workflow).toContain("needs: [mobile-gates]");
  });

  it("fails closed when EXPO_TOKEN is missing", () => {
    expect(workflow).toContain("EXPO_TOKEN missing - cannot authenticate EAS");
    expect(workflow).toContain("exit 1");
  });

  it("fails closed when the EAS projectId is still a placeholder", () => {
    expect(workflow).toContain("REPLACE_WITH_EAS_PROJECT_ID");
    expect(workflow).toContain("EAS projectId is a placeholder");
  });

  it("uses the production profile for both platforms, non-interactively", () => {
    expect(workflow).toContain("eas build --platform ios --profile production --non-interactive --json");
    expect(workflow).toContain("eas build --platform android --profile production --non-interactive --json");
  });

  it("uploads each platform build URL as a same-SHA artifact", () => {
    expect(workflow).toContain("actions/upload-artifact@v4");
    expect(workflow).toContain("name: eas-build-ios-urls-${{ github.sha }}");
    expect(workflow).toContain("name: eas-build-android-urls-${{ github.sha }}");
  });

  it("keeps the production profile pointed at the production API origin", () => {
    expect(easConfig).toContain('"production"');
    expect(easConfig).toContain('"EXPO_PUBLIC_HOVIN_API_ORIGIN"');
    expect(easConfig).toContain('"https://www.hotelsvendors.com"');
    expect(easConfig).toContain('"app-bundle"');
  });

  it("binds preview and production EAS builds to the HOTELSVENDORS production Clerk instance", () => {
    const parsed = JSON.parse(easConfig) as { build: Record<string, { env?: Record<string, string> }> };
    for (const profile of ["preview", "production"]) {
      const key = parsed.build[profile]?.env?.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
      expect(key).toMatch(/^pk_live_/);
      expect(Buffer.from(key.split("_")[2], "base64").toString()).toBe("clerk.hotelsvendors.com$");
      expect(parsed.build[profile]?.env?.EXPO_PUBLIC_HOVIN_API_ORIGIN).toBe("https://www.hotelsvendors.com");
    }
  });
});
