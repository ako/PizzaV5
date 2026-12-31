// US-032 Terminal Debugger cart panel (desktop menu)
const { test, expect, open, quickAdd, TABLET } = require('./lib');

test('the panel follows the cart', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const panel = page.locator('.debugger');
  expect(Math.round((await panel.boundingBox()).width)).toBe(320);
  await expect(panel).toContainText('Terminal Debugger');
  await expect(panel).toContainText('session: active_order');
  await expect(panel).toContainText('Waiting for input');
  await expect(panel.locator('.cursor')).toHaveCount(1);
  const execute = panel.getByRole('button', { name: /^Go to checkout/ });
  await expect(execute).toBeDisabled();
  await expect(execute).toHaveAttribute('title', /manifest is empty/);
  await quickAdd(page, 'Inferno Payload').click();
  await expect(panel).toContainText('1× Inferno Payload (Medium 12") $18.49');
  await expect(panel).toContainText('1 dependency installed');
  await expect(panel.locator('.dbg-foot .price')).toHaveText('$18.49');
  await panel.getByRole('button', { name: 'Open cart' }).click();
  await expect(page.locator('.drawer')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize(TABLET);
  await expect(panel).toBeHidden();
  await page.setViewportSize({ width: 1200, height: 900 });
  await panel.getByRole('link', { name: 'Go to checkout' }).click();
  await expect(page).toHaveURL(/checkout/);
});
