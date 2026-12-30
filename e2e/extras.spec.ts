import { readFileSync } from 'node:fs';
import { APP_NAME } from '../src/config';
import { HOST, expect, startFirstMode, test } from './extension';
import { play } from './playground';

test('settings are saved and used by the next game', async ({ page, extension, clickIcon }) => {
  const worker = extension.serviceWorkers()[0] ?? (await extension.waitForEvent('serviceworker'));
  const options = new URL('options.html', worker.url()).href;
  await page.goto(options);
  await expect(page).toHaveTitle(`${APP_NAME} settings`);
  await page.getByRole('radio', { name: /Hard/ }).check();
  await page.getByRole('button', { name: /Pause, key 1/ }).click();
  await page.keyboard.press('KeyO');
  await expect(page.getByRole('button', { name: 'Pause, key 1: O' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('radio', { name: /Hard/ })).toBeChecked();

  await page.goto('/fixtures/article.html');
  await clickIcon(page);
  await startFirstMode(page);
  await page.keyboard.press('KeyO');
  await expect(page.locator(HOST)).toHaveAttribute('data-state', 'paused');
  await page.keyboard.press('KeyO');
  await expect(page.locator(HOST)).toHaveAttribute('data-state', 'playing');

  await page.goto(options);
  await page.getByRole('button', { name: 'Reset all settings' }).click();
  await expect(page.getByRole('radio', { name: 'Normal' })).toBeChecked();
});

test('the second run has a ghost of the first', async ({ page }) => {
  const frame = await play(page, 'article', 'coin-rush');
  const finish = () =>
    frame.waitForFunction(() => {
      const { world, state } = window.session;
      if (world!.time > 0.5) for (const e of world!.entities) if (e.kind === 'coin') e.gone = true;
      if (world!.time > 0.5) world!.coins = 1;
      return state === 'result';
    });
  await finish();
  expect(await frame.evaluate(() => window.session['ghost'])).toBeNull();
  await page.keyboard.press('Enter');
  await frame.waitForFunction(() => window.session['ghost'] !== null);
  expect(await frame.evaluate(() => window.session['ghost']!.samples.length)).toBeGreaterThan(9);
});

test('the result can be saved as an image', async ({ page }) => {
  const frame = await play(page, 'article', 'coin-rush');
  await frame.evaluate(() => window.session.world!.win());
  await frame.waitForFunction(() => window.session.state === 'result');
  const saved = page.waitForEvent('download');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const png = readFileSync(await (await saved).path());
  expect([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
    'PNG',
    1200,
    630,
  ]);
});

test('the daily challenge starts from the menu with its own rules', async ({ page }) => {
  await page.goto('/playground/?page=article');
  const frame = (await (await page.waitForSelector('iframe')).contentFrame())!;
  await frame.waitForFunction(() => window.session?.state === 'menu');
  await frame.evaluate(() => window.session['overlay'].root.querySelector<HTMLElement>('.wide')!.click());
  await frame.waitForFunction(() => window.session.state === 'playing');
  const [rules, daily] = await frame.evaluate(() => [
    window.session.world!.rules,
    window.session['daily']!.rules,
  ]);
  expect(rules).toEqual(daily);
  expect(rules).not.toEqual({ gravity: 1, speed: 1, jump: 1, jumps: 2, danger: 1, hp: 3 });
});
