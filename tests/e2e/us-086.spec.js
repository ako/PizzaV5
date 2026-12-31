// US-086 Courier tip
const { test, expect, open, exampleA, exampleB, amount } = require('./lib');
const tips = page => page.getByRole('radiogroup', { name: 'Courier tip' }).getByRole('radio');

test('example A with each tip', async ({ page }) => {
  await exampleA(page);
  await open(page, 'checkout');
  await expect(tips(page)).toHaveText([/^0 ?%.*\$0\.00/, /10 ?%.*\$5\.55/, /15 ?%.*\$8\.33/, /20 ?%.*\$11\.10/]);
  await expect(tips(page).nth(2)).toHaveAttribute('aria-checked', 'true');
  for (const [i, total] of ['$60.29', '$65.84', '$68.62', '$71.39'].entries()) { await tips(page).nth(i).click(); await expect(page.locator('#total')).toHaveText(total); }
});

test('the tip is taken from the discounted subtotal, and there is none for pickup', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  await open(page, 'checkout');
  await expect(tips(page).nth(2)).toContainText('$2.74');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await expect(tips(page)).toHaveCount(0);
  await expect(amount(page, 'COURIER_TIP')).toHaveCount(0);
});
