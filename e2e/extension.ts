import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContext, type Page, test as base, chromium, expect } from '@playwright/test';
import { APP_ID } from '../src/config';

export { expect };
export const HOST = `#${APP_ID}-root`;

/** Waits for the menu and starts its first mode with the keyboard. */
export async function startFirstMode(page: Page): Promise<void> {
  await expect(page.locator(HOST)).toHaveAttribute('data-state', 'menu');
  await page.keyboard.press('Enter');
  await expect(page.locator(HOST)).toHaveAttribute('data-state', 'playing');
}

interface Fixtures {
  /** Presses the toolbar icon for the given page. */
  clickIcon: (page: Page) => Promise<void>;
}

/**
 * Runs the built extension in Chromium. A test cannot press the real toolbar icon, which is what
 * grants `activeTab`, so the copy used here also gets access to the local test server.
 */
export const test = base.extend<Fixtures, { extension: BrowserContext }>({
  extension: [
    async ({}, use) => {
      if (!existsSync('dist/chrome/manifest.json')) throw new Error('Run "npm run build" first');
      const dir = mkdtempSync(join(tmpdir(), `${APP_ID}-e2e-`));
      cpSync('dist/chrome', dir, { recursive: true });
      const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
      manifest.host_permissions = ['http://127.0.0.1/*'];
      writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));

      const context = await chromium.launchPersistentContext('', {
        channel: 'chromium',
        viewport: { width: 1280, height: 720 },
        args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
      });
      await use(context);
      await context.close();
      rmSync(dir, { recursive: true, force: true });
    },
    // Opening and closing the browser can be slow on a busy machine. That is not a failed test.
    { scope: 'worker', timeout: 60_000 },
  ],
  context: async ({ extension }, use) => use(extension),
  page: async ({ extension, baseURL }, use) => {
    const page = await extension.newPage();
    const goto = page.goto.bind(page);
    page.goto = (url, options) => goto(new URL(url, baseURL).href, options);
    await use(page);
    await page.close();
  },
  clickIcon: async ({ extension }, use) => {
    const worker = extension.serviceWorkers()[0] ?? (await extension.waitForEvent('serviceworker'));
    await use(async (page) => {
      await page.bringToFront();
      await worker.evaluate(async (url) => {
        const [tab] = await chrome.tabs.query({ url: url + '*' });
        (chrome.action.onClicked as unknown as { dispatch(tab: chrome.tabs.Tab): void }).dispatch(tab);
      }, page.url().split('#')[0]);
    });
  },
});
