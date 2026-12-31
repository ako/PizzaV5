// US-050 Edit a cart line in the configurator
const { test, expect, open, openCart, configure, quickAdd } = require('./lib');

test('a line opens with its choices, and the commit replaces it', async ({ page }) => {
  let c = await configure(page, 'inferno-payload');
  await c.size('Large').click(); await c.option('sourdough').click(); await c.extra('cherry_tomatoes').click(); await c.recipe(/crushed/i).getByRole('button').click();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(c.total).toHaveText('$53.00');
  await c.commit.click();
  await expect(page).toHaveURL(/menu/);
  await openCart(page);
  await page.locator('.cline').getByRole('link', { name: /^Edit/ }).click();
  await expect(page).toHaveURL(/cart\/\d+/);
  await expect(page.locator('[role="radio"][aria-checked="true"]')).toHaveText([/Large/i, /sourdough/, /san_marzano/, /buffalo/]);
  await expect(c.extra('cherry_tomatoes')).toHaveClass(/on/);
  await expect(c.recipe(/crushed/i)).toHaveClass(/removed/);
  await expect(page.locator('.ctabar .val')).toHaveText('2');
  await expect(c.commit).toContainText('Commit to manifest');
  // leaving without a commit changes nothing
  await c.option('neapolitan').click(); await expect(c.total).toHaveText('$50.00');
  await page.getByText('← back to').click();
  await expect(page).toHaveURL(/menu/);
  await openCart(page);
  await expect(page.locator('.cline .price')).toHaveText('$53.00');
  await page.locator('.cline').getByRole('link', { name: /^Edit/ }).click();
  await c.size('Small').click();
  await expect(c.total).not.toHaveText('$53.00');
  const total = await c.total.innerText();
  await c.commit.click();
  await expect(page.locator('.cline')).toHaveCount(1).catch(async () => { await openCart(page); await expect(page.locator('.cline')).toHaveCount(1); });
  await expect(page.locator('.cline')).toContainText('Small 10"');
  await expect(page.locator('.cline .price')).toHaveText(total);
});

test('a line that becomes equal to another one is merged with it', async ({ page }) => {
  const c = await configure(page, 'root-pizza');
  await c.size('Large').click(); await expect(c.price).toHaveText('$17.99'); await c.commit.click();
  await expect(page).toHaveURL(/menu/);
  await quickAdd(page, 'The Root Pizza').click();
  await expect(page.locator('.app-header .count-bubble')).toHaveText('2');
  await openCart(page);
  await expect(page.locator('.cline')).toHaveCount(2);
  await page.locator('.cline').first().getByRole('link', { name: /^Edit/ }).click();
  await c.size('Medium').click(); await expect(c.price).toHaveText('$14.99');
  await c.commit.click();
  await expect(page).not.toHaveURL(/cart\/\d+/);
  if (!await page.locator('.drawer').isVisible()) await openCart(page);
  await expect(page.locator('.cline')).toHaveCount(1);
  await expect(page.locator('.cline .val')).toHaveText('2');
});
