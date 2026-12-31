// US-034 Menu loading state
const { test, expect, open } = require('./lib');

test('skeleton cards hold the place until the menu arrives', async ({ page }) => {
  await open(page, 'home');
  await page.route('**/xas/**', async r => { await new Promise(f => setTimeout(f, 700)); await r.continue(); });
  await page.goto('/p/menu/pizzas');
  await expect(page.locator('.menu-skeleton .skeleton').first()).toBeVisible();
  const before = await page.locator('.menu-skeleton .skeleton').first().boundingBox();
  await expect(page.locator('.pcard').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.menu-skeleton')).toBeHidden();
  const after = await page.locator('.pcard').first().boundingBox();
  expect(Math.abs(after.x - before.x)).toBeLessThan(5);
  expect(Math.round(after.y - before.y)).toBe(0);
});

test('a menu that cannot be loaded offers a retry', async ({ page }) => {
  await open(page, 'home');
  await page.route('**/xas/**', r => /DS_Ui_Menu|"runtimeOperation"|executeaction/i.test(r.request().postData() || '') ? r.fulfill({ status: 560, body: '{}' }) : r.continue());
  await page.locator('.main-nav').getByText('./menu.ts').click();
  await expect(page.getByRole('button', { name: /Try again|RETRY/i }).or(page.getByRole('link', { name: /Try again|RETRY/i })).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('body')).not.toContainText(/560|exception|stack trace/i);
});
