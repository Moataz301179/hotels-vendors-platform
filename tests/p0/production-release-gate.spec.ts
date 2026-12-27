import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(".github/workflows/deploy-production.yml", "utf8");
const launcher = readFileSync("deploy/pm2/start-protected.sh", "utf8");

describe("production release gate", () => {
  /* Policy changed 2026-12-27 on the owner's instruction: a release must not
     depend on a laptop reaching api.github.com. A push to main deploys itself,
     but a schema change still refuses the automatic path and demands a manual
     dispatch carrying the confirmation token. The gate moved, it was not
     removed. */
  it("deploys on push, while a schema change still demands a confirmed dispatch", () => {
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toMatch(/push:\s*\n\s*branches:\s*\[main\]/);
    expect(workflow).toContain('changed="$(git diff --name-only "$base" HEAD -- prisma/ | wc -l | tr -d \' \')"');
    expect(workflow).toContain("Refusing automatic deploy: this push changes the database schema");
    expect(workflow).toContain('test "$confirmation" = "APPLY_AFTER_NEON_BACKUP"');
  });

  it("verifies the running source identity after activation", () => {
    expect(workflow).toContain("- run: npm test");
    expect(workflow).toContain('HV_RELEASE_ID="github-${GITHUB_SHA}"');
    expect(workflow).toContain('HV_SOURCE_SHA="$GITHUB_SHA"');
    expect(workflow).toContain('sourceCommit !== expectedSha');
    expect(workflow).toContain('releaseId !== `github-${expectedSha}`');
    expect(workflow).toContain('health.ok !== true');
    expect(workflow).toContain('health.authorization !== "configured"');
  });

  it("builds and runs the release with the protected production Clerk credentials", () => {
    expect(workflow).toContain('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: ${{ secrets.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY }}');
    expect(workflow).toContain('CLERK_SECRET_KEY: ${{ secrets.CLERK_SECRET_KEY }}');
    expect(workflow).toContain('HV_RUNTIME_ENV_FILE="$RELEASE/.runtime-env"');
    expect(workflow).toContain('pk_live_');
    expect(launcher).toContain("exec node server.js");
    expect(launcher).not.toContain(".next/standalone/server.js");
  });

  it("pins the VPS SSH host key and verifies public TLS without insecure bypasses", () => {
    expect(workflow).toContain('VPS_SSH_HOST_KEY: ${{ secrets.VPS_SSH_HOST_KEY }}');
    expect(workflow).toContain('ssh-keygen -F "$VPS_HOST" -f ~/.ssh/known_hosts');
    expect(workflow).not.toContain('ssh-keyscan -H "$VPS_HOST"');
    expect(workflow).toContain("curl --fail --silent --show-error --proto '=https' --tlsv1.2 https://www.hotelsvendors.com/api/health");
    expect(workflow).toContain("curl --fail --silent --show-error --proto '=https' --tlsv1.2 --head --max-time 20 https://www.hotelsvendors.com/");
    expect(workflow).not.toContain('curl -ks');
  });
});
