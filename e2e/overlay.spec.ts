import { HOST, expect, startFirstMode, test } from './extension';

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

test('works on a page with the strictest content security policy', async ({ page, clickIcon }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('**/strict', (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers: {
        'content-security-policy':
          "default-src 'none'; require-trusted-types-for 'script'; trusted-types 'none'",
      },
      body: '<title>Strict</title><h1>Hello there</h1><p>Read <a href="#a">one</a> and <a href="#b">two</a>.</p>',
    }),
  );
  await page.goto('/strict');
  await clickIcon(page);
  await startFirstMode(page);
  await expect(page.locator(HOST)).toHaveAttribute('data-coins', '0/2');
  // The cat stands at the bottom left. It is only there when the canvas really fills the screen.
  const corner = { clip: { x: 0, y: 640, width: 160, height: 80 } };
  const playing = await page.screenshot(corner);
  await page.keyboard.press('Escape');
  await expect(page.locator(HOST)).not.toBeAttached();
  expect(await page.screenshot(corner)).not.toEqual(playing);
  expect(errors.filter((e) => /style|script|trusted/i.test(e))).toEqual([]);
});
