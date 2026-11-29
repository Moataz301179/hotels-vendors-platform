import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    globals: true,
    environment: "node",
    include: [
      "tests/marketplace-local/**/*.spec.ts",
      "tests/marketplace-local/**/*.spec.tsx",
    ],
    sequence: { sequential: true },
    testTimeout: 10_000,
  },
});
