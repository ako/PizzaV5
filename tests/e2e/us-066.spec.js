// US-066 Apply a coupon
const { test, expect, exampleB, addPizza, openCart, coupon, amount } = require('./lib');

test('a valid code gives its discount', async ({ page }) => {
  await exampleB(page, 'github_student');
  const box = page.locator('.coupon');
  await expect(box).toContainText('GITHUB_STUDENT');
  await expect(box).toContainText('VALIDATED');
  await expect(box).toContainText('Student discount: 15% off, up to $10.');
  await expect(amount(page, 'Coupon Subsidy (GITHUB_STUDENT)')).toContainText('−$3.22');
  await coupon(page, 'FREE_DISPATCH');
  await expect(box).toContainText('Free delivery on this order.');
  await expect(amount(page, 'Coupon Subsidy')).toHaveCount(0);
  await expect(amount(page, 'EXEC_TOTAL_OUTPUT')).toContainText('$21.49');
});

test('the student discount is at most ten dollars', async ({ page }) => {
  await addPizza(page, 'binary-bbq', { size: 'Large', quantity: 4 });
  await openCart(page);
  await coupon(page, 'GITHUB_STUDENT');
  await expect(amount(page, 'Dependencies Subtotal')).toContainText('$96.00');
  await expect(amount(page, 'Coupon Subsidy')).toContainText('−$10.00');
});
