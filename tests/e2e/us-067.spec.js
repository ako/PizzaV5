// US-067 Coupon validation messages
const { test, expect, add, openCart, coupon, open, order, db } = require('./lib');

test('each problem has its own message and never blocks the order', async ({ page }) => {
  await add(page, 'pizzas', 'The Root Pizza');
  await openCart(page);
  const box = page.locator('.coupon');
  await coupon(page, 'PIZZA50'); await expect(box).toContainText('Coupon not found: PIZZA50');
  await expect(page.getByRole('button', { name: /^Remove coupon/ })).toHaveCount(0);
  await coupon(page, 'HOTFIX10'); await expect(box).toContainText('Coupon HOTFIX10 has expired');
  await expect(page.getByRole('button', { name: /^Remove coupon/ })).toHaveCount(0);
  await coupon(page, 'GITHUB_STUDENT'); await expect(box).toContainText('Add $5.01 more to use GITHUB_STUDENT');
  await expect(page.locator('.drawer').getByRole('link', { name: 'Go to checkout' })).toBeVisible();
  const number = await order(page, { pickup: true });
  expect(db(`select coalesce(couponcode, '') from "ordering$pizzaorder" where ordernumber = ${number.slice(3)}`)).toBe('');
});
