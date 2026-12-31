// US-010 Toast notifications
const { test, expect, open, quickAdd, toast, settled, PHONE } = require('./lib');

test('adding a pizza shows a toast that names it and offers the cart', async ({ page }) => {
  await open(page, 'configure/inferno-payload');
  await page.getByRole('radio', { name: /LARGE/ }).click();
  await settled(page);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  const t = toast(page, 'Inferno Payload');
  await expect(t).toContainText('added to');
  await expect(t).toHaveAttribute('role', 'status');
  await t.getByText('View manifest').click();
  await expect(page.locator('.drawer')).toBeVisible();
});

test('a success toast disappears by itself, at most three are shown, and the keyboard closes one', async ({ page }) => {
  await open(page, 'drinks'.replace(/^/, 'menu/'));
  const button = quickAdd(page, 'Mate Compiler Tonic');
  for (let i = 0; i < 4; i++) { await button.click(); await settled(page); }
  const shown = page.locator('.toast .toast-x');
  await expect.poll(() => shown.count()).toBeLessThanOrEqual(3);
  const n = await shown.count();
  await shown.first().focus();
  await page.keyboard.press('Enter');
  await expect(shown).toHaveCount(n - 1);
  const box = await page.locator('.toasts').boundingBox();
  expect(box.x).toBeGreaterThan(720); expect(box.y).toBeLessThan(200);
  await expect(page.locator('.toasts')).toHaveAttribute('aria-live', 'polite');
  await expect(shown).toHaveCount(0, { timeout: 9000 });
});

test('on a phone the toasts are at the top, above all layers', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, 'menu/drinks');
  await quickAdd(page, 'Mate Compiler Tonic').click();
  const t = page.locator('.toast').first();
  await expect(t).toBeVisible();
  const box = await t.boundingBox();
  expect(box.y).toBeLessThan(200);
  expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y).closest('.toast'), [box.x + box.width / 2, box.y + box.height / 2])).toBe(true);
});
