import { defineConfig } from 'vitest/config';

// Used by the playground and the tests. The extension itself is built by scripts/build.ts.
export default defineConfig({
  // A live reload in the middle of an end-to-end test would restart the page.
  cacheDir: process.env.E2E ? 'node_modules/.vite-e2e' : undefined,
  server: process.env.E2E ? { hmr: false, watch: null } : {},
  test: {
    // Modes run without a DOM. Tests that need one start with `// @vitest-environment jsdom`.
    environment: 'node',
    isolate: false,
    include: ['{src,modes,adapters,scripts,templates}/**/*.test.ts'],
  },
});
