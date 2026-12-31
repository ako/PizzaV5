// US-107 Third failure rolls the order back
const { test, expect, add, failPayment, orderLog, orderRow, order, someone, cartButton } = require('./lib');

test('after three failures the order is rolled back and the cart is still there', async ({ page }) => {
  test.setTimeout(80_000);
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page), sheet = page.locator('.scr-07 .modal'), retry = page.getByRole('button', { name: /^Retry payment/ });
  await retry.click();
  await expect(sheet).toContainText('Attempt 2 of 3 failed', { timeout: 15_000 });
  await sheet.getByRole('radio', { name: /9995/ }).click();
  await retry.click();
  await expect(sheet).toContainText('This order was rolled back.', { timeout: 15_000 });
  await expect(sheet).not.toContainText(/refund/i);
  await expect(retry).toHaveCount(0);
  expect(orderRow(number, 'status, cancelledby, cancelreason')).toBe('CANCELLED|SYSTEM|Payment failed 3 times');
  expect(orderLog(number)).toContain('[ROLLBACK] Order rolled back: payment failed 3 times.');
  await sheet.getByText('Back to manifest').click();
  await expect(page.locator('.drawer .cline')).toHaveCount(1);
  const next = await order(page, { contact: someone(), card: /4242/ });
  expect(+next.slice(3)).toBeGreaterThan(+number.slice(3));
});
