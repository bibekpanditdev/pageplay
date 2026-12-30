import { defineConfig } from 'vitest/config';

// Used by the playground and the tests. The extension itself is built by scripts/build.ts.
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['{src,modes,adapters,scripts}/**/*.test.ts'],
  },
});
