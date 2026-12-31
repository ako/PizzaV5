// US-073 Proceed to checkout
const { test, expect, open, add, openCart, exampleB } = require('./lib');

test('the cart leads to the checkout with its lines', async ({ page }) => {
  await exampleB(page);
  await openCart(page);
  await page.locator('.drawer').getByRole('link', { name: 'Go to checkout' }).click();
  await expect(page).toHaveURL(/checkout/);
  await expect(page.locator('.sum-line')).toHaveCount(2);
});

test('drinks alone cannot be ordered', async ({ page }) => {
  await add(page, 'drinks', 'Mate Compiler Tonic', 'Mate Compiler Tonic', 'Mate Compiler Tonic', 'Mate Compiler Tonic');
  await openCart(page);
  const go = page.locator('.drawer').getByRole('button', { name: /^Go to checkout/ });
  await expect(go).toBeDisabled();
  await expect(page.locator('.drawer')).toContainText("Add at least one pizza, side or dessert. Drinks-only orders can't be deployed.");
});
