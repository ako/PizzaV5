// US-048 Live manifest.json preview
const { test, expect, configure, PHONE } = require('./lib');

test('the preview shows the configuration as JSON', async ({ page }) => {
  const c = await configure(page, 'inferno-payload');
  expect(Object.keys(await c.manifest())).toEqual(['module', 'version', 'size', 'core_kernel', 'base_layer', 'cheese_driver', 'dependencies', 'unlinked', 'instances', 'unit_price', 'allergens', 'vegetarian', 'vegan']);
  await c.size('Large').click(); await c.extra('cherry_tomatoes').click();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(c.total).toHaveText('$50.00');
  expect(await c.manifest()).toMatchObject({ module: 'inferno-payload', size: 'LARGE', dependencies: ['cherry_tomatoes'], instances: 2, unit_price: 25 });
  await expect(page.locator('.manifest pre')).toContainText('25.00');
  for (const name of ['nduja', 'cherry_tomatoes']) {
    await c.extra(name).click();
    await expect.poll(async () => '$' + (await c.manifest()).unit_price.toFixed(2)).toBe(name === 'nduja' ? '$28.50' : '$26.00');
    await expect(c.price).toHaveText(name === 'nduja' ? '$28.50' : '$26.00');
  }
});

test('on a phone the preview is closed until it is asked for', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await configure(page, 'root-pizza');
  await expect(page.locator('.manifest pre')).toBeHidden();
  await page.getByRole('button', { name: 'preview' }).click();
  await expect(page.locator('.manifest pre')).toBeVisible();
  await page.getByRole('button', { name: 'preview' }).click();
  await expect(page.locator('.manifest pre')).toBeHidden();
});
