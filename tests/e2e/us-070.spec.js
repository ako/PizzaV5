// US-070 Delivery minimum and free-delivery hints
const { test, expect, add, openCart } = require('./lib');

test('the hint follows the subtotal', async ({ page }) => {
  await add(page, 'pizzas', 'The Root Pizza');
  await openCart(page);
  const drawer = page.locator('.drawer');
  await expect(drawer).toContainText('Delivery minimum is $15.00. Add $0.01 more, or choose pickup at checkout.');
  await expect(drawer.getByRole('link', { name: 'Go to checkout' })).toBeVisible();
  await page.keyboard.press('Escape');
  await add(page, 'sides', 'Garlic Knot Loop');
  await openCart(page);
  await expect(drawer).toContainText('Add $18.51 more for FREE_DISPATCH (free delivery from $40.00).');
  for (let i = 0; i < 2; i++) { await drawer.locator('.cline').first().getByRole('button', { name: 'Increase quantity' }).click(); await expect(drawer.locator('.cline .val').first()).toHaveText(String(i + 2)); }
  await expect(drawer).toContainText('FREE_DISPATCH unlocked: delivery is free for this order.');
});
