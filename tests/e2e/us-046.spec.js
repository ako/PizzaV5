// US-046 Remove default ingredients (unlink)
const { test, expect, configure } = require('./lib');

test('ingredients can be unlinked and linked, signature ingredients cannot', async ({ page }) => {
  let c = await configure(page, 'inferno-payload');
  await expect(c.recipe(/spianata/i).locator('[title*="ignature ingredient"]')).toBeVisible();
  await expect(c.recipe(/spianata/i).getByRole('button')).toHaveCount(0);
  await expect(c.recipe(/crushed red pepper/i).getByRole('button')).toHaveText('unlink');
  const oil = c.recipe(/Calabrian chili oil/i);
  await oil.getByRole('button').click();
  await expect(oil).toHaveClass(/removed/);
  expect(await oil.locator('.nm').evaluate(e => getComputedStyle(e).textDecorationLine)).toBe('line-through');
  await expect(c.price).toHaveText('$18.49');
  await oil.getByRole('button').click();
  await expect(oil).not.toHaveClass(/removed/);
  c = await configure(page, 'sql-supreme');
  for (let i = 0; i < 6; i++) { await page.locator('.ing').nth(i).getByRole('button').click(); await expect(page.locator('.ing.removed')).toHaveCount(i + 1); }
  c = await configure(page, 'quad-core-formaggi');
  await expect(page.locator('.ing')).toHaveCount(4);
  await expect(page.locator('.ing').getByRole('button')).toHaveCount(1);
  await expect(c.recipe(/olive oil/i).getByRole('button')).toHaveCount(1);
});
