// US-105 Gateway timeout
const { test, expect, add, failPayment, orderRow, db } = require('./lib');

test('the gateway answers after ten seconds with a timeout', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page, { card: /0005/ });
  await expect(page.locator('.scr-07 .modal')).toContainText('Payment gateway timed out. Attempt 1 of 3 failed.');
  const seconds = +orderRow(number, 'extract(epoch from failedat - placedat)');
  expect(seconds).toBeGreaterThan(9.5); expect(seconds).toBeLessThan(12.5);
  expect(db(`select a.failurecode from "ordering$paymentattempt" a join "ordering$pizzaorder" o on o.id = a."ordering$paymentattempt_pizzaorder" where o.ordernumber = ${number.slice(3)}`)).toBe('GATEWAY_TIMEOUT');
});
