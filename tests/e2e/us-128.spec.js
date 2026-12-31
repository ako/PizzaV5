// US-128 Order summary and receipt link
const { test, expect, exampleB, order, open, someone, ADDRESS } = require('./lib');

test('the summary of example B', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  const number = await order(page, { contact: someone() });
  await open(page, 'order/' + number);
  const main = page.locator('main');
  for (const text of ['ORDER CONFIGURATION', 'Subtotal', 'GITHUB_STUDENT', 'Delivery fee', 'SALES_TAX (8.625%)', 'DEPLOYMENT_COST', '$26.58', 'Visa •••• 4242', ADDRESS.zip]) await expect(main).toContainText(text);
  await expect(main.locator('.ord-line').first()).toContainText(/\d×/);
  await main.getByText('View receipt').click();
  await expect(page).toHaveURL(new RegExp('receipt/' + number));
});
