// US-092 Empty-cart redirect
const { test, expect, toast, add, order } = require('./lib');

test('without a cart the checkout leads to the menu', async ({ page }) => {
  await page.goto('/p/checkout');
  await expect(page).toHaveURL(/menu\/pizzas/);
  await expect(toast(page, 'MANIFEST.LOCK is empty. Import a module first.')).toBeVisible();
  await add(page, 'pizzas', 'Inferno Payload');
  await order(page, { pickup: true });
  await page.goto('/p/checkout');
  await expect(page).toHaveURL(/menu\/pizzas/);
});
