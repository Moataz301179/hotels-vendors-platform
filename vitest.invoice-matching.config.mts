import { defineConfig } from "vitest/config";

// Focused config for Stream A. The default configs include the whole p0 suite,
// whose unrelated CSS imports fail on this checkout's missing native module.
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/p0/invoice-matching.spec.ts"],
    testTimeout: 10_000,
  },
});
