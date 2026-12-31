// US-049 Set quantity and add to cart (Build & Deploy)
const { test, expect, open, openCart, configure, toast } = require('./lib');
const large = async (page, times = 0) => {
  const c = await configure(page, 'inferno-payload');
  await c.size('Large').click(); await expect(c.price).toHaveText('$22.50');
  for (let i = 0; i < times; i++) await page.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(page.locator('.ctabar .val')).toHaveText(String(times + 1));
  return c;
};
const back = page => expect(page).toHaveURL(/menu\/pizzas|home/);

test('Build & Deploy adds the pizza and goes back to where the visitor came from', async ({ page }) => {
  await open(page, 'home');
  await page.locator('.carousel').getByRole('link', { name: 'Configure Inferno Payload' }).click();
  await page.getByRole('radio', { name: /Large/i }).click();
  await page.locator('.xopt').filter({ hasText: 'cherry_tomatoes' }).click();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(page.locator('.ctabar .t-price-lg')).toHaveText('$50.00');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page).toHaveURL(/(home|\/)$/);
  await expect(toast(page, 'Inferno Payload')).toBeVisible();
  await openCart(page);
  await expect(page.locator('.cline')).toHaveCount(1);
  await expect(page.locator('.cline')).toContainText('Large 14"');
  await expect(page.locator('.cline .price')).toHaveText('$50.00');
});

test('equal pizzas become one line of at most ten, different pizzas stay apart', async ({ page }) => {
  let c = await large(page); await c.commit.click(); await back(page);
  c = await large(page, 1); await c.commit.click(); await back(page);
  await expect(page.locator('.app-header .count-bubble')).toHaveText('3');
  c = await large(page); await c.recipe(/crushed red pepper/i).getByRole('button').click(); await expect(c.recipe(/crushed red pepper/i)).toHaveClass(/removed/);
  await c.commit.click(); await back(page);
  c = await large(page, 9);
  await expect(page.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  await c.commit.click(); await back(page);
  await expect(toast(page, 'maximum per line is 10')).toBeVisible();
  await openCart(page);
  await expect(page.locator('.cline .val')).toHaveText(['10', '1']);
});

test('the quantity cannot go below one', async ({ page }) => {
  await configure(page, 'root-pizza');
  await expect(page.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
});
