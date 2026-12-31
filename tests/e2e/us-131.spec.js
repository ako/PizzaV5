// US-131 Cancelled order display
const { test, expect, track, lookup } = require('./lib');

test('cancelled by the guest', async ({ page }) => {
  await track(page);
  const main = page.locator('main');
  await main.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
  for (const text of ['ROLLED_BACK', 'This order was rolled back.', 'You cancelled it.', 'issued to Visa •••• 4242 (simulated).']) await expect(main).toContainText(text);
  await expect(main.locator('.pipe-step').first()).toHaveClass(/failed/);
  await expect(main.locator('.pipe-step.done')).toHaveCount(0);
  await expect(main.getByRole('button', { name: /Rollback|Cancel|Retry/ })).toHaveCount(0);
});

test('cancelled by the store', async ({ page }) => {
  await lookup(page, 1025);
  await expect(page.locator('main')).toContainText('The store cancelled it. Reason: Customer called the store: wrong delivery address, will order again');
});
