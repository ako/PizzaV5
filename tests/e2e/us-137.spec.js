// US-137 Completed order view
const { test, expect, lookup, db } = require('./lib');

test('a delivered order is finished', async ({ page }) => {
  await lookup(page, 1014);
  const main = page.locator('main');
  await expect(main).toContainText(/DEPLOYED \/\/ Delivered at \d\d:\d\d/);
  await expect(main.locator('.pipe-step.done')).toHaveCount(5);
  await expect(main.locator('.log-line').last()).toContainText('Delivered. Enjoy your build!');
  await expect(main.getByText('View receipt')).toBeVisible();
  await expect(main.getByRole('button', { name: /rollback|cancel|retry|order again|re-?order/i })).toHaveCount(0);
});

test('a collected order is finished', async ({ page }) => {
  const number = db(`select min(ordernumber) from "ordering$pizzaorder" where status = 'PICKED_UP' and contactemail = 'jordan.lee@example.com'`);
  await lookup(page, number);
  await expect(page.locator('main')).toContainText(/PULLED \/\/ Picked up at \d\d:\d\d/);
});
