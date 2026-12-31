// US-044 Choose sauce and cheese (base_layer, cheese_driver)
const { test, expect, configure } = require('./lib');

test('sauces and cheeses with their surcharge', async ({ page }) => {
  let c = await configure(page, 'root-pizza');
  await expect(page.getByRole('radiogroup', { name: 'sauce' }).getByRole('radio')).toHaveCount(6);
  await expect(page.getByRole('radiogroup', { name: 'cheese' }).getByRole('radio')).toHaveCount(4);
  await expect(c.option('san_marzano')).toContainText('default');
  await expect(c.option('fior_di_latte')).toContainText('default');
  await c.option('truffle_cream').click(); await expect(c.price).toHaveText('$16.99');
  await c.option('buffalo_mozzarella').click(); await expect(c.price).toHaveText('$18.99');
  await c.option('san_marzano').click();
  await c.option('vegan_cashew').click(); await expect(c.price).toHaveText('$16.49');
  await c.option('no_cheese').click(); await expect(c.price).toHaveText('$14.99');
  await expect(page.getByRole('radiogroup', { name: 'cheese' }).locator('[aria-checked="true"]')).toHaveCount(1);
  c = await configure(page, 'truffle-kernel');
  await expect(c.price).toHaveText('$20.49');
  await expect(c.option('truffle_cream')).toContainText('default');
  await c.option('san_marzano').click();
  await expect(c.option('san_marzano')).toHaveAttribute('aria-checked', 'true');
  await expect(c.price).toHaveText('$20.49');
  c = await configure(page, 'inferno-payload');
  await c.option('fior_di_latte').click();
  await expect(c.option('fior_di_latte')).toHaveAttribute('aria-checked', 'true');
  await expect(c.price).toHaveText('$18.49');
});
