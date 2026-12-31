// US-104 Declined card or insufficient funds
const { test, expect, open, add, failPayment, orderLog, status, cartButton } = require('./lib');

for (const [card, text] of [[/0002/, 'Card declined by issuer'], [/9995/, 'Insufficient funds']])
  test(`${text} can be repaired`, async ({ page }) => {
    await add(page, 'pizzas', 'Inferno Payload');
    const number = await failPayment(page, { card });
    const sheet = page.locator('.scr-07 .modal');
    await expect(sheet).toContainText('ERROR 402 // PAYMENT_FAILED');
    await expect(sheet).toContainText(`${text}. Attempt 1 of 3 failed. Choose a payment method and retry, or cancel the order. Your manifest is unchanged.`);
    await expect(sheet.getByRole('radio')).toHaveCount(7);
    await expect(sheet.getByRole('button', { name: 'Cancel order' })).toBeVisible();
    expect(orderLog(number)).toContain(`[PAYMENT] ERROR 402: ${text}. Attempt 1 of 3.`);
    await sheet.getByRole('button', { name: 'Close' }).click();
    await expect(sheet).toHaveCount(0);
    expect(status(number)).toBe('PAYMENT_FAILED');
    await expect(cartButton(page).locator('.count-bubble')).toHaveText('1');
    await open(page, 'order/' + number);
    await expect(page.locator('main')).toContainText(`PAYMENT_FAILED // ${text}`);
  });
