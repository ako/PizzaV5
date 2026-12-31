// US-281 Page not found (404)
const { test, expect, open } = require('./lib');

test('unknown addresses, products and orders end at the same page', async ({ page }) => {
  for (const path of ['account', 'staff/kitchen', 'order/MX-1014', 'order/MX-999999', 'receipt/MX-1014', 'menu/nothing', 'configure/PZ-99', 'product/archived']) {
    await open(page, path);
    await expect(page.getByText('CRUST_NOT_FOUND', { exact: true }), path).toBeVisible();
  }
  const body = page.locator('body');
  for (const text of ['ERROR 404', 'DEMO MODE //', "'crust' is not defined in scope"]) await expect(body).toContainText(text);
  await expect(page.locator('.err-logo img')).toHaveJSProperty('complete', true);
  await page.locator('.err-actions').getByText('RETURN_TO_MAIN').click();
  await expect(page).toHaveURL(/home/);
});

test('the page works without its illustration', async ({ page }) => {
  await page.route('**/error-crust-not-found.png', r => r.abort());
  await open(page, 'account');
  await expect(page.getByText('CRUST_NOT_FOUND', { exact: true })).toBeVisible();
  await expect(page.locator('.err-actions').getByText('RETURN_TO_MAIN')).toBeVisible();
});
