// US-024 Live build status of my active order on the home page
const { test, expect, open, add, order, forward, settled } = require('./lib');

test('the panel follows the open order of this session to the end', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, 'home');
  const panel = page.locator('.home-order');
  await expect(panel).toHaveCount(0);
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await order(page);
  await forward(number, 'BAKING');
  await open(page, 'home');
  await expect(panel).toContainText(number);
  await expect(panel.locator('.mini-stages [aria-current="step"]')).toHaveAttribute('data-stage', '2');
  await expect(panel).toContainText(/Est\. completion: ~\d\d:\d\d/);
  await expect(panel.locator('.home-log > *')).toHaveCount(3);
  await expect(panel).toContainText('MONITOR PIPELINE →');
  await forward(number, 'QA_CHECK');
  await expect(panel.locator('.mini-stages [aria-current="step"]')).toHaveAttribute('data-stage', '3', { timeout: 10_000 });
  await forward(number, 'DELIVERED');
  await expect(panel).toContainText('DEPLOYED', { timeout: 10_000 });
  await panel.getByText('MONITOR PIPELINE').click();
  await expect(page).toHaveURL(new RegExp('order/' + number));
  const { db } = require('./lib');
  db(`update "ordering$pizzaorder" set completedat = completedat - interval '61 seconds' where ordernumber = ${number.slice(3)}`);
  await open(page, 'home');
  await expect(panel).toHaveCount(0);
});

test('a failed payment is shown with a way to retry', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  await order(page, { card: /0002/, stay: true });
  await page.getByRole('button', { name: /^Retry payment/ }).waitFor({ timeout: 20_000 });
  await open(page, 'home');
  const panel = page.locator('.home-order');
  await expect(panel).toContainText('PAYMENT_FAILED');
  await panel.click();
  await expect(page).toHaveURL(/order\/MX-\d+/);
  await expect(page.getByRole('button', { name: /Retry payment/ }).first()).toBeVisible();
});
