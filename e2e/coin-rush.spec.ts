import { HOST, expect, startFirstMode, test } from './extension';

test('starts from the menu with the keyboard and counts the links on screen', async ({ page, clickIcon }) => {
  await page.goto('/fixtures/article.html');
  await clickIcon(page);
  await startFirstMode(page);
  await expect(page.locator(HOST)).toHaveAttribute('data-coins', /^0\/\d+$/);
});

test('never clicks the page and leaves typing alone', async ({ page, clickIcon }) => {
  await page.goto('/fixtures/article.html');
  await page.evaluate(() => {
    const w = window as unknown as { heard: string[] };
    w.heard = [];
    for (const type of ['click', 'keydown']) {
      document.addEventListener(type, (e) => w.heard.push(type + ((e as KeyboardEvent).code ?? '')));
    }
  });
  await clickIcon(page);
  await startFirstMode(page);

  const link = (await page.getByRole('link', { name: 'News' }).boundingBox())!;
  await page.mouse.click(link.x + 5, link.y + 5);
  await page.keyboard.press('Space');
  expect(
    await page.evaluate(() => [location.hash, scrollY, (window as unknown as { heard: string[] }).heard]),
  ).toEqual(['', 0, []]);

  await page.focus('#search');
  await page.keyboard.type('a wasd x');
  await expect(page.locator('#search')).toHaveValue('a wasd x');
  await page.keyboard.press('Escape');
  await expect(page.locator(HOST)).not.toBeAttached();
});

test('scrolling finds more coins and quitting scrolls back', async ({ page, clickIcon }) => {
  await page.goto('/fixtures/article.html');
  await clickIcon(page);
  await startFirstMode(page);
  const host = page.locator(HOST);
  await expect(host).toHaveAttribute('data-coins', /\/\d+$/);
  const total = async () => Number((await host.getAttribute('data-coins'))!.split('/')[1]);
  const before = await total();
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 500);
  await expect.poll(total).toBeGreaterThan(before);
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});
