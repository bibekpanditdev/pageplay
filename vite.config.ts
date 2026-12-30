import { defineConfig } from 'vitest/config';

// Used by the playground and the tests. The extension itself is built by scripts/build.ts.
export default defineConfig({
  test: {
    // Modes run without a DOM. Tests that need one start with `// @vitest-environment jsdom`.
    environment: 'node',
    isolate: false,
    include: ['{src,modes,adapters,scripts,templates}/**/*.test.ts'],
  },
});
