import { defineConfig } from '@playwright/test';

export const PORT = 5199;

export default defineConfig({
  testDir: 'e2e',
  timeout: 15_000,
  fullyParallel: true,
  workers: 2,
  reporter: process.env.CI ? 'github' : 'line',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1280, height: 720 },
    // The fake video page starts its sound by itself.
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/fixtures/article.html`,
    reuseExistingServer: !process.env.CI,
  },
});
