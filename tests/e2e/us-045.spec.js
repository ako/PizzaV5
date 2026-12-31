// US-045 Add extra toppings (inject dependencies)
const { test, expect, configure } = require('./lib');

test('25 extras at the price of the chosen size', async ({ page }) => {
  let c = await configure(page, 'inferno-payload');
  await expect(page.locator('.xopt')).toHaveCount(25);
  await expect(page.locator('main')).toContainText('0 / 5 dependencies');
  await expect(c.extra('cherry_tomatoes')).toContainText('$2.00');
  await expect(c.extra('nduja')).toContainText('$3.00');
  await expect(c.extra('cherry_tomatoes').locator('.vt')).not.toBeEmpty();
  await c.size('Large').click(); await expect(c.price).toHaveText('$22.50');
  await c.extra('cherry_tomatoes').click(); await expect(c.price).toHaveText('$25.00');
  await expect(page.locator('main')).toContainText('1 / 5 dependencies');
  await c.extra('cherry_tomatoes').click(); await expect(c.price).toHaveText('$22.50');
  c = await configure(page, 'boolean-pepperoni');
  await c.extra('spicy_pepperoni').click(); await expect(c.price).toHaveText('$19.99');
  await c.extra('spicy_pepperoni').click(); await expect(c.price).toHaveText('$16.99');
  await c.size('Large').click(); await expect(c.price).toHaveText('$20.49');
  await c.option('cheese_stuffed').click(); await expect(c.price).toHaveText('$22.99');
  await c.option('buffalo_mozzarella').click(); await expect(c.price).toHaveText('$24.99');
  await c.extra('cherry_tomatoes').click(); await expect(c.price).toHaveText('$27.49');
  await c.extra('nduja').click(); await expect(c.price).toHaveText('$30.99');
  await c.recipe(/oregano/i).getByRole('button').click(); await expect(c.recipe(/oregano/i)).toHaveClass(/removed/);
  await expect(c.price).toHaveText('$30.99');
});

test('no more than five extras, three on the calzone', async ({ page }) => {
  for (const [key, max] of [['root-pizza', 5], ['calzone-container', 3]]) {
    await configure(page, key);
    const free = page.locator('.xopt:not(.on):not(.dis)');
    await expect(page.locator('main')).toContainText(`0 / ${max} dependencies`);
    for (let i = 0; i < max; i++) { await free.first().click(); await expect(page.locator('.xopt.on')).toHaveCount(i + 1); }
    await expect(free).toHaveCount(0);
    await expect(page.locator('main')).toContainText(`Maximum of ${max} extra toppings reached`);
    await expect(page.locator('.xopt[disabled]')).toHaveCount(25 - max);
    await page.locator('.xopt.on').first().click();
    await expect(page.locator('.xopt[disabled]')).toHaveCount(1); // the jalapeños are sold out
  }
});
