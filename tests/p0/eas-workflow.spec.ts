import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Contract for the HOVIN mobile EAS build pipeline.
 * - The mobile-gates job still runs on PRs pushing mobile changes.
 * - A separate `eas-build` job runs ONLY on push to main (never on PR paths),
 *   so a fork PR cannot trigger a cloud build.
 * - EXPO_TOKEN is required before the build runs; absence fails closed.
 * - The EAS projectId must be a real UUID (not the placeholder) before the
 *   build runs; the placeholder fails closed.
 * - The production profile is used for both platforms (app-bundle / m-medium).
 * - Build URLs are uploaded as artifacts for the owner to fetch.
 */

const workflow = readFileSync(".github/workflows/hovin-mobile.yml", "utf8");
const easConfig = readFileSync("mobile/eas.json", "utf8");

describe("HOVIN mobile EAS build pipeline", () => {
  it("separates PR-only mobile gates from a main-only eas-build job", () => {
    expect(workflow).toContain("eas-build:");
    expect(workflow).toContain("needs: [mobile-gates]");
    expect(workflow.match(/if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/g)?.length ?? 0).toBe(1);
  });

  it("fails closed when EXPO_TOKEN is missing", () => {
    expect(workflow).toContain("EXPO_TOKEN missing — cannot authenticate EAS");
    expect(workflow).toContain("exit 1");
  });

  it("fails closed when the EAS projectId is still a placeholder", () => {
    expect(workflow).toContain("REPLACE_WITH_EAS_PROJECT_ID");
    expect(workflow).toContain("EAS projectId is a placeholder");
  });

  it("uses the production profile for both iOS and Android, non-interactive", () => {
    expect(workflow).toContain("eas build --platform ios --profile production --non-interactive --json");
    expect(workflow).toContain("eas build --platform android --profile production --non-interactive --json");
  });

  it("uploads build URLs as artifacts so the owner can fetch them", () => {
    expect(workflow).toContain("actions/upload-artifact@v4");
    expect(workflow).toContain("name: eas-build-urls-${{ github.sha }}");
  });

  it("keeps the production profile pointed at the production API origin", () => {
    expect(easConfig).toContain('"production"');
    expect(easConfig).toContain('"EXPO_PUBLIC_HOVIN_API_ORIGIN"');
    expect(easConfig).toContain('"https://www.hotelsvendors.com"');
    expect(easConfig).toContain('"app-bundle"');
  });
});
