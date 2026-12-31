// A guest on a phone orders for pickup, repairs a declined card and collects the order.
const { test, expect, open, addPizza, fill, execute, forward, someone, sideways, PHONE } = require('./lib');

test('a pickup with a declined card', async ({ page }) => {
  test.setTimeout(100_000);
  await page.setViewportSize(PHONE);
  await addPizza(page, 'inferno-payload');
  await open(page, 'checkout');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await fill(page, someone());
  await page.getByRole('radio', { name: /0002/ }).click();
  await execute(page).first().click();
  const retry = page.getByRole('button', { name: /^Retry payment/ });
  await expect(retry).toBeVisible({ timeout: 20_000 });
  await page.locator('.scr-07').getByRole('radio', { name: /Google Pay/ }).click();
  await retry.click();
  await page.waitForURL(/confirmation/, { timeout: 20_000 });
  expect(await sideways(page)).toBeFalsy();
  const number = 'MX-' + page.url().match(/(\d+)$/)[1];
  await page.getByRole('link', { name: 'Track this order' }).click();
  await forward(number, 'READY_FOR_PICKUP');
  await expect(page.locator('main')).toContainText('Ready at the counter: 2140 Folsom Street', { timeout: 6_000 });
  await forward(number, 'PICKED_UP');
  await expect(page.locator('main')).toContainText('Picked up at', { timeout: 6_000 });
});
