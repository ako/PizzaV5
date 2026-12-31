// US-065 Clear the cart (rm -rf)
const { test, expect, exampleB, openCart } = require('./lib');

test('clearing asks first', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  const clear = page.locator('.drawer').getByRole('button', { name: 'Empty cart' });
  await expect(clear).toHaveText(/CLEAR \(rm -rf\)/);
  await clear.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('2 items');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.cline')).toHaveCount(2);
  await expect(page.locator('.coupon')).toContainText('GITHUB_STUDENT');
  await clear.click();
  await dialog.getByRole('button', { name: 'Empty cart' }).click();
  await expect(page.locator('.drawer')).toContainText('MANIFEST.LOCK is empty');
  await expect(page.locator('.app-header .count-bubble')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await exampleB(page); await openCart(page);
  await expect(page.locator('.coupon')).not.toContainText('GITHUB_STUDENT');
});
