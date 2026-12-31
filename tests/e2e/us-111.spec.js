// US-111 Simulated refund on cancellation
const { test, expect, exampleB, order, open, orderRow, someone, db } = require('./lib');

test('a cancelled order is refunded in full', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  const number = await order(page, { contact: someone() });
  await open(page, 'order/' + number);
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.locator('main')).toContainText('Refund of $26.58 issued to Visa •••• 4242 (simulated).');
  expect(orderRow(number, `status, paymentstatus, refundid ~ '^rfd_sim_[0-9a-f]{12}$', refundedat is not null`)).toBe('CANCELLED|REFUNDED|t|t');
  expect(db(`select a.status, a.amount from "ordering$paymentattempt" a join "ordering$pizzaorder" o on o.id = a."ordering$paymentattempt_pizzaorder" where o.ordernumber = ${number.slice(3)}`)).toBe('REFUNDED|2658');
  await page.getByText('View receipt').click();
  await expect(page.locator('main')).toContainText(orderRow(number, 'refundid'));
});
