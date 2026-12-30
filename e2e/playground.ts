import type { Frame, Page } from '@playwright/test';
import type { Session } from '../src/core/session';

declare global {
  interface Window {
    /** Set by playground/boot.ts. */
    session: Session;
  }
}

/** Opens a fixture in the playground with a mode already running. */
export async function play(page: Page, fixture: string, mode: string): Promise<Frame> {
  await page.goto(`/playground/?page=${fixture}&mode=${mode}`);
  const frame = (await (await page.waitForSelector('iframe')).contentFrame())!;
  await frame.waitForFunction(() => window.session?.world);
  return frame;
}
