// vitest.solver.config.ts
// Solver-layer unit tests. The default vitest.config.ts is intentionally
// P0-only, and the general tests/unit suite contains stale specs that import
// modules which no longer exist. This config runs only the solver-layer specs.
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: {
    globals: true,
    environment: 'node',
    include: [
      'tests/unit/solver-*.spec.ts',
      'tests/unit/pre-po-one-truth-concept.spec.ts',
      'tests/unit/grid-auction.spec.ts',
      'tests/unit/payment-guarantee-gate.spec.ts',
      'tests/unit/procurement-budgetary-module.spec.ts',
      'tests/unit/smart-fix-autonomy.spec.ts',
    ],
    exclude: ['node_modules/**'],
    sequence: { sequential: true },
    testTimeout: 10_000,
  },
});
