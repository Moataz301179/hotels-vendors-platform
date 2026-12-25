import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const harnessDir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(harnessDir, '../../..');
export default defineConfig({
  root: harnessDir,
  plugins: [react()],
  resolve: { alias: { '@': repo } },
  css: { postcss: repo + '/postcss.config.mjs' },
  build: { outDir: path.join(harnessDir, 'dist'), emptyOutDir: true },
});
