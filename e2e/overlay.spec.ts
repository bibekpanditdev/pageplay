import { HOST, expect, test } from './extension';

test('opens over the page, survives hostile CSS and leaves nothing behind', async ({ page, clickIcon }) => {
  await page.goto('/fixtures/article.html');
  const before = await page.content();

  await clickIcon(page);
  await expect(page.locator(HOST)).toBeAttached();
  const box = await page.locator(HOST).boundingBox();
  expect(box).toEqual({ x: 0, y: 0, width: 1280, height: 720 });
  expect(await page.locator(HOST).evaluate((el) => el.shadowRoot)).toBeNull();

  await page.keyboard.press('Escape');
  await expect(page.locator(HOST)).not.toBeAttached();
  expect(await page.content()).toBe(before);
});

test('the icon works as a toggle', async ({ page, clickIcon }) => {
  await page.goto('/fixtures/article.html');
  await clickIcon(page);
  await expect(page.locator(HOST)).toBeAttached();
  await clickIcon(page);
  await expect(page.locator(HOST)).not.toBeAttached();
});
