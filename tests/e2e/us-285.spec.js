// US-285 Conflicting change by someone else
const { test, expect, open, add, track, failPayment, orderRow, status, db, toast } = require('./lib');

test('one retry when two tabs press it', async ({ page, context }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page), other = await context.newPage();
  for (const tab of [page, other]) { await open(tab, 'order/' + number); await tab.locator('main').getByRole('button', { name: 'Retry payment' }).click(); }
  for (const tab of [page, other]) await tab.locator('.scr-07').getByRole('radio', { name: /0005/ }).click();
  await page.locator('.scr-07').getByRole('button', { name: /^Retry payment/ }).click();
  await expect.poll(() => status(number)).toBe('PAYMENT_PENDING');
  await other.locator('.scr-07').getByRole('button', { name: /^Retry payment/ }).click();
  await expect(toast(other, /already being processed/)).toBeVisible();
  expect(db(`select count(*) from "ordering$paymentattempt" a join "ordering$pizzaorder" o on o.id = a."ordering$paymentattempt_pizzaorder" where o.ordernumber = ${number.slice(3)}`)).toBe('2');
});

test('one refund when two tabs confirm the rollback', async ({ page, context }) => {
  const number = await track(page), other = await context.newPage();
  await open(other, 'order/' + number);
  const confirm = tab => tab.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' });
  for (const tab of [page, other]) { await tab.locator('main').getByRole('button', { name: 'Cancel order' }).click(); await expect(confirm(tab)).toBeVisible(); }
  await Promise.all([page, other].map(tab => confirm(tab).click()));
  const texts = [];
  for (const tab of [page, other]) { await expect(tab.locator('.toast').first()).toBeVisible(); texts.push(await tab.locator('.toasts').innerText()); }
  expect(texts.filter(t => /already ROLLED_BACK/.test(t))).toHaveLength(1);
  expect(db(`select count(*) from "ordering$logline" l join "ordering$pizzaorder" o on o.id = l."ordering$logline_pizzaorder" where o.ordernumber = ${number.slice(3)} and l.tag = 'ROLLBACK'`)).toBe('1');
  expect(orderRow(number, 'status, paymentstatus')).toBe('CANCELLED|REFUNDED');
});
