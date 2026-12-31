// US-064 Remove a line (rm)
const { test, expect, exampleA, exampleB, openCart, amount, toast, open } = require('./lib');

test('rm takes a line out, the last one also takes the coupon', async ({ page }) => {
  await exampleA(page);
  await openCart(page);
  const { coupon } = require('./lib');
  await coupon(page, 'GITHUB_STUDENT');
  await page.getByRole('button', { name: 'Remove Binary BBQ from cart' }).click();
  await expect(page.locator('.cline')).toHaveCount(2);
  await expect(amount(page, 'Dependencies Subtotal')).toContainText('$31.50');
  await expect(toast(page, 'Binary BBQ')).toContainText(/removed/i);
  for (const left of [1, 0]) { await page.locator('.cline').first().getByRole('button', { name: /^Remove/ }).click(); await expect(page.locator('.cline')).toHaveCount(left); }
  await expect(page.locator('.drawer')).toContainText('MANIFEST.LOCK is empty');
  await exampleB(page);
  await openCart(page);
  await expect(page.locator('.coupon')).not.toContainText('GITHUB_STUDENT');
});
