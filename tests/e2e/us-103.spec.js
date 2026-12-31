// US-103 Successful payment
const { test, expect, exampleB, order, orderLog, orderRow, history, someone, cartButton, db } = require('./lib');

for (const [name, card] of [['Mastercard', /4444/], ['Google Pay', /Google Pay/]])
  test(`an order paid with ${name} is queued and empties the cart`, async ({ page }) => {
    await exampleB(page, 'GITHUB_STUDENT');
    const number = await order(page, { card, contact: someone() });
    expect(orderRow(number, `paymentstatus, couponcode, paidat is not null and queuedat is not null, transactionid ~ '^txn_sim_[0-9a-f]{12}$'`)).toBe('PAID|GITHUB_STUDENT|t|t');
    expect(history(number).slice(0, 1)).toEqual(['PAYMENT_PENDING -> QUEUED']);
    const log = orderLog(number).join('\n');
    expect(log).toMatch(/\[PAYMENT\] Payment confirmed\. TxID txn_sim_[0-9a-f]{12}/);
    expect(log).toMatch(/\[KITCHEN\] Order queued at position \d+/);
    await expect(cartButton(page).locator('.count-bubble')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/menu\/pizzas/);
  });
