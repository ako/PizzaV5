// US-089 Minimum delivery order
const { test, expect, open, add, order, exampleB, execute, amount, db } = require('./lib');

test('below the minimum only pickup is possible', async ({ page }) => {
  await add(page, 'pizzas', 'The Root Pizza');
  await open(page, 'checkout');
  await expect(page.locator('main')).toContainText(/\$15\.00/);
  await expect(page.locator('main')).toContainText('$0.01 more');
  await expect(execute(page)).toBeDisabled();
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await expect(page.locator('#total')).toHaveText('$16.28');
  await expect(amount(page, 'SALES_TAX')).toContainText('$1.29');
  const number = await order(page, { pickup: true });
  expect(db(`select total from "ordering$pizzaorder" where ordernumber = ${number.slice(3)}`)).toBe('1628');
});

test('the minimum is measured before the discount', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  await open(page, 'checkout');
  await expect(execute(page)).toBeEnabled();
});
