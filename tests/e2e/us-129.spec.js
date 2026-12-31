// US-129 Roll back (cancel) a queued order
const { test, expect, track, forward, orderRow, orderLog, status } = require('./lib');

test('a queued order can be rolled back after a confirmation', async ({ page }) => {
  const number = await track(page), main = page.locator('main'), dialog = page.getByRole('alertdialog'), total = '$' + (orderRow(number, 'total') / 100).toFixed(2);
  await main.getByRole('button', { name: 'Cancel order' }).click();
  await expect(dialog).toContainText(number);
  await expect(dialog).toContainText(`${total} will be refunded to Visa •••• 4242 (simulated).`);
  await dialog.getByRole('button', { name: 'Keep order' }).click();
  await expect(dialog).toHaveCount(0);
  expect(status(number)).toBe('QUEUED');
  await main.getByRole('button', { name: 'Cancel order' }).click();
  await dialog.getByRole('button', { name: 'Cancel order' }).click();
  await expect(main).toContainText('This order was rolled back.');
  expect(orderRow(number, 'status, cancelledby, cancelreason')).toBe('CANCELLED|GUEST|Cancelled by customer');
  expect(orderLog(number)).toContain('[ROLLBACK] Order rolled back by customer. Refund issued.');
});

test('too late when the oven was faster', async ({ page }) => {
  const number = await track(page);
  await page.locator('main').getByRole('button', { name: 'Cancel order' }).click();
  await forward(number, 'BAKING');
  const confirm = page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' });
  await confirm.click();
  await expect(page.locator('body')).toContainText('ROLLBACK REJECTED — your order is already in the oven.');
  expect(status(number)).toBe('BAKING');
});
