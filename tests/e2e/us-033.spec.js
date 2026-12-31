// US-033 Dietary quick filter
const { test, expect, open } = require('./lib');
const names = page => page.locator('.pcard h3');

test('the filters narrow a category and combine with the search', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const chip = name => page.locator('.diet-filter').getByRole('button', { name });
  await chip('--vegetarian').click();
  await expect(chip('--vegetarian')).toHaveAttribute('aria-pressed', 'true');
  await expect(names(page)).toHaveText(['The Root Pizza', 'Truffle Kernel', 'Quad-Core Formaggi', 'The Clean Code', 'Low-Mem Garden']);
  await page.locator('.search-row').getByRole('textbox').fill('basil');
  await expect(names(page)).toHaveText(['The Root Pizza', 'The Clean Code']);
  await page.locator('.search-row').getByRole('textbox').fill('');
  await chip('--vegetarian').click();
  await chip('--vegan').click();
  await expect(names(page)).toHaveText(['Low-Mem Garden']);
  await open(page, 'menu/drinks');
  await page.locator('.diet-filter').getByRole('button', { name: '--vegan' }).click();
  await expect(names(page)).toHaveCount(5);
  await open(page, 'menu/desserts');
  await page.locator('.diet-filter').getByRole('button', { name: '--vegan' }).click();
  await expect(page.locator('main')).toContainText('No module in desserts.md matches these filters.');
  await page.getByRole('button', { name: 'Show all' }).click();
  await expect(names(page)).toHaveCount(3);
});
