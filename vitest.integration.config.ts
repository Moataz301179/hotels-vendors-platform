import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/integration/**/*.spec.ts'],
    // All integration files share one scratch database and seed global
    // permission rows; parallel files race on those upserts. Run files and
    // tests sequentially.
    fileParallelism: false,
    sequence: { sequential: true },
    testTimeout: 30_000,
  },
});
