// US-088 Delivery fee
const { test, expect, open, exampleB, addPizza, openCart, coupon, amount } = require('./lib');

test('the fee and the ways to get rid of it', async ({ page }) => {
  await exampleB(page);
  await open(page, 'checkout');
  const fee = amount(page, 'PIPELINE_TRANSIT_FEE');
  await expect(fee).toContainText('$3.99');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await expect(fee).toHaveCount(0);
  await openCart(page); await coupon(page, 'FREE_DISPATCH');
  await open(page, 'checkout');
  await page.getByRole('radio', { name: /DELIVERY/ }).click();
  await expect(fee).toContainText('$0.00'); await expect(fee).toContainText('FREE_DISPATCH');
});

test('the threshold is measured before the discount', async ({ page }) => {
  await addPizza(page, 'binary-bbq', { size: 'Large' });
  await addPizza(page, 'inferno-payload');
  await openCart(page); await coupon(page, 'GITHUB_STUDENT');
  await open(page, 'checkout');
  await expect(amount(page, 'SUBTOTAL_PAYLOAD')).toContainText('$42.49');
  await expect(amount(page, 'DISCOUNT')).toContainText('−$6.37');
  await expect(amount(page, 'PIPELINE_TRANSIT_FEE')).toContainText('$0.00');
  await expect(amount(page, 'PIPELINE_TRANSIT_FEE')).toContainText('free from $40.00');
});
