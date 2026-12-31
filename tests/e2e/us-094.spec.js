// US-094 Coupon re-check for the order type
const { test, expect, open, exampleB, amount, order } = require('./lib');

test('FREE_DISPATCH counts for delivery only', async ({ page }) => {
  await exampleB(page, 'FREE_DISPATCH');
  await open(page, 'checkout');
  const main = page.locator('main');
  await expect(main).toContainText('Coupon FREE_DISPATCH: Free delivery on this order.');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await expect(main).toContainText('Coupon FREE_DISPATCH: FREE_DISPATCH is valid for delivery orders only');
  await page.getByRole('radio', { name: /DELIVERY/ }).click();
  await expect(amount(page, 'PIPELINE_TRANSIT_FEE')).toContainText('$0.00');
  await expect(main.locator('.coupon, input[name*="oupon"]')).toHaveCount(0);
  await main.getByRole('link', { name: 'Edit manifest' }).click();
  await expect(page.locator('.drawer .coupon')).toBeVisible();
  await order(page, { pickup: true });
});
