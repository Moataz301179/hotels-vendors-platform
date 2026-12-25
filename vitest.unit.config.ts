// Vitest configuration for the general tests/unit suite.
// The default vitest.config.ts is intentionally P0-only; this config runs the
// maintained tests/unit/** specs. Two stale specs are excluded because they
// import modules that no longer exist in the repository (tracked in the
// backlog: tests/unit/public-home-navigation.spec.ts references removed
// components/v2/brand + data/supplier-visuals.json;
// tests/unit/permission-matrix.invariant.spec.ts references a missing
// prisma/seed-role-permissions module).
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/unit/**/*.spec.ts"],
    exclude: [
      "node_modules/**",
      "tests/unit/public-home-navigation.spec.ts",
      "tests/unit/permission-matrix.invariant.spec.ts",
    ],
    sequence: { sequential: true },
    testTimeout: 10_000,
  },
});
