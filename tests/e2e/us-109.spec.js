// US-109 Abandoned failed payment expires
const { test, expect, open, add, failPayment, orderLog, orderRow, status, db } = require('./lib');

test('an unpaid order is rolled back after ten minutes', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page);
  expect(+orderRow(number, 'round(extract(epoch from nextstepat - failedat))')).toBe(600);
  await open(page, 'order/' + number);
  db(`update "ordering$pizzaorder" set nextstepat = now() at time zone 'utc' where ordernumber = ${number.slice(3)}`); // ten minutes go by
  await expect(page.locator('main')).toContainText('Payment was not completed.', { timeout: 12_000 });
  await expect(page.locator('main')).toContainText('This order was rolled back.');
  expect(orderRow(number, 'status, cancelledby, cancelreason')).toBe('CANCELLED|SYSTEM|Payment not completed in time');
  expect(orderLog(number)).toContain('[ROLLBACK] Payment window expired. Order rolled back.');
});
