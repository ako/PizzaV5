// US-069 Totals in the cart
const { test, expect, exampleB, exampleA, openCart, amount } = require('./lib');

test('example B with the student discount', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  await expect(amount(page, 'Dependencies Subtotal')).toContainText('$21.49');
  await expect(amount(page, 'Coupon Subsidy (GITHUB_STUDENT)')).toContainText('−$3.22');
  await expect(amount(page, 'Pipeline Transit Fee')).toContainText('calculated at checkout');
  await expect(amount(page, 'SALES_TAX')).toContainText('calculated at checkout');
  await expect(amount(page, 'EXEC_TOTAL_OUTPUT')).toHaveText(/before delivery fee, tax and tip.*\$18\.27/s);
  await page.locator('.cline').last().getByRole('button', { name: 'Increase quantity' }).click();
  await expect(amount(page, 'Dependencies Subtotal')).toContainText('$27.99');
  await expect(amount(page, 'Coupon Subsidy')).toContainText('−$4.20');
  await expect(amount(page, 'EXEC_TOTAL_OUTPUT')).toContainText('$23.79');
});

test('example A without a coupon', async ({ page }) => {
  await exampleA(page);
  await openCart(page);
  await expect(amount(page, 'Dependencies Subtotal')).toContainText('$55.50');
  await expect(amount(page, 'EXEC_TOTAL_OUTPUT')).toContainText('$55.50');
  await expect(page.locator('.drawer')).not.toContainText('$4.79');
});
