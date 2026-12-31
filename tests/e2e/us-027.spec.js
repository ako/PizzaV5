// US-027 Menu search (grep)
const { test, expect, open } = require('./lib');
const names = page => page.locator('.pcard h3');

test('the search finds names, dishes and ingredients', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const box = page.locator('.search-row').getByRole('textbox'), count = page.locator('.search-row [role="status"]');
  await box.fill('jalap');
  await expect(names(page)).toHaveText(['Inferno Payload', 'Hawaiian Legacy Fix', 'Jalapeño Patch Dip']);
  await expect(count).toHaveText("3 modules match 'jalap'");
  await expect(page.locator('.group-head')).toHaveText(['pizzas.json', 'sides.yml']);
  await box.fill('MARGHERITA');
  await expect(names(page)).toHaveText(['The Root Pizza']);
  await box.fill('basil');
  await expect.poll(() => names(page).allInnerTexts()).toEqual(expect.arrayContaining(['The Root Pizza', 'Binary BBQ', 'The Clean Code', 'Calzone Container']));
  await box.fill('tiramisu');
  await expect(names(page)).toHaveText(['Tiramisu Stack']);
  await expect(page.locator('.pcard')).toContainText('404: OUT_OF_STOCK');
});

test('no result and too little text are explained', async ({ page }) => {
  await open(page, 'menu/pizzas');
  const box = page.locator('.search-row').getByRole('textbox');
  await box.fill('x');
  await expect(page.locator('.search-row [role="status"]')).toHaveText('Type at least 2 characters to search.');
  await expect(names(page)).toHaveCount(12);
  await box.fill('xyz');
  await expect(page.getByRole('heading', { name: "grep: no modules match 'xyz'" })).toBeVisible();
  await expect(page.locator('main')).toContainText('no-results.png');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(names(page)).toHaveCount(12);
  await expect(page.getByRole('tab')).toHaveCount(4);
});
