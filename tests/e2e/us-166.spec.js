// US-166 Order detail and receipt (git show <hash>)
const { test, expect, lookup, open, orderRow, db } = require('./lib');

test('the receipt of a delivered order', async ({ page }) => {
  await lookup(page, 1014);
  const main = page.locator('main');
  await main.getByText('View receipt').click();
  await expect(page).toHaveURL(/receipt\/MX-1014/);
  const [hash, transaction, line1, total] = orderRow(1014, 'commithash, transactionid, line1, total').split('|');
  for (const text of [hash.replace('#', ''), 'MX-1014', 'DELIVERED', transaction, line1, 'Subtotal', 'Delivery fee', 'SALES_TAX (8.625%)', `$${(total / 100).toFixed(2)}`, 'QUEUED', 'BAKING', 'Allergens']) await expect(main).toContainText(text, { ignoreCase: true });
  await expect(main).toContainText(/default/i);
  await expect(main).toContainText(/\d{4}-\d\d-\d\d \d\d:\d\d/);
  await expect(main.locator('.paid-at')).toContainText(/\d\d:\d\d/);
  await expect(main.getByRole('button', { name: /order again|re-?order/i })).toHaveCount(0);
});

test('the receipt of a refunded order, and none for strangers', async ({ page }) => {
  await open(page, 'receipt/MX-1023');
  await expect(page.getByText('CRUST_NOT_FOUND', { exact: true })).toBeVisible();
  await lookup(page, 1023);
  await page.locator('main').getByText('View receipt').click();
  const main = page.locator('main');
  await expect(main).toContainText('This order was rolled back.');
  await expect(main).toContainText(orderRow(1023, 'refundid'));
  await expect(main).toContainText(/Refund/);
});
