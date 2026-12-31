// US-053 Phone layout with sticky price bar
const { test, expect, configure, PHONE } = require('./lib');
test.use({ viewport: PHONE });

test('the groups are stacked and the price stays in view', async ({ page }) => {
  const c = await configure(page, 'root-pizza');
  const tops = await page.evaluate(() => ['scale_factor', 'core_kernel', 'base_layer', 'cheese_driver', 'default_recipe', 'dependencies'].map(k => [...document.querySelectorAll('.section-label')].find(e => e.textContent.includes(k)).getBoundingClientRect().top));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  const bar = page.locator('.ctabar');
  await expect(bar).toBeInViewport();
  await expect(bar.getByRole('button', { name: 'Add to cart' })).toBeInViewport();
  await c.size('Large').click(); await expect(c.total).toHaveText('$17.99');
  await expect(bar).toBeInViewport();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.locator('.xopt').last().scrollIntoViewIfNeeded();
  await page.locator('.xopt').last().click();
  await expect(page.locator('.xopt').last()).toHaveClass(/on/);
});
