// US-062 Empty cart state
const { test, expect, open, openCart } = require('./lib');

test('an empty cart leads to the menu', async ({ page }) => {
  await open(page, 'home');
  await openCart(page);
  const drawer = page.locator('.drawer');
  await expect(drawer.locator('img[src*="empty-cart"]')).toBeVisible();
  await expect(drawer).toContainText('MANIFEST.LOCK is empty');
  await expect(drawer.locator('.sum-row, .sum-total, .coupon')).toHaveCount(0);
  await expect(drawer.getByRole('link', { name: 'Go to checkout' })).toHaveCount(0);
  await drawer.getByText('git checkout menu').click();
  await expect(page).toHaveURL(/menu\/pizzas/);
});
