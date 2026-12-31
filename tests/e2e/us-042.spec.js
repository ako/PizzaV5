// US-042 Choose the size (scale_factor)
const { test, expect, configure } = require('./lib');

test('the size sets the price, also of the extras', async ({ page }) => {
  const c = await configure(page, 'root-pizza');
  await expect(c.size('.')).toHaveText([/Small.*10".*6 slices.*\$11\.99/si, /Medium.*12".*8 slices.*\$14\.99/si, /Large.*14".*8 slices.*\$17\.99/si]);
  await c.extra('extra_cheese').click(); await expect(c.price).toHaveText('$16.99');
  await c.size('Large').click(); await expect(c.price).toHaveText('$20.49');
  await c.size('Small').click(); await expect(c.price).toHaveText('$13.49');
});

test('a crust that does not come in the new size goes back to the default, with a notice', async ({ page }) => {
  const c = await configure(page, 'root-pizza');
  await c.option('cheese_stuffed').click(); await expect(c.price).toHaveText('$17.49');
  await c.size('Small').click(); await expect(c.price).toHaveText('$11.99');
  await expect(c.option('neapolitan_core')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.notice.warn')).toContainText(/Cheese-Stuffed v2.*Medium and Large/);
  await c.option('gluten_free_fork').click(); await expect(c.price).toHaveText('$14.99');
  await c.size('Large').click(); await expect(c.price).toHaveText('$17.99');
  await expect(page.locator('.notice.warn')).toContainText('Gluten-Free Fork');
});

test('the calzone has one size', async ({ page }) => {
  const c = await configure(page, 'calzone-container');
  await expect(c.size('.')).toHaveText([/Medium.*12".*1 piece.*\$16\.49/si]);
  await c.size('Medium').click();
  await expect(c.size('Medium')).toHaveAttribute('aria-checked', 'true');
  await expect(c.price).toHaveText('$16.49');
});
