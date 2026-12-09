import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@test': fileURLToPath(new URL('./test', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.e2e-spec.ts'],
    setupFiles: ['./test/setup-call-data-keys.ts'],
    // PGlite boots a WASM PostgreSQL per test; allow time for migrations.
    hookTimeout: 60_000,
    testTimeout: 60_000,
  },
});
