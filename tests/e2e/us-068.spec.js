// US-068 Remove or replace the coupon
const { test, expect, exampleB, coupon, amount } = require('./lib');

test('a coupon can be replaced and removed, a wrong code changes nothing', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  const box = page.locator('.coupon');
  await expect(amount(page, 'Coupon Subsidy')).toContainText('−$3.22');
  await page.getByRole('button', { name: 'Remove coupon GITHUB_STUDENT' }).click();
  await expect(amount(page, 'Coupon Subsidy')).toHaveCount(0);
  await expect(amount(page, 'EXEC_TOTAL_OUTPUT')).toContainText('$21.49');
  await coupon(page, 'GITHUB_STUDENT');
  await expect(amount(page, 'Coupon Subsidy')).toContainText('−$3.22');
  await coupon(page, 'FREE_DISPATCH');
  await expect(box).toContainText('FREE_DISPATCH'); await expect(amount(page, 'Coupon Subsidy')).toHaveCount(0);
  await coupon(page, 'PIZZA50');
  await expect(box).toContainText('Coupon not found: PIZZA50');
  await expect(box).toContainText('Free delivery on this order.');
});
