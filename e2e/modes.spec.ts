import { type Frame, expect, test } from '@playwright/test';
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

/** The page as the site sees it, without the playground's own script tag and marker. */
const pageHtml = (frame: Frame) =>
  frame.evaluate(() => document.head.outerHTML + document.body.outerHTML + scrollX + ',' + scrollY);

test('Destroyer: breaks the whole page, repairs it and never changes an element', async ({ page }) => {
  const frame = await play(page, 'article', 'destroyer');
  const before = await pageHtml(frame);
  await frame.evaluate(() => {
    const world = window.session.world!;
    for (const e of [...world.entities]) world.damage(e, 99, e.x, e.y);
  });
  expect(await frame.evaluate(() => window.session.world!.debris.count)).toBeGreaterThan(50);
  await frame.waitForFunction(() => window.session.state === 'result');
  expect(await frame.evaluate(() => window.session.world!.debris.count)).toBe(0);
  expect(await pageHtml(frame)).toBe(before);
});

test('Instagram Runner: hearts are collected, no like button is ever pressed', async ({ page }) => {
  const frame = await play(page, 'instagram', 'instagram-runner');
  const before = await pageHtml(frame);
  await frame.waitForFunction(() => {
    const world = window.session.world!;
    const heart = world.entities.find((e) => e.role === 'like' && !e.gone);
    if (heart) Object.assign(world.player, { x: heart.x, y: heart.y, vy: 0 });
    return world.score > 300;
  });
  await page.mouse.click(700, 400);
  await page.keyboard.press('Escape');
  await expect(frame.locator('html')).toHaveAttribute('data-stopped', '');
  expect(await frame.evaluate(() => (window as unknown as { pressed: number }).pressed)).toBe(0);
  expect(await pageHtml(frame)).toBe(before);
});

test('Floor is Lava: scrolls down to start and back up at the end', async ({ page }) => {
  const frame = await play(page, 'article', 'floor-is-lava');
  expect(await frame.evaluate(() => scrollY)).toBeGreaterThan(100);
  await frame.waitForFunction(() => {
    const { world, state } = window.session;
    if (world!.status === 'playing') world!.player.launch(600);
    return state === 'result' && world!.status === 'won';
  });
  await page.keyboard.press('Escape');
  await expect.poll(() => frame.evaluate(() => scrollY)).toBe(0);
});

test('a mode that crashes takes the overlay with it', async ({ page }) => {
  const frame = await play(page, 'article', 'coin-rush');
  await frame.evaluate(() => {
    window.session.world!.step = () => {
      throw new Error('broken on purpose');
    };
  });
  await expect(frame.locator('html')).toHaveAttribute('data-stopped', '');
  await expect(frame.locator('[popover]')).toHaveCount(0);
});

test('the keyboard and the mouse control the cat', async ({ page }) => {
  const frame = await play(page, 'article', 'coin-rush');
  const cat = () =>
    frame.evaluate(() => {
      const { player, shots } = window.session.world!;
      return { x: player.x, y: player.y, vx: player.vx, shots: shots.length };
    });
  const start = await cat();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await cat()).x).toBeGreaterThan(start.x + 40);
  await page.keyboard.up('ArrowRight');
  await expect.poll(async () => (await cat()).vx).toBe(0);

  await page.keyboard.down('Space');
  await expect.poll(async () => (await cat()).y).toBeLessThan(start.y - 30);
  await page.keyboard.up('Space');

  await page.mouse.move(640, 300);
  await page.mouse.down();
  await expect.poll(async () => (await cat()).shots).toBeGreaterThan(0);
  await page.mouse.up();
});
