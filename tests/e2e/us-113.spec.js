// US-113 Retry or cancel from the tracking page
const { test, expect, open, add, failPayment, status } = require('./lib');

test('the tracking page offers to retry and to cancel', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page), main = page.locator('main');
  await open(page, 'order/' + number);
  await expect(main).toContainText('PAYMENT_FAILED // Card declined by issuer. Retry the payment or cancel the order.');
  await expect(main.locator('[aria-current="step"]')).toHaveCount(0);
  await main.getByRole('button', { name: 'Retry payment' }).click();
  await expect(page.locator('.scr-07 .modal')).toContainText('ERROR 402 // PAYMENT_FAILED');
  await expect(page.locator('.scr-07').getByRole('radio')).toHaveCount(7);
  await page.locator('.scr-07').getByRole('button', { name: 'Close' }).click();
  await main.getByRole('button', { name: 'Cancel order' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
  await expect(main).toContainText('This order was rolled back.');
  await expect(page).toHaveURL(new RegExp('order/' + number));
  expect(status(number)).toBe('CANCELLED');
});
