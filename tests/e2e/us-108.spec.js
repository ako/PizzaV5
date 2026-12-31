// US-108 Cancel the order before payment
const { test, expect, add, failPayment, orderLog, orderRow, toast } = require('./lib');

test('a failed order can be cancelled, the cart stays', async ({ page }) => {
  await add(page, 'pizzas', 'Inferno Payload');
  const number = await failPayment(page);
  await page.locator('.scr-07 .modal').first().getByRole('button', { name: 'Cancel order' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(`Cancel order ${number}?`);
  await dialog.getByRole('button', { name: 'Keep order' }).click();
  await expect(dialog).toHaveCount(0);
  await page.locator('.scr-07 .modal').first().getByRole('button', { name: 'Cancel order' }).click();
  await dialog.getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.locator('.drawer .cline')).toHaveCount(1);
  await expect(page.locator('.scr-07')).toHaveCount(0);
  await expect(toast(page, `Order ${number} cancelled. Nothing was charged.`)).toBeVisible();
  expect(orderRow(number, 'status, cancelledby, cancelreason, refundid is null')).toMatch(/^CANCELLED\|GUEST\|Cancelled by customer before payment\|/);
  expect(orderLog(number)).toContain('[ROLLBACK] Order rolled back by customer before payment.');
});
