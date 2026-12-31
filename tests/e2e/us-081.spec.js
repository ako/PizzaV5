// US-081 Choose delivery or pickup
const { test, expect, open, exampleB, fill, amount, ADDRESS } = require('./lib');

test('pickup hides address and tip, and delivery brings them back', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  await open(page, 'checkout');
  const total = amount(page, 'EXEC_TOTAL').locator('#total');
  await expect(page.getByRole('radio', { name: /DELIVERY/ })).toHaveAttribute('aria-checked', 'true');
  await fill(page, ADDRESS);
  await expect(total).toHaveText('$26.58');
  await page.getByRole('radio', { name: /^20 ?%/ }).click();
  await expect(total).toHaveText('$27.49');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await expect(total).toHaveText('$19.85');
  await expect(page.locator('#f-line1')).toHaveCount(0);
  await expect(page.getByRole('radiogroup', { name: 'Courier tip' })).toHaveCount(0);
  await page.getByRole('radio', { name: /DELIVERY/ }).click();
  for (const [field, value] of Object.entries(ADDRESS)) await expect(page.locator('#f-' + field)).toHaveValue(value);
  await expect(page.getByRole('radio', { name: /^20 ?%/ })).toHaveAttribute('aria-checked', 'true');
  await expect(total).toHaveText('$27.49');
});
