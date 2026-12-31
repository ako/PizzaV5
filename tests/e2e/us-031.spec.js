// US-031 Sold-out products
const { test, expect, open } = require('./lib');

test('a sold-out dessert stays in its place, dimmed and without import', async ({ page }) => {
  await open(page, 'menu/desserts');
  const card = page.locator('.pcard').first();
  await expect(card).toContainText('Tiramisu Stack');
  await expect(card).toContainText('404: OUT_OF_STOCK');
  await expect(card.getByRole('button', { name: /sold out/ })).toHaveText('SOLD_OUT');
  await expect(card.getByRole('button', { name: /sold out/ })).toBeDisabled();
  expect(await card.locator('.img-frame, img').evaluateAll(all => all.some(e => { const s = getComputedStyle(e); return s.opacity < 1 || s.filter !== 'none'; }))).toBe(true);
  await open(page, 'menu/pizzas');
  await expect(page.locator('.pcard.sold-out')).toHaveCount(0);
});
