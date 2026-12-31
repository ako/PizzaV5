// US-052 Price breakdown
const { test, expect, configure } = require('./lib');

test('every choice has its line in the breakdown', async ({ page }) => {
  let c = await configure(page, 'boolean-pepperoni');
  await c.size('Large').click(); await c.option('cheese_stuffed').click(); await c.option('buffalo').click(); await c.extra('cherry_tomatoes').click(); await c.extra('nduja').click(); await c.recipe(/oregano/i).getByRole('button').click();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  const rows = page.locator('.sum-row');
  await expect(rows).toHaveText([/Boolean Pepperoni Large 14".*\$20\.49/, /Cheese-Stuffed v2.*\+\$2\.50/, /San Marzano Tomato.*\$0\.00/, /Buffalo Mozzarella.*\+\$2\.00/, /Cherry tomatoes.*\+\$2\.50/, /'Nduja.*\+\$3\.50/, /[Oo]regano.*removed.*\$0\.00/, /Unit price.*\$30\.99/, /× 2.*\$61\.98/]);
  c = await configure(page, 'root-pizza');
  const crust = page.getByRole('radiogroup', { name: 'crust' }).getByRole('radio').nth(1);
  await crust.click();
  await expect(crust).toHaveAttribute('aria-checked', 'true');
  await expect(rows.filter({ hasText: await crust.locator('.o-title').innerText() })).toContainText('$0.00');
});
