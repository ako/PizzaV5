// US-087 Order summary and total
const { test, expect, open, exampleA, exampleB, addPizza, add, amount } = require('./lib');
const rows = page => page.locator('.co-right .sum-row, .co-right .sum-total');

test('example A', async ({ page }) => {
  await exampleA(page);
  await open(page, 'checkout');
  await expect(page.locator('.sum-line')).toHaveText([/1×.*Inferno Payload.*Large.*\$22\.50/, /1×.*Binary BBQ.*Large.*\$24\.00/, /2×.*Mate Compiler Tonic.*\$9\.00/]);
  await expect(rows(page)).toHaveText([/SUBTOTAL_PAYLOAD.*\$55\.50/, /PIPELINE_TRANSIT_FEE.*\$0\.00/, /SALES_TAX \(8\.625%\).*\$4\.79/, /COURIER_TIP \(15%\).*\$8\.33/, /EXEC_TOTAL.*\$68\.62/]);
});

test('example B', async ({ page }) => {
  await exampleB(page, 'GITHUB_STUDENT');
  await open(page, 'checkout');
  await expect(rows(page)).toHaveText([/SUBTOTAL_PAYLOAD.*\$21\.49/, /DISCOUNT \(GITHUB_STUDENT\).*−\$3\.22/, /PIPELINE_TRANSIT_FEE.*\$3\.99/, /SALES_TAX.*\$1\.58/, /COURIER_TIP.*\$2\.74/, /EXEC_TOTAL.*\$26\.58/]);
});

test('example D', async ({ page }) => {
  await addPizza(page, 'quad-core-formaggi', { size: 'Small' });
  await add(page, 'drinks', 'Cold Brew Commit');
  await open(page, 'checkout');
  await page.getByRole('radio', { name: /PICKUP/ }).click();
  await expect(rows(page)).toHaveText([/SUBTOTAL_PAYLOAD.*\$18\.74/, /SALES_TAX.*\$1\.62/, /EXEC_TOTAL.*\$20\.36/]);
});
