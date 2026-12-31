// US-047 Live allergens and diet flags
const { test, expect, configure } = require('./lib');

test('allergens and flags follow the configuration', async ({ page }) => {
  let c = await configure(page, 'low-mem-garden');
  const box = page.locator('.panel').filter({ hasText: 'Recalculated for this configuration' }), line = box.locator('.t-small').first();
  await expect(line).toHaveText('Allergens: Cereals containing gluten, Tree nuts');
  await expect(box).toContainText('✓ Vegan');
  await expect(box).toContainText('All items are prepared in a kitchen that handles gluten');
  await c.option('cheese_stuffed').click();
  await expect(line).toContainText('Milk');
  await expect(box).toContainText('✓ Vegetarian'); await expect(box).toContainText('✗ Vegan');
  await c.size('Small').click(); await c.option('gluten_free_fork').click();
  await expect(line).toHaveText('Allergens: Tree nuts');
  await expect(box).toContainText('✓ Vegan'); await expect(c.price).toHaveText('$16.49');
  c = await configure(page, 'root-pizza');
  await expect(box).toContainText('✓ Vegetarian');
  await c.extra('spicy_pepperoni').click(); await expect(box).toContainText('✗ Vegetarian');
  await c.extra('spicy_pepperoni').click(); await expect(box).toContainText('✓ Vegetarian');
  await c.option('no_cheese').click();
  await expect(line).toHaveText('Allergens: Cereals containing gluten'); await expect(box).toContainText('✓ Vegan');
  c = await configure(page, 'binary-bbq');
  await c.option('san_marzano').click();
  await expect(c.option('san_marzano')).toHaveAttribute('aria-checked', 'true');
  await expect(line).toContainText('Mustard');
  c = await configure(page, 'hawaiian-legacy-fix');
  await expect(page.locator('main')).toContainText('HOTFIX_SPICY: MILD');
});
