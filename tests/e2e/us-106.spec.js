// US-106 Retry payment with another method
const { test, expect, add, failPayment, orderLog, orderRow, history } = require('./lib');

test('Apple Pay repairs a declined card', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page), before = orderRow(number, 'commithash, total');
  await page.locator('.scr-07').getByRole('radio', { name: /Apple Pay/ }).click();
  await page.getByRole('button', { name: /^Retry payment/ }).click();
  await page.waitForURL(new RegExp('confirmation/' + number.replace('MX-', '(MX-)?')), { timeout: 20_000 });
  expect(orderRow(number, 'commithash, total')).toBe(before);
  expect(orderLog(number)).toContain('[PAYMENT] Retrying payment (attempt 2 of 3)…');
  expect(history(number).slice(0, 3)).toEqual(['PAYMENT_PENDING -> PAYMENT_FAILED', 'PAYMENT_FAILED -> PAYMENT_PENDING', 'PAYMENT_PENDING -> QUEUED']);
  expect(orderRow(number, 'paymentlabel')).toBe('Apple Pay');
});
