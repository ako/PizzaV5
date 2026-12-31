// US-030 Allergen and nutrition info for pizzas
const { test, expect, open } = require('./lib');

test('the info of a pizza lists allergens, diet and calories', async ({ page }) => {
  await open(page, 'menu/pizzas');
  await page.getByRole('button', { name: /^Details, allergens and nutrition of Binary BBQ/ }).click();
  const modal = page.locator('.modal');
  for (const text of ['Cereals containing gluten', 'Milk', 'Mustard', 'Not vegetarian', '1,020–1,990 kcal', 'const pizza', 'Default build. Changes in the configurator update allergens.', 'Gluten-Free Fork']) await expect(modal).toContainText(text);
  await expect(modal).not.toContainText(/allergen-free/i);
  await expect(modal.getByRole('button', { name: 'Add to cart' })).toContainText('+ import');
  await modal.getByText('Configure this module →').click();
  await expect(page).toHaveURL(/configure\/binary-bbq/);
  await open(page, 'menu/pizzas');
  await page.getByRole('button', { name: /^Details, allergens and nutrition of Low-Mem Garden/ }).click();
  for (const text of ['Cereals containing gluten', 'Tree nuts', '<Vegan />']) await expect(modal).toContainText(text);
  await expect(modal).not.toContainText('Not vegetarian');
});
