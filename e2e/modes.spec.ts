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
