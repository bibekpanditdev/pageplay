import { expect, test } from '@playwright/test';
import { play } from './playground';

test('Coin Rush: collecting every coin ends the level and saves the best time', async ({ page }) => {
  const frame = await play(page, 'article', 'coin-rush');
  await frame.waitForFunction(() => {
    const { world } = window.session;
    const coin = world!.entities.find((e) => e.kind === 'coin' && !e.gone);
    if (coin) Object.assign(world!.player, { x: coin.x + coin.w / 2 - 10, y: coin.y - 8, vy: 0 });
    return window.session.state === 'result';
  });
  const saved = await frame.evaluate(() =>
    Object.entries(localStorage).find(([k]) => k.includes('best:coin-rush')),
  );
  expect(JSON.parse(saved![1]).time).toBeGreaterThan(0);
});

test('YouTube Boss: hears the beat, and the video plays on after quitting', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const frame = await play(page, 'youtube', 'youtube-boss');
  const roles = await frame.evaluate(() => window.session.world!.entities.map((e) => e.role));
  for (const role of ['video', 'thumbnail', 'comment', 'progress']) expect(roles).toContain(role);
  // Nothing from the advert box may be part of the level.
  const inAdvert = await frame.evaluate(() =>
    window.session.world!.entities.some((e) => e.el?.closest('ytd-ad-slot-renderer')),
  );
  expect(inAdvert).toBe(false);

  await frame.waitForFunction(() => window.session.world!.shots.some((s) => s.from === 'enemy'));
  await page.keyboard.press('Escape');
  await expect(frame.locator('html')).toHaveAttribute('data-stopped', '');
  const video = () =>
    frame.evaluate(() => {
      const v = document.querySelector('video')!;
      const tracks = (v.srcObject as MediaStream).getTracks();
      return { time: v.currentTime, live: tracks.every((t) => t.readyState === 'live') };
    });
  const before = await video();
  expect(before.live).toBe(true);
  await expect.poll(async () => (await video()).time).toBeGreaterThan(before.time);
});
